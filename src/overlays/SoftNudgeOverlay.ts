/**
 * overlays/SoftNudgeOverlay.ts — Tier 1: Dim + floating badge
 * 
 * SOLID: Single Responsibility
 * Renders the soft nudge overlay. Doesn't decide WHEN to show — that's
 * EscalationStateMachine's job.
 */

import {
  SessionStats,
  IOverlay,
  DismissCallback,
  CorrectionCallback,
} from '../types';
import { ESCALATION_CONFIG } from '../config';

export class SoftNudgeOverlay implements IOverlay {
  private stats: SessionStats;
  private _dimElement: HTMLElement | null = null;
  private _badgeElement: HTMLElement | null = null;
  private _autoDismissTimer: number | null = null;
  private _timerBarInterval: number | null = null;
  private _dismissCallback: DismissCallback | null = null;
  private _correctionCallback: CorrectionCallback | null = null;

  constructor(stats: SessionStats) {
    this.stats = stats;
  }

  /**
   * Shows the soft nudge overlay.
   */
  show(): void {
    this._removeExisting();
    this._createDimOverlay();
    this._createBadge();

    // Trigger entrance animation on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (this._dimElement) this._dimElement.classList.add('dsi-active');
        if (this._badgeElement) this._badgeElement.classList.add('dsi-active');
      });
    });

    // Auto-dismiss after configured time
    this._startAutoDismiss();
  }

  /**
   * Dismisses the overlay with exit animation.
   */
  dismiss(): void {
    this._clearTimers();

    if (this._dimElement) {
      this._dimElement.classList.remove('dsi-active');
    }
    if (this._badgeElement) {
      this._badgeElement.classList.remove('dsi-active');
    }

    // Remove from DOM after animation completes
    setTimeout(() => {
      this._removeExisting();
    }, 600);
  }

  /**
   * Sets the dismiss callback.
   */
  onDismiss(callback: DismissCallback): void {
    this._dismissCallback = callback;
  }

  /**
   * Sets the correction callback.
   */
  onCorrection(callback: CorrectionCallback): void {
    this._correctionCallback = callback;
  }

  // ─── Private: DOM Creation ─────────────────────────────────────────────

  /**
   * Creates the full-page dim overlay.
   */
  private _createDimOverlay(): void {
    this._dimElement = document.createElement('div');
    this._dimElement.className = 'dsi-feed-dim';
    this._dimElement.id = 'dsi-feed-dim';
    document.body.appendChild(this._dimElement);
  }

  /**
   * Creates the floating badge with message and action buttons.
   */
  private _createBadge(): void {
    this._badgeElement = document.createElement('div');
    this._badgeElement.className = 'dsi-soft-nudge dsi-overlay-base';
    this._badgeElement.id = 'dsi-soft-nudge';

    const streak = this.stats.currentStreak || 0;

    this._badgeElement.innerHTML = `
      <div class="dsi-soft-nudge__title">
        <span class="dsi-soft-nudge__icon">⚡</span>
        Autopilot detected
      </div>
      <div class="dsi-soft-nudge__message">
        ${streak} in a row without learning anything.<br>
        Still scrolling on purpose?
      </div>
      <div class="dsi-soft-nudge__actions">
        <button class="dsi-btn dsi-btn--correct" id="dsi-correct-btn">
          ✓ This IS educational
        </button>
        <button class="dsi-btn dsi-btn--ghost" id="dsi-dismiss-btn">
          I know, dismiss
        </button>
      </div>
      <div class="dsi-soft-nudge__timer-bar"></div>
    `;

    document.body.appendChild(this._badgeElement);

    // Wire up button callbacks
    const correctBtn = this._badgeElement.querySelector('#dsi-correct-btn');
    const dismissBtn = this._badgeElement.querySelector('#dsi-dismiss-btn');

    if (correctBtn) {
      correctBtn.addEventListener('click', () => {
        this._clearTimers();
        if (this._correctionCallback) {
          this._correctionCallback();
        }
      });
    }

    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        this._clearTimers();
        if (this._dismissCallback) {
          this._dismissCallback();
        }
      });
    }
  }

  /**
   * Removes existing overlays from the DOM.
   */
  private _removeExisting(): void {
    const existing = document.querySelectorAll('#dsi-feed-dim, #dsi-soft-nudge');
    for (const el of existing) {
      el.remove();
    }
    this._dimElement = null;
    this._badgeElement = null;
  }

  /**
   * Starts the auto-dismiss timer.
   */
  private _startAutoDismiss(): void {
    const duration = ESCALATION_CONFIG.SOFT_NUDGE_AUTO_DISMISS_MS;
    const timerBar = this._badgeElement?.querySelector('.dsi-soft-nudge__timer-bar');

    if (timerBar) {
      let elapsed = 0;
      this._timerBarInterval = window.setInterval(() => {
        elapsed += 50;
        const progress = Math.min(100, (elapsed / duration) * 100);
        (timerBar as HTMLElement).style.width = progress + '%';
      }, 50);
    }

    this._autoDismissTimer = window.setTimeout(() => {
      this.dismiss();
    }, duration);
  }

  /**
   * Clears all active timers.
   */
  private _clearTimers(): void {
    if (this._autoDismissTimer) {
      clearTimeout(this._autoDismissTimer);
      this._autoDismissTimer = null;
    }
    if (this._timerBarInterval) {
      clearInterval(this._timerBarInterval);
      this._timerBarInterval = null;
    }
  }
}
