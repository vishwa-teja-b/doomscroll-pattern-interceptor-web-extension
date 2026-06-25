/**
 * classifier/SeedSetClassifier.ts — Embedding similarity classifier using transformers.js
 * 
 * SOLID: Single Responsibility
 * Scores text against seed embeddings. Doesn't know what platform it came from,
 * doesn't render anything, doesn't decide when to intervene.
 */

import { ContentMetadata, ClassificationResult, Category, SeedSet, IClassifier } from '../types';
import { cosineSimilarity, computeSimilarities, avgTopK } from './similarity';
import { CLASSIFIER_CONSTANTS } from '../config';
import { KeywordClassifier } from './KeywordClassifier';

export class SeedSetClassifier implements IClassifier {
  public readonly name = 'seed_set';
  private seedEmbeddings: SeedSet;
  private topK: number;
  private margin: number;
  private _pipeline: unknown = null;
  private _modelLoading = false;
  private _modelReady = false;
  private _fallback: KeywordClassifier;

  constructor(seedEmbeddings: SeedSet, options: { topK?: number; margin?: number } = {}) {
    this.seedEmbeddings = seedEmbeddings;
    this.topK = options.topK || CLASSIFIER_CONSTANTS.TOP_K;
    this.margin = options.margin || CLASSIFIER_CONSTANTS.MARGIN;
    this._fallback = new KeywordClassifier();
  }

  /**
   * Initializes the embedding model.
   * Call this once at startup — it loads the model in the background.
   */
  async initialize(): Promise<void> {
    if (this._modelReady || this._modelLoading) return;
    this._modelLoading = true;

    try {
      // Dynamic import of transformers.js
      if (typeof (globalThis as any).TransformersApi !== 'undefined') {
        const { pipeline } = (globalThis as any).TransformersApi;
        this._pipeline = await pipeline('feature-extraction', CLASSIFIER_CONSTANTS.MODEL_NAME, {
          quantized: true,
        });
        this._modelReady = true;
        console.log('[DoomscrollInterrupter] Embedding model loaded successfully');
      } else {
        console.log('[DoomscrollInterrupter] transformers.js not available, using keyword classifier');
      }
    } catch (error) {
      console.warn(
        '[DoomscrollInterrupter] Failed to load embedding model:',
        error instanceof Error ? error.message : String(error)
      );
      console.log('[DoomscrollInterrupter] Falling back to keyword classifier');
    } finally {
      this._modelLoading = false;
    }
  }

  /**
   * Classifies content metadata using embedding similarity.
   * Falls back to keyword classifier if model isn't ready.
   */
  classify(metadata: ContentMetadata): ClassificationResult {
    // Fall back to keyword classifier if embedding model isn't ready
    if (!this._modelReady) {
      return this._fallback.classify(metadata);
    }

    // Use cached embedding if available (for synchronous path)
    return this._classifySync(metadata);
  }

  /**
   * Async classification — use this when you can await.
   */
  async classifyAsync(metadata: ContentMetadata): Promise<ClassificationResult> {
    if (!this._modelReady) {
      return this._fallback.classify(metadata);
    }

    try {
      const text = this._buildText(metadata);
      const embedding = await this._embed(text);

      const eduSimilarities = computeSimilarities(
        embedding,
        this.seedEmbeddings.educational
      );
      const slopSimilarities = computeSimilarities(embedding, this.seedEmbeddings.dopamine_slop);

      const eduScore = avgTopK(eduSimilarities, this.topK);
      const slopScore = avgTopK(slopSimilarities, this.topK);

      return this._decide(eduScore, slopScore);
    } catch (error) {
      console.warn(
        '[DoomscrollInterrupter] Embedding classification failed:',
        error instanceof Error ? error.message : String(error)
      );
      return this._fallback.classify(metadata);
    }
  }

  /**
   * Synchronous classification wrapper.
   * Returns keyword classification and kicks off async embedding in background.
   */
  private _classifySync(metadata: ContentMetadata): ClassificationResult {
    // Always return keyword result synchronously for now
    return this._fallback.classify(metadata);
  }

  /**
   * Builds the text string to embed from metadata.
   */
  private _buildText(metadata: ContentMetadata): string {
    return [metadata.title, metadata.description].filter(Boolean).join(' ');
  }

  /**
   * Embeds text using the loaded transformers.js model.
   */
  private async _embed(text: string): Promise<number[]> {
    if (!this._pipeline) {
      throw new Error('Model not loaded');
    }

    const output = await (this._pipeline as any)(text, {
      pooling: 'mean',
      normalize: true,
    });

    // transformers.js returns a Tensor — convert to plain array
    return Array.from(output.data as Float32Array);
  }

  /**
   * Decision logic: compare edu and slop scores with margin.
   */
  private _decide(eduScore: number, slopScore: number): ClassificationResult {
    if (eduScore > slopScore + this.margin) {
      return {
        category: Category.EDUCATIONAL,
        confidence: Math.min(eduScore, 0.99),
      };
    }

    if (slopScore > eduScore + this.margin) {
      return {
        category: Category.DOPAMINE_SLOP,
        confidence: Math.min(slopScore, 0.99),
      };
    }

    return {
      category: Category.MIXED,
      confidence: Math.max(eduScore, slopScore),
    };
  }

  /**
   * Returns whether the embedding model is loaded and ready.
   */
  isModelReady(): boolean {
    return this._modelReady;
  }
}
