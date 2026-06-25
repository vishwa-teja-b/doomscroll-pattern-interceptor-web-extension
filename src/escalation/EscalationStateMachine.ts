/**
 * escalation/EscalationStateMachine.ts — Progressive friction state machine
 * 
 * SOLID: Single Responsibility
 * Tracks consecutive slop count and decides the current escalation level.
 * Doesn't render anything (that's OverlayRenderer's job).
 * Doesn't classify anything (that's Classifier's job).
 */

import {
  EscalationLevel,
  SessionStats,
  ClassificationResult,
  ContentMetadata,
  IOverlay,
} from '../types';
import { ESCALATION_CONFIG, CATEGORIES } from '../config';
import { OverlayFactory } from '../overlays/OverlayFactory';
import { SyncService } from '../sync/SyncService';

export class EscalationStateMachine {
  private static instance: EscalationStateMachine | null = null;
  private _overlayFactory: typeof OverlayFactory;
  private _syncService: SyncService | null;

  // State
  private _consecutiveSlopCount = 0;
  private _currentLevel: EscalationLevel = EscalationLevel.SILENT;
  private _currentOverlay: IOverlay | null = null;

  // Session stats
  private _sessionStats: SessionStats = {
    totalShorts: 0,
    educationalCount: 0,
    slopCount: 0,
    mixedCount: 0,
    interventionCount: 0,
    sessionStartTime: Date.now(),
  };

  // Dismiss-spam tracking
  private _dismissTimestamps: number[] = [];

  // Correction callback
  private _onCorrectionCallback: (() => void) | null = null;

  private constructor(syncService: SyncService | null = null) {
    this._overlayFactory = OverlayFactory;
    this._syncService = syncService;
  }

  /**
   * Returns the singleton instance.
   */
  static getInstance(syncService?: SyncService | null): EscalationStateMachine {
    if (!EscalationStateMachine.instance) {
      EscalationStateMachine.instance = new EscalationStateMachine(syncService || null);
    }
    return EscalationStateMachine.instance;
  }

  /**
   * Resets the singleton (for testing only).
   */
  static _resetForTesting(): void {
    if (EscalationStateMachine.instance) {
      EscalationStateMachine.instance.removeOverlay();
    }
    EscalationStateMachine.instance = null;
  }

  /**
   * Core method: processes a new classification result.
   * Updates the counter, transitions state, and shows/hides overlays.
   */
  handleClassification(result: ClassificationResult, metadata: ContentMetadata): void {
    this._sessionStats.totalShorts++;

    // Track category counts
    switch (result.category) {
      case CATEGORIES.EDUCATIONAL:
        this._sessionStats.educationalCount++;
        break;
      case CATEGORIES.DOPAMINE_SLOP:
        this._sessionStats.slopCount++;
        break;
      default:
        this._sessionStats.mixedCount++;
    }

    // ─── Counter logic ──────────────────────────────────────────────────
    if (result.category === CATEGORIES.EDUCATIONAL) {
      // Educational content resets the counter — NEVER punish learning
      this._consecutiveSlopCount = 0;
      this._updateLevel();
      this.removeOverlay();
      return;
    }

    if (result.category === CATEGORIES.DOPAMINE_SLOP) {
      this._consecutiveSlopCount++;
    } else {
      // Mixed content: increment by half (counts but slower)
      this._consecutiveSlopCount += 0.5;
    }

    // ─── Level transition ───────────────────────────────────────────────
    this._updateLevel();

    // ─── Log entry ──────────────────────────────────────────────────────
    if (this._syncService) {
      this._syncService.logEntry({
        timestamp: Date.now(),
        platform: metadata.platform,
        category: result.category,
        confidence: result.confidence,
        escalation_level: this._currentLevel,
        was_corrected: false,
      });
    }

    // ─── Show/update overlay if level changed or needs updating ────────
    if (this._currentLevel !== EscalationLevel.SILENT) {
      this._showOverlay();
    } else {
      this.removeOverlay();
    }
  }

  /**
   * Handles user correction: "This IS educational"
   * Resets counter, relabels the entry, removes overlay.
   */
  handleCorrection(): void {
    this._consecutiveSlopCount = 0;
    this._currentLevel = EscalationLevel.SILENT;
    this.removeOverlay();

    // Update the last logged entry to mark it as corrected
    if (this._syncService) {
      this._syncService.correctLastEntry(CATEGORIES.EDUCATIONAL);
    }

    // Notify external listeners (e.g., for stats update)
    if (this._onCorrectionCallback) {
      this._onCorrectionCallback();
    }

    console.log('[DoomscrollInterrupter] User correction: classified as educational, counter reset');
  }

  /**
   * Handles overlay dismissal.
   * Tracks dismiss-spam to detect rapid dismissals → escalate.
   */
  handleDismiss(): void {
    const now = Date.now();
    this._dismissTimestamps.push(now);

    // Clean old timestamps
    this._dismissTimestamps = this._dismissTimestamps.filter(
      t => now - t < ESCALATION_CONFIG.DISMISS_SPAM_WINDOW_MS
    );

    // Dismiss-spam detection: 3+ dismissals in window → jump to hard interrupt
    if (this._dismissTimestamps.length >= ESCALATION_CONFIG.DISMISS_SPAM_COUNT) {
      console.log('[DoomscrollInterrupter] Dismiss-spam detected — escalating to hard interrupt');
      this._consecutiveSlopCount = ESCALATION_CONFIG.HARD_INTERRUPT_THRESHOLD;
      this._updateLevel();
      this._showOverlay();
      this._dismissTimestamps = []; // Reset spam tracker
      return;
    }

    this.removeOverlay();
  }

  /**
   * Handles reflection text submitted in hard interrupt.
   */
  handleReflection(text: string): void {
    console.log('[DoomscrollInterrupter] Reflection submitted:', text.substring(0, 50) + '...');

    // Log the reflection (text stored locally only, never sent to backend)
    if (this._syncService) {
      this._syncService.logReflection(text);
    }

    // Don't reset counter — user acknowledged the pattern but may continue
    // Counter resets only on educational content
    this.removeOverlay();
  }

  /**
   * Hard reset: clears all state. Used when extension is paused/toggled.
   */
  reset(): void {
    this._consecutiveSlopCount = 0;
    this._currentLevel = EscalationLevel.SILENT;
    this._dismissTimestamps = [];
    this.removeOverlay();
  }

  /**
   * Removes the current overlay from the page.
   */
  removeOverlay(): void {
    if (this._currentOverlay) {
      this._currentOverlay.dismiss();
      this._currentOverlay = null;
    }
  }

  /**
   * Sets a callback for when the user corrects a classification.
   */
  onCorrection(callback: () => void): void {
    this._onCorrectionCallback = callback;
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  getCurrentLevel(): EscalationLevel {
    return this._currentLevel;
  }

  getConsecutiveCount(): number {
    return Math.floor(this._consecutiveSlopCount);
  }

  getSessionStats(): SessionStats & { sessionDuration: number; currentStreak: number } {
    return {
      ...this._sessionStats,
      sessionDuration: Date.now() - this._sessionStats.sessionStartTime,
      currentStreak: Math.floor(this._consecutiveSlopCount),
    };
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  /**
   * Updates the current escalation level based on consecutive slop count.
   */
  private _updateLevel(): void {
    const count = this._consecutiveSlopCount;

    if (count >= ESCALATION_CONFIG.HARD_INTERRUPT_THRESHOLD) {
      this._currentLevel = EscalationLevel.HARD_INTERRUPT;
    } else if (count >= ESCALATION_CONFIG.SOFT_NUDGE_THRESHOLD) {
      this._currentLevel = EscalationLevel.SOFT_NUDGE;
    } else {
      this._currentLevel = EscalationLevel.SILENT;
    }
  }

  /**
   * Shows the overlay for the current escalation level.
   */
  private _showOverlay(): void {
    // Remove existing overlay first
    this.removeOverlay();

    // Create new overlay via factory
    const stats = this.getSessionStats();
    this._currentOverlay = this._overlayFactory.create(this._currentLevel, stats);

    if (this._currentOverlay) {
      this._sessionStats.interventionCount++;

      // Wire up overlay callbacks
      this._currentOverlay.onDismiss(() => this.handleDismiss());
      this._currentOverlay.onCorrection(() => this.handleCorrection());

      // If it's a hard interrupt overlay, wire up reflection callback
      if ('onReflection' in this._currentOverlay) {
        (this._currentOverlay as any).onReflection((text: string) =>
          this.handleReflection(text)
        );
      }

      this._currentOverlay.show();
    }
  }
}
