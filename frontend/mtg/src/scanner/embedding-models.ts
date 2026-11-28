//! Which card embedding models exist, and what follows from choosing one.
//!
//! Kept apart from the preprocessing and pooling code, which pulls in the image pipeline, so the
//! main thread can name a model and find its index without loading any of that.

/**
 * A way of turning a rectified card into model input.
 *
 * A variant is a parameter rather than a constant because comparing two of them end to end is
 * the only way to find out whether one is better, and that comparison has to run both sides of
 * the chain, index and query, in the same variant. Naming them makes an A/B a flag instead of an
 * edit.
 */
export type Preprocessing = "area224" | "clahe4+area224" | "bilinear448x320";

/**
 * A card embedding model the scanner can run.
 *
 * A name rather than a constant for the same reason as {@link Preprocessing}: the model file, its
 * input geometry, its pooling and the index it is searched against all follow from it, so two
 * models can be compared end to end, and a query and an index from different models are refused
 * instead of quietly returning the wrong card.
 */
export type EmbeddingModel = "dinov2-small" | "dhv-embed";

/**
 * Everything that follows from the choice of an {@link EmbeddingModel}
 */
export type EmbeddingModelSpec = {
    id: EmbeddingModel;
    /** File name under `public/models/`, served from `/models/` */
    file: string;
    /** Directory of the matching index under `public/data/`, served from `/data/` */
    index: string;
    /** The preprocessing its index is built with, and so the one its queries must use */
    preprocessing: Preprocessing;
    /** How the raw model output becomes one vector per image */
    pooling: "cls+patchmean" | "l2";
    /** Length of the pooled vector, which is the index's `sourceDim` */
    dim: number;
    /**
     * Whether the live scanner reads the card's title with this model unless an Admin says otherwise.
     *
     * Reading costs about 350 ms a frame on a phone and the OCR files weigh about 95 MB. It pays
     * where the picture path is slow, as DINOv2's is at about 970 ms; next to dhv-embed's 40 to
     * 57 ms it only delays the answer, and on the phone tests it read a name in 3 of about 30 frames.
     */
    readsTitle: boolean;
};

/**
 * The models the scanner knows.
 *
 * `dhv-embed` is the shipped one: dhvazquez/mtg_card_identification_embeddings (MIT),
 * EfficientNet-Lite0 trained with Sub-center ArcFace on warped renders of Scryfall cards, whose
 * output is already the 256-d unit vector. On the photo sets it puts the right printing among the
 * first 20 for 135 of 145 cards against DINOv2's 101. `dinov2-small` is the model it replaced,
 * kept for Admins to switch back to.
 */
export const EMBEDDING_MODELS: Record<EmbeddingModel, EmbeddingModelSpec> = {
    "dinov2-small": {
        id: "dinov2-small",
        file: "dinov2-small.onnx",
        index: "scan-index",
        preprocessing: "area224",
        pooling: "cls+patchmean",
        dim: 768,
        readsTitle: true,
    },
    "dhv-embed": {
        id: "dhv-embed",
        file: "mtg_embed_fp32.onnx",
        index: "scan-index-dhv",
        preprocessing: "bilinear448x320",
        pooling: "l2",
        dim: 256,
        readsTitle: false,
    },
};

/** The model a device uses until someone picks another. */
export const DEFAULT_EMBEDDING_MODEL: EmbeddingModel = "dhv-embed";

/**
 * Whether a stored or passed value names a known model
 *
 * @param value anything
 * @returns whether it is an {@link EmbeddingModel}
 */
export function isEmbeddingModel(value: unknown): value is EmbeddingModel {
    return typeof value === "string" && Object.hasOwn(EMBEDDING_MODELS, value);
}
