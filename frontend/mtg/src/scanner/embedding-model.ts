//! The card embedding model the scanner runs, and what follows from it.
//!
//! Kept apart from the preprocessing and pooling code, which pulls in the image pipeline, so the
//! main thread can find the model's index without loading any of that.

/**
 * Everything that follows from the embedding model
 *
 * The model file, its input geometry and the index it is searched against belong together: an
 * index whose manifest names a different model, model file, preprocessing or vector length is
 * refused instead of quietly returning the wrong card.
 */
export type EmbeddingModelSpec = {
    /** Recorded as `model` in vector stores and index manifests */
    id: string;
    /** File name under `public/models/`, served from `/models/` */
    file: string;
    /** Directory of the matching index under `public/data/`, served from `/data/` */
    index: string;
    /** The preprocessing its index is built with, and so the one its queries must use */
    preprocessing: string;
    /** How the raw model output becomes one vector per image, recorded in vector stores */
    pooling: string;
    /** Length of the pooled vector, which is the index's `sourceDim` */
    dim: number;
};

/**
 * The model the scanner runs.
 *
 * dhvazquez/mtg_card_identification_embeddings (MIT), EfficientNet-Lite0 trained with Sub-center
 * ArcFace on warped renders of Scryfall cards, whose output is already the 256-d unit vector. On
 * the photo sets it puts the right printing among the first 20 for 135 of 145 cards.
 */
export const EMBEDDING_MODEL: EmbeddingModelSpec = {
    id: "dhv-embed",
    file: "mtg_embed_fp32.onnx",
    index: "scan-index-dhv",
    preprocessing: "bilinear448x320",
    pooling: "l2",
    dim: 256,
};

/** Where the model's packed index is served from, without a trailing slash */
export const INDEX_ROOT = `/data/${EMBEDDING_MODEL.index}`;
