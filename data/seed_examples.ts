/**
 * data/seed_examples.ts — Seed data for embeddings
 * 
 * This would normally be generated from seed_embeddings.json
 * For now, it exports types that will be populated at runtime
 */

import { SeedSet } from '../src/types';

// Placeholder: this will be loaded from seed_embeddings.json at runtime
// in a real implementation
export const seedExamples: SeedSet = {
  educational: [],
  dopamine_slop: [],
};

// Helper to load seeds from JSON
export async function loadSeedEmbeddings(): Promise<SeedSet> {
  try {
    const response = await fetch('./data/seed_embeddings.json');
    if (!response.ok) {
      console.warn('[DoomscrollInterrupter] Failed to load seed embeddings');
      return seedExamples;
    }
    const data = await response.json();
    return data as SeedSet;
  } catch (error) {
    console.warn('[DoomscrollInterrupter] Error loading seed embeddings:', error);
    return seedExamples;
  }
}
