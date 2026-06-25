/**
 * classifier/ClassifierFactory.ts — Factory Method for creating the right classifier
 * 
 * SOLID: Open/Closed Principle
 * Adding a new classifier type = one new case in the factory.
 */

import { IClassifier, Category, ClassifierConfig } from '../types';
import { KeywordClassifier } from './KeywordClassifier';
import { SeedSetClassifier } from './SeedSetClassifier';
import { CLASSIFIER_CONFIG } from '../config';

export class ClassifierFactory {
  /**
   * Factory Method: creates the correct classifier based on config.
   */
  static create(config: ClassifierConfig): IClassifier {
    switch (config.type) {
      case 'keyword':
        return new KeywordClassifier();

      case 'seed_set':
        if (!config.seedEmbeddings) {
          console.warn(
            '[DoomscrollInterrupter] No seed embeddings provided, falling back to keyword'
          );
          return new KeywordClassifier();
        }
        return new SeedSetClassifier(config.seedEmbeddings);

      case 'hybrid':
        // Phase 2: Use keyword as fast pre-filter, seed-set for borderline cases
        console.log('[DoomscrollInterrupter] Hybrid classifier not yet implemented, using keyword');
        return new KeywordClassifier();

      default:
        console.warn(
          `[DoomscrollInterrupter] Unknown classifier type: ${config.type}, falling back to keyword`
        );
        return new KeywordClassifier();
    }
  }
}
