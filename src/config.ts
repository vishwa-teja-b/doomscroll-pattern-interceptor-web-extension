/**
 * config.ts — Single source of truth for all constants (DRY principle)
 * 
 * Every piece of knowledge has ONE authoritative location.
 * Change thresholds, categories, or timing here — the entire system updates.
 */

import {
  Category,
  EscalationLevel,
  ClassifierConfig,
  ExtensionConfig,
} from './types';

// ─── Classification Categories ────────────────────────────────────────────────
// Used by classifier, escalation, sync, and dashboard. Never use magic strings.
export const CATEGORIES: Record<keyof typeof Category, Category> = {
  EDUCATIONAL: Category.EDUCATIONAL,
  DOPAMINE_SLOP: Category.DOPAMINE_SLOP,
  MIXED: Category.MIXED,
};

// ─── Escalation Configuration ─────────────────────────────────────────────────
// Thresholds for the 3-tier progressive friction model.
// Silent → Soft Nudge → Hard Interrupt
export const ESCALATION_CONFIG = Object.freeze({
  // Number of consecutive slop items before each tier activates
  SOFT_NUDGE_THRESHOLD: 3, // 3+ consecutive slop → dim + badge
  HARD_INTERRUPT_THRESHOLD: 6, // 6+ consecutive slop → blur + type-to-unlock

  // Soft nudge auto-dismiss duration (ms)
  SOFT_NUDGE_AUTO_DISMISS_MS: 4000,

  // Dismiss-spam detection: if user dismisses N times within window, jump to hard interrupt
  DISMISS_SPAM_COUNT: 3,
  DISMISS_SPAM_WINDOW_MS: 10000,

  // Minimum characters required in the reflection prompt to unlock
  HARD_INTERRUPT_MIN_CHARS: 20,

  // Escalation levels (state machine states)
  LEVELS: Object.freeze({
    SILENT: EscalationLevel.SILENT,
    SOFT_NUDGE: EscalationLevel.SOFT_NUDGE,
    HARD_INTERRUPT: EscalationLevel.HARD_INTERRUPT,
  }),
});

// ─── Classifier Configuration ─────────────────────────────────────────────────
export const CLASSIFIER_CONFIG: ClassifierConfig = Object.freeze({
  // Classifier type: 'keyword' (instant), 'seed_set' (embedding similarity), 'hybrid'
  type: 'keyword', // Start with keyword, upgrade to seed_set once model loads

  // Embedding model for seed-set classifier (transformers.js)
  // seedEmbeddings will be loaded from seed_examples.js
} as const);

// Additional classifier constants
export const CLASSIFIER_CONSTANTS = Object.freeze({
  MODEL_NAME: 'Xenova/all-MiniLM-L6-v2',
  EMBEDDING_DIM: 384,

  // Similarity scoring
  TOP_K: 5, // Average top-K most similar seed examples
  MARGIN: 0.05, // Score difference needed to pick a category over the other

  // Confidence threshold — below this, classify as 'mixed'
  MIN_CONFIDENCE: 0.3,
});

// ─── Sync Configuration ──────────────────────────────────────────────────────
export const SYNC_CONFIG = Object.freeze({
  // How often to flush the batch queue (ms) — ~5 minutes
  FLUSH_INTERVAL_MS: 5 * 60 * 1000,

  // Maximum entries before forcing an early flush
  MAX_BATCH_SIZE: 50,

  // Backend URL (placeholder — Phase 3)
  BACKEND_URL: '', // TODO: Set when backend is available

  // Storage key for local session data
  STORAGE_KEY: 'doomscroll_sessions',
  CONFIG_STORAGE_KEY: 'doomscroll_config',
  STATS_STORAGE_KEY: 'doomscroll_stats',
});

// ─── Platform Configuration ──────────────────────────────────────────────────
export const PLATFORM_CONFIG = Object.freeze({
  // Debounce interval for content detection (ms)
  CONTENT_DEBOUNCE_MS: 300,

  // Supported platforms (for future extension)
  YOUTUBE_SHORTS: 'youtube_shorts',
});

// ─── Extension State ─────────────────────────────────────────────────────────
export enum ExtensionState {
  ACTIVE = 'active',
  PAUSED = 'paused',
}

// ─── Default Configuration ───────────────────────────────────────────────────
export const DEFAULT_EXTENSION_CONFIG: ExtensionConfig = {
  softNudgeThreshold: ESCALATION_CONFIG.SOFT_NUDGE_THRESHOLD,
  hardInterruptThreshold: ESCALATION_CONFIG.HARD_INTERRUPT_THRESHOLD,
  autoDismissMs: ESCALATION_CONFIG.SOFT_NUDGE_AUTO_DISMISS_MS,
  minReflectionChars: ESCALATION_CONFIG.HARD_INTERRUPT_MIN_CHARS,
};
