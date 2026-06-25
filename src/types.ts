/**
 * types.ts — Comprehensive type definitions and interfaces
 * Central type safety for the entire extension
 */

// ─── Classification ──────────────────────────────────────────────────────────

export enum Category {
  EDUCATIONAL = 'educational',
  DOPAMINE_SLOP = 'dopamine_slop',
  MIXED = 'mixed',
}

export interface ContentMetadata {
  title: string;
  channel: string;
  description: string;
  hashtags: string[];
  videoId: string;
  platform: string;
}

export interface ClassificationResult {
  category: Category;
  confidence: number;
}

export interface ScoringResult {
  edu: number;
  slop: number;
}

// ─── Classifier Interface ────────────────────────────────────────────────────

export interface IClassifier {
  name: string;
  classify(metadata: ContentMetadata): ClassificationResult;
}

// ─── Escalation ──────────────────────────────────────────────────────────────

export enum EscalationLevel {
  SILENT = 'silent',
  SOFT_NUDGE = 'soft_nudge',
  HARD_INTERRUPT = 'hard_interrupt',
}

export interface SessionStats {
  totalShorts: number;
  educationalCount: number;
  slopCount: number;
  mixedCount: number;
  interventionCount: number;
  sessionStartTime: number;
  currentStreak?: number;
  sessionDuration?: number;
}

// ─── Overlay ─────────────────────────────────────────────────────────────────

export type DismissCallback = () => void;
export type CorrectionCallback = () => void;
export type ReflectionCallback = (text: string) => void;

export interface IOverlay {
  show(): void;
  dismiss(): void;
  onDismiss(callback: DismissCallback): void;
  onCorrection(callback: CorrectionCallback): void;
}

export interface IHardInterruptOverlay extends IOverlay {
  onReflection(callback: ReflectionCallback): void;
}

// ─── Platform Strategy ───────────────────────────────────────────────────────

export interface IPlatformStrategy {
  name: string;
  hostPatterns: string[];
  isActive(): boolean;
  getContainerSelector(): string;
  extractContent(activeElement?: Element): ContentMetadata;
  observeNewContent(callback: (el: Element) => void): void;
  cleanup(): void;
}

// ─── Sync Service ────────────────────────────────────────────────────────────

export interface SyncEntry {
  timestamp: number;
  platform: string;
  category: Category;
  confidence: number;
  escalation_level: EscalationLevel;
  was_corrected: boolean;
}

export interface Reflection {
  timestamp: number;
  text: string;
  context?: string;
}

// ─── Chrome Storage ──────────────────────────────────────────────────────────

export interface ExtensionConfig {
  softNudgeThreshold: number;
  hardInterruptThreshold: number;
  autoDismissMs: number;
  minReflectionChars: number;
}

export interface ExtensionStorage {
  doomscroll_paused: boolean;
  doomscroll_pause_until?: number;
  doomscroll_config: ExtensionConfig;
  doomscroll_sessions?: SyncEntry[];
  doomscroll_stats?: Record<string, unknown>;
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

export interface SeedExample {
  text: string;
  embedding: number[];
  category: Category;
}

export interface SeedSet {
  educational: SeedExample[];
  dopamine_slop: SeedExample[];
}

// ─── Keyword Lists (for classifier) ──────────────────────────────────────────

export interface KeywordLists {
  educational: string[];
  slop: string[];
}

// ─── Utility Types ───────────────────────────────────────────────────────────

export type ContentCallback = (element: Element) => void;
export type PauseStateResolver = (paused: boolean) => void;

export interface Vector {
  length: number;
  [index: number]: number;
}

export interface SimilarityResult {
  text: string;
  similarity: number;
}

// ─── Chrome Message Types ────────────────────────────────────────────────────

export interface ChromeMessage {
  type: string;
  [key: string]: unknown;
}

export interface FlushSyncMessage extends ChromeMessage {
  type: 'FLUSH_SYNC';
}

export interface PauseMessage extends ChromeMessage {
  type: 'PAUSE';
  duration?: number;
}

export interface UnpauseMessage extends ChromeMessage {
  type: 'UNPAUSE';
}

// ─── Classifier Config ───────────────────────────────────────────────────────

export interface ClassifierConfig {
  type: 'keyword' | 'seed_set' | 'hybrid';
  seedEmbeddings?: SeedSet;
}

// ─── Factory Types ───────────────────────────────────────────────────────────

export type ClassifierType = typeof KeywordClassifier | typeof SeedSetClassifier;

// Re-exported classes will be typed as their constructors
declare global {
  class KeywordClassifier implements IClassifier {
    name: string;
    classify(metadata: ContentMetadata): ClassificationResult;
  }

  class SeedSetClassifier implements IClassifier {
    name: string;
    classify(metadata: ContentMetadata): ClassificationResult;
  }

  class SoftNudgeOverlay implements IOverlay {
    constructor(stats: SessionStats);
    show(): void;
    dismiss(): void;
    onDismiss(callback: DismissCallback): void;
    onCorrection(callback: CorrectionCallback): void;
  }

  class HardInterruptOverlay implements IHardInterruptOverlay {
    constructor(stats: SessionStats);
    show(): void;
    dismiss(): void;
    onDismiss(callback: DismissCallback): void;
    onCorrection(callback: CorrectionCallback): void;
    onReflection(callback: ReflectionCallback): void;
  }
}
