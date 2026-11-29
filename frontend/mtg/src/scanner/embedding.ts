//! Shared preprocessing and pooling for the card embedding.
//!
//! The reference index and a live scan must go through byte-identical arithmetic, otherwise the
//! query lands in a slightly different space than the vectors it is compared against and the
//! nearest neighbour stops being the right card. Both sides therefore call the functions here;
//! only the inference backend differs (onnxruntime-node when building the index,
//! onnxruntime-web in the app).
import type { RgbaImage } from "./card-detect";
import { EMBEDDING_MODEL } from "./embedding-model";

/** Width of the model input, which stretches the card like the training warps */
export const INPUT_WIDTH = 320;
/** Height of the model input */
export const INPUT_HEIGHT = 448;

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

/**
 * Resizes an RGBA image bilinearly and normalizes it into CHW float planes.
 *
 * Follows OpenCV's `INTER_LINEAR`, which is what dhv-embed was trained with (albumentations
 * `Resize`): pixel centres are aligned, the two nearest source pixels per axis are blended, and
 * the result is rounded to 8 bit before the ImageNet normalisation, as the uint8 training images
 * were. The card is stretched to the target size, like the training warps.
 *
 * @param image any RGBA buffer, typically a rectified card
 * @param width target width
 * @param height target height
 * @returns normalized CHW floats, ready as model input
 */
export function preprocessBilinear(image: RgbaImage, width: number, height: number): Float32Array {
    const { data, width: sourceWidth, height: sourceHeight } = image;
    const pixels = width * height;
    const output = new Float32Array(3 * pixels);
    const scaleX = sourceWidth / width;
    const scaleY = sourceHeight / height;

    const columns = new Int32Array(width * 2);
    const columnWeights = new Float32Array(width);
    for (let x = 0; x < width; x += 1) {
        const source = Math.max(0, (x + 0.5) * scaleX - 0.5);
        const left = Math.min(Math.floor(source), sourceWidth - 1);
        columns[x * 2] = left;
        columns[x * 2 + 1] = Math.min(left + 1, sourceWidth - 1);
        columnWeights[x] = source - left;
    }

    for (let y = 0; y < height; y += 1) {
        const source = Math.max(0, (y + 0.5) * scaleY - 0.5);
        const top = Math.min(Math.floor(source), sourceHeight - 1);
        const bottom = Math.min(top + 1, sourceHeight - 1);
        const down = source - top;
        for (let x = 0; x < width; x += 1) {
            const right = columnWeights[x];
            const topLeft = (top * sourceWidth + columns[x * 2]) * 4;
            const topRight = (top * sourceWidth + columns[x * 2 + 1]) * 4;
            const bottomLeft = (bottom * sourceWidth + columns[x * 2]) * 4;
            const bottomRight = (bottom * sourceWidth + columns[x * 2 + 1]) * 4;
            const target = y * width + x;
            for (let channel = 0; channel < 3; channel += 1) {
                const upper = data[topLeft + channel] * (1 - right) + data[topRight + channel] * right;
                const lower = data[bottomLeft + channel] * (1 - right) + data[bottomRight + channel] * right;
                const value = Math.round(upper * (1 - down) + lower * down);
                output[channel * pixels + target] = (value / 255 - MEAN[channel]) / STD[channel];
            }
        }
    }
    return output;
}

/**
 * Removes a global colour cast by scaling each channel to the image's overall mean.
 *
 * Reference scans are colour neutral; a photo carries whatever the room's light and the phone's
 * white balance did to it. The model sees that cast as part of the card, which moves the vector
 * further than the difference between two genuinely different cards. Grey-world is the cheapest
 * correction that needs no reference point in the scene, and applying it to both sides costs
 * nothing at match time.
 *
 * @param image
 * @returns a colour-balanced copy
 */
export function greyWorldBalance(image: RgbaImage): RgbaImage {
    const { data, width, height } = image;
    const pixels = width * height;
    let red = 0;
    let green = 0;
    let blue = 0;
    for (let index = 0; index < pixels; index += 1) {
        red += data[index * 4];
        green += data[index * 4 + 1];
        blue += data[index * 4 + 2];
    }
    const grey = (red + green + blue) / 3;
    const gains = [grey / Math.max(red, 1), grey / Math.max(green, 1), grey / Math.max(blue, 1)];

    const output = new Uint8ClampedArray(data.length);
    for (let index = 0; index < pixels; index += 1) {
        const offset = index * 4;
        output[offset] = data[offset] * gains[0];
        output[offset + 1] = data[offset + 1] * gains[1];
        output[offset + 2] = data[offset + 2] * gains[2];
        output[offset + 3] = data[offset + 3];
    }
    return { data: output, width, height };
}

/**
 * The full path from a rectified card to model input.
 *
 * The one entry point for both sides. Anything that embeds a card, whether it is the index
 * builder in Node or the scanner in a browser, goes through here, because the moment the two
 * differ the nearest neighbour of a query stops being the right card.
 *
 * @param image a rectified card
 * @returns normalized CHW floats, ready as model input
 */
export function prepareForModel(image: RgbaImage): Float32Array {
    return preprocessBilinear(image, INPUT_WIDTH, INPUT_HEIGHT);
}

/**
 * Turns one model output into unit-length vectors, the way the index was built.
 *
 * @param output the flat output tensor
 * @param dims the output tensor's shape, the batch first
 * @returns one vector of length `EMBEDDING_MODEL.dim` per image
 */
export function poolOutput(output: Float32Array | number[], dims: readonly number[]): Float32Array[] {
    const { id, dim } = EMBEDDING_MODEL;
    if (dims[1] !== dim) throw new Error(`${id} liefert ${dims[1]} Werte, erwartet ${dim}`);

    const vectors: Float32Array[] = [];
    for (let item = 0; item < dims[0]; item += 1) {
        const vector = Float32Array.from(output.slice(item * dim, (item + 1) * dim));
        let norm = 0;
        for (const value of vector) norm += value * value;
        norm = Math.sqrt(norm) || 1;
        for (let d = 0; d < vector.length; d += 1) vector[d] /= norm;
        vectors.push(vector);
    }
    return vectors;
}
