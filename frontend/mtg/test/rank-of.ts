//! Reports where a known printing lands in the index for a given crop.
//!
//! "The scanner says the wrong card" has two very different causes: the right card sits just
//! below the wrong one, in which case a deeper shortlist and verification fix it, or it is
//! hundreds of rows down, in which case the embedding has failed and no amount of shortlist
//! depth will help. Only the rank tells them apart.
//!
//! Usage: node test/rank-of.mjs <cropImage> <set> <collectorNumber> [name] [--model-file F] [--index DIR]
import sharp from "sharp";
import type { RgbaImage } from "../src/scanner/card-detect";
import { createNodeEmbedder, indexDir, loadIndex, modelFile } from "../scripts/node-scanner";

const [cropPath, wantedSet, wantedNumber] = process.argv.slice(2);
if (!cropPath || !wantedSet || !wantedNumber) {
    throw new Error("Aufruf: rank-of.mjs <ausschnitt> <set> <sammlernummer>");
}

const embedder = await createNodeEmbedder(modelFile(), 8);
const index = await loadIndex(indexDir(), embedder);

const { data, info } = await sharp(cropPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const image: RgbaImage = { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
const vector = await embedder.embed(image);

const projected = index.project(vector);
const matches = index.search(projected, 2000);

const named = process.argv[5];
if (named) {
    process.stdout.write(`Auf den Namen "${named}" eingeschränkt:\n`);
    for (const [position, match] of index.searchNamed(projected, named, 10).entries()) {
        process.stdout.write(
            `  ${String(position).padStart(4)}  ${match.score.toFixed(4)}  ` +
                `${match.printing.set.toUpperCase()} ${match.printing.collectorNumber}\n`,
        );
    }
    process.stdout.write("\n");
}
const rank = matches.findIndex(
    (match) =>
        match.printing.set.toLowerCase() === wantedSet.toLowerCase() &&
        match.printing.collectorNumber.toLowerCase() === wantedNumber.toLowerCase(),
);

process.stdout.write("Beste zehn:\n");
for (const [position, match] of matches.slice(0, 10).entries()) {
    process.stdout.write(
        `  ${String(position).padStart(4)}  ${match.score.toFixed(4)}  ` +
            `${match.printing.name.slice(0, 34).padEnd(34)} ${match.printing.set.toUpperCase()} ${match.printing.collectorNumber}\n`,
    );
}
if (rank < 0) {
    process.stdout.write(`\n${wantedSet.toUpperCase()} ${wantedNumber} nicht unter den besten ${matches.length}\n`);
} else {
    process.stdout.write(
        `\n${wantedSet.toUpperCase()} ${wantedNumber} auf Platz ${rank} mit ${matches[rank].score.toFixed(4)}\n`,
    );
}
