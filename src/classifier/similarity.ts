/**
 * classifier/similarity.ts — Cosine similarity and scoring utilities
 * 
 * DRY: Shared math used by SeedSetClassifier and any future ML classifier.
 * One implementation, one source of truth for the similarity computation.
 */

import { Vector, SimilarityResult } from '../types';

/**
 * Computes cosine similarity between two vectors.
 */
export function cosineSimilarity(a: Vector | number[], b: Vector | number[]): number {
  const aArr = Array.isArray(a) ? a : Array.from(a);
  const bArr = Array.isArray(b) ? b : Array.from(b);

  if (aArr.length !== bArr.length) {
    throw new Error(`Vector dimension mismatch: ${aArr.length} vs ${bArr.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < aArr.length; i++) {
    dotProduct += aArr[i] * bArr[i];
    normA += aArr[i] * aArr[i];
    normB += bArr[i] * bArr[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Computes cosine similarity between a query vector and an array of target vectors.
 */
export function computeSimilarities(
  query: number[],
  targets: Array<{ text: string; embedding: number[] }>
): SimilarityResult[] {
  return targets
    .map(target => ({
      text: target.text,
      similarity: cosineSimilarity(query, target.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity);
}

/**
 * Computes the average similarity of the top-K most similar items.
 */
export function avgTopK(similarities: SimilarityResult[], k: number): number {
  const topK = similarities.slice(0, Math.min(k, similarities.length));
  if (topK.length === 0) return 0;

  const sum = topK.reduce((acc, item) => acc + item.similarity, 0);
  return sum / topK.length;
}
