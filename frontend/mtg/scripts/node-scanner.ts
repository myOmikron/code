//! What the Node tools share to embed cards and open an index exactly as the app does.
//!
//! The index builder and the harnesses all need the same three things: the reference cache, a
//! session over the model, and an index that is checked against that model. Kept in one place so a
//! harness cannot measure the model against an index built some other way.
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { gunzipSync } from "node:zlib";
import ort from "onnxruntime-node";
import type { RgbaImage } from "../src/scanner/card-detect";
import { INPUT_HEIGHT, INPUT_WIDTH, poolOutput, prepareForModel } from "../src/scanner/embedding";
import { EMBEDDING_MODEL } from "../src/scanner/embedding-model";
import { createEmbeddingIndex } from "../src/scanner/embedding-index";
import type { EmbeddingIndex } from "../src/scanner/embedding-index";
import { option, root } from "./scan-paths";

export { cacheDir, embeddingsDir, facesPath, option } from "./scan-paths";

/**
 * The ONNX file a tool loads: `--model-file`, else the one the app serves
 *
 * @returns the path
 */
export function modelFile(): string {
    return option("--model-file", join(root, "public", "models", EMBEDDING_MODEL.file));
}

/**
 * A model session in Node
 */
export type NodeEmbedder = {
    /** Base name of the ONNX file, which the index manifest records */
    file: string;
    /**
     * Embeds a batch of already prepared inputs
     *
     * @param inputs CHW planes from {@link prepareForModel}, null for an image that failed to load
     * @returns one vector per input
     */
    embedPrepared(inputs: (Float32Array | null)[]): Promise<Float32Array[]>;
    /**
     * Embeds one image
     *
     * @param image a rectified card or a reference scan
     * @returns its unit-length vector
     */
    embed(image: RgbaImage): Promise<Float32Array>;
};

/**
 * Opens a session over the model, preprocessing and pooling as the app does
 *
 * @param path the ONNX file
 * @param threads intra-op threads
 * @param spinning whether idle threads busy-wait, which buys latency and costs throughput when
 *     several processes share the cores
 * @returns the embedder
 */
export async function createNodeEmbedder(path: string, threads = 12, spinning = true): Promise<NodeEmbedder> {
    const session = await ort.InferenceSession.create(path, {
        intraOpNumThreads: threads,
        extra: { session: { intra_op: { allow_spinning: spinning ? "1" : "0" } } },
    });
    const inputName = session.inputNames[0];
    const outputName = session.outputNames[0];
    const planes = 3 * INPUT_WIDTH * INPUT_HEIGHT;

    const embedPrepared = async (inputs: (Float32Array | null)[]): Promise<Float32Array[]> => {
        const batch = new Float32Array(inputs.length * planes);
        inputs.forEach((input, item) => {
            if (input) batch.set(input, item * planes);
        });
        const output = await session.run({
            [inputName]: new ort.Tensor("float32", batch, [inputs.length, 3, INPUT_HEIGHT, INPUT_WIDTH]),
        });
        const tensor = output[outputName];
        return poolOutput(tensor.data as Float32Array, tensor.dims);
    };

    return {
        file: basename(path),
        embedPrepared,
        embed: async (image) => (await embedPrepared([prepareForModel(image)]))[0],
    };
}

/**
 * Opens a packed index from disk, refusing one that was built for a different embedder
 *
 * @param dir the index directory
 * @param embedder what the queries will come from
 * @returns the index
 */
export async function loadIndex(dir: string, embedder: NodeEmbedder): Promise<EmbeddingIndex> {
    return createEmbeddingIndex(
        {
            manifest: JSON.parse(await readFile(join(dir, "manifest.json"), "utf8")),
            projection: (await readFile(join(dir, "projection.f32"))).buffer as ArrayBuffer,
            vectors: (await readFile(join(dir, "vectors.i8"))).buffer as ArrayBuffer,
            cards: JSON.parse(gunzipSync(await readFile(join(dir, "cards.json.gz"))).toString("utf8")),
        },
        { modelFile: embedder.file },
    );
}

/**
 * The index a tool opens: `--index`, else the one the app serves
 *
 * @returns the directory
 */
export function indexDir(): string {
    return option("--index", join(root, "public", "data", EMBEDDING_MODEL.index));
}
