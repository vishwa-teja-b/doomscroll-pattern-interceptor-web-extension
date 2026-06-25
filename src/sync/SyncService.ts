/**
 * sync/SyncService.ts — Batch logging service
 * 
 * SOLID: Single Responsibility
 * Batches entries and stores/syncs them. Doesn't know what the entries mean,
 * doesn't classify content, doesn't render overlays.
 */

import { SyncEntry, Reflection, Category, EscalationLevel } from '../types';
import { SYNC_CONFIG } from '../config';

export class SyncService {
  private static instance: SyncService | null = null;
  private _entries: SyncEntry[] = [];
  private _flushTimer: number | null = null;
  private _reflections: Reflection[] = [];

  private constructor() {}

  /**
   * Returns the singleton instance.
   */
  static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  /**
   * Resets the singleton (for testing only).
   */
  static _resetForTesting(): void {
    if (SyncService.instance) {
      SyncService.instance._clearTimer();
    }
    SyncService.instance = null;
  }

  /**
   * Logs a session entry to the batch queue.
   * Privacy enforcement: strips any raw content if accidentally included.
   */
  logEntry(entry: SyncEntry): void {
    // Sanitize entry to prevent leaking content
    const sanitizedEntry: SyncEntry = {
      timestamp: entry.timestamp,
      platform: entry.platform,
      category: entry.category,
      confidence: Math.round(entry.confidence * 100) / 100,
      escalation_level: entry.escalation_level,
      was_corrected: entry.was_corrected || false,
    };

    this._entries.push(sanitizedEntry);

    // Start flush timer if not running
    if (!this._flushTimer) {
      this._startFlushTimer();
    }

    // Force early flush if batch is full
    if (this._entries.length >= SYNC_CONFIG.MAX_BATCH_SIZE) {
      this.flush();
    }

    // Also persist to chrome.storage for resilience
    this._persistLocally();
  }

  /**
   * Corrects the most recent entry's classification.
   */
  correctLastEntry(correctedCategory: Category): void {
    if (this._entries.length > 0) {
      const lastEntry = this._entries[this._entries.length - 1];
      lastEntry.was_corrected = true;
      lastEntry.category = correctedCategory;
    }
  }

  /**
   * Logs a reflection (stored locally only, never sent to backend).
   */
  logReflection(text: string): void {
    const reflection: Reflection = {
      timestamp: Date.now(),
      text,
      context: 'hard_interrupt',
    };

    this._reflections.push(reflection);

    // Persist reflections locally
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get([SYNC_CONFIG.STORAGE_KEY], (result) => {
        const data = result[SYNC_CONFIG.STORAGE_KEY] || {};
        data.reflections = this._reflections;
        chrome.storage.local.set({ [SYNC_CONFIG.STORAGE_KEY]: data });
      });
    }
  }

  /**
   * Flushes the batch queue.
   */
  flush(): void {
    if (this._entries.length === 0) return;

    console.log(`[DoomscrollInterrupter] Flushing ${this._entries.length} entries`);

    // Persist to chrome.storage
    this._persistLocally();

    // In Phase 3, would send to backend
    // const backend = SYNC_CONFIG.BACKEND_URL;
    // if (backend) {
    //   this._sendToBackend(this._entries);
    // }

    this._entries = [];
    this._clearTimer();
  }

  /**
   * Gets entries accumulated so far (for testing or stats).
   */
  getEntries(): SyncEntry[] {
    return [...this._entries];
  }

  /**
   * Gets reflections (local storage only).
   */
  getReflections(): Reflection[] {
    return [...this._reflections];
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  /**
   * Starts the flush timer.
   */
  private _startFlushTimer(): void {
    this._flushTimer = window.setTimeout(() => {
      this.flush();
    }, SYNC_CONFIG.FLUSH_INTERVAL_MS);
  }

  /**
   * Clears the flush timer.
   */
  private _clearTimer(): void {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
  }

  /**
   * Persists entries to chrome.storage for resilience.
   */
  private _persistLocally(): void {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const data = {
        entries: this._entries,
        reflections: this._reflections,
        lastFlush: Date.now(),
      };

      chrome.storage.local.set({
        [SYNC_CONFIG.STORAGE_KEY]: data,
      });
    }
  }

  /**
   * Sends entries to backend (Phase 3).
   * Currently a no-op.
   */
  private async _sendToBackend(entries: SyncEntry[]): Promise<void> {
    const backend = SYNC_CONFIG.BACKEND_URL;
    if (!backend) {
      console.log('[DoomscrollInterrupter] Backend URL not configured, not syncing');
      return;
    }

    try {
      await fetch(backend, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries,
          version: '1.0.0',
        }),
      });
      console.log('[DoomscrollInterrupter] Synced to backend');
    } catch (error) {
      console.warn('[DoomscrollInterrupter] Backend sync failed:', error);
    }
  }
}
