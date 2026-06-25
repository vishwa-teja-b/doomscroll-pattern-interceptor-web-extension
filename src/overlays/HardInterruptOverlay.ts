/**
 * overlays/HardInterruptOverlay.ts — Tier 2: Full blur + type-to-unlock
 * 
 * SOLID: Single Responsibility
 * Renders the hard interrupt overlay. The typing prompt forces metacognition
 * by requiring actual self-reflection instead of just "are you sure?".
 */

import {
  SessionStats,
  IHardInterruptOverlay,
  DismissCallback,
  CorrectionCallback,
  ReflectionCallback,
} from '../types';
import { ESCALATION_CONFIG } from '../config';

export class HardInterruptOverlay implements IHardInterruptOverlay {
  private stats: SessionStats;
  private _backdropElement: HTMLElement | null = null;
  private _dismissCallback: DismissCallback | null = null;
  private _correctionCallback: CorrectionCallback | null = null;
  private _reflectionCallback: ReflectionCallback | null = null;

  constructor(stats: SessionStats) {
    this.stats = stats;
  }

  /**
   * Shows the hard interrupt overlay.
   */
  show(): void {
    this._removeExisting();
    this._createBackdrop();

    // Trigger entrance animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (this._backdropElement) {
          this._backdropElement.classList.add('dsi-active');
        }
      });
    });
  }

  /**
   * Dismisses the overlay with exit animation.
   */
  dismiss(): void {
    if (this._backdropElement) {
      this._backdropElement.classList.remove('dsi-active');
    }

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

  /**
   * Sets the reflection callback.
   */
  onReflection(callback: ReflectionCallback): void {
    this._reflectionCallback = callback;
  }

  // ─── Private: DOM Creation ─────────────────────────────────────────────

  /**
   * Creates the full-screen backdrop and central card.
   */
  private _createBackdrop(): void {
    this._backdropElement = document.createElement('div');
    this._backdropElement.className = 'dsi-hard-interrupt-backdrop';
    this._backdropElement.id = 'dsi-hard-interrupt-backdrop';

    const minChars = ESCALATION_CONFIG.HARD_INTERRUPT_MIN_CHARS;
    const sessionMinutes = Math.floor((this.stats.sessionDuration || 0) / 60000);
    const streak = this.stats.currentStreak || 0;
    const total = this.stats.totalShorts || 0;

    // Pick a reflective prompt — varies to prevent habituation
    const prompts = [
      "Type one honest sentence about what you're feeling right now.",
      'What were you hoping to find in this scroll session?',
      'If you stopped scrolling right now, what would you do instead?',
      'Write one thing that happened today that actually mattered.',
      'What would future-you think about this last half hour?',
    ];
    const prompt = prompts[Math.floor(Math.random() * prompts.length)];

    this._backdropElement.innerHTML = `
      <div class="dsi-hard-interrupt dsi-overlay-base">
        <div class="dsi-hard-interrupt__emoji">🪞</div>
        <div class="dsi-hard-interrupt__title">Pause and reflect</div>
        <div class="dsi-hard-interrupt__subtitle">
          You've been on autopilot. Take a breath.
        </div>

        <div class="dsi-hard-interrupt__stats">
          <div class="dsi-stat">
            <span class="dsi-stat__label">Time on feed:</span>
            <span class="dsi-stat__value">${sessionMinutes} min</span>
          </div>
          <div class="dsi-stat">
            <span class="dsi-stat__label">Videos in a row:</span>
            <span class="dsi-stat__value">${streak}</span>
          </div>
          <div class="dsi-stat">
            <span class="dsi-stat__label">Total today:</span>
            <span class="dsi-stat__value">${total}</span>
          </div>
        </div>

        <div class="dsi-hard-interrupt__reflection">
          <label for="dsi-reflection-input" class="dsi-hard-interrupt__prompt">
            ${prompt}
          </label>
          <textarea
            id="dsi-reflection-input"
            class="dsi-hard-interrupt__input"
            placeholder="Your thoughts..."
            data-min-chars="${minChars}"
          ></textarea>
          <div class="dsi-hard-interrupt__progress">
            <div class="dsi-hard-interrupt__progress-bar"></div>
            <span class="dsi-hard-interrupt__progress-text">
              <span class="dsi-char-count">0</span>/${minChars} characters
            </span>
          </div>
        </div>

        <div class="dsi-hard-interrupt__actions">
          <button class="dsi-btn dsi-btn--primary" id="dsi-unlock-btn" disabled>
            Continue scrolling
          </button>
          <button class="dsi-btn dsi-btn--secondary" id="dsi-hard-correct-btn">
            This IS educational
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this._backdropElement);

    // Wire up button callbacks
    const input = this._backdropElement.querySelector(
      '#dsi-reflection-input'
    ) as HTMLTextAreaElement;
    const unlockBtn = this._backdropElement.querySelector('#dsi-unlock-btn');
    const correctBtn = this._backdropElement.querySelector('#dsi-hard-correct-btn');
    const progressBar = this._backdropElement.querySelector(
      '.dsi-hard-interrupt__progress-bar'
    ) as HTMLElement;
    const charCount = this._backdropElement.querySelector('.dsi-char-count');

    if (input) {
      input.addEventListener('input', () => {
        const minChars = parseInt(input.dataset.minChars || '0', 10);
        const count = input.value.length;

        // Update char count
        if (charCount) {
          charCount.textContent = String(count);
        }

        // Update progress bar
        if (progressBar) {
          const progress = Math.min(100, (count / minChars) * 100);
          progressBar.style.width = progress + '%';
        }

        // Enable unlock button if min chars reached
        if (unlockBtn) {
          unlockBtn.disabled = count < minChars;
        }
      });
    }

    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        if (input && this._reflectionCallback) {
          this._reflectionCallback(input.value);
        }
      });
    }

    if (correctBtn) {
      correctBtn.addEventListener('click', () => {
        if (this._correctionCallback) {
          this._correctionCallback();
        }
      });
    }
  }

  /**
   * Removes existing overlays from the DOM.
   */
  private _removeExisting(): void {
    const existing = document.querySelectorAll('#dsi-hard-interrupt-backdrop');
    for (const el of existing) {
      el.remove();
    }
    this._backdropElement = null;
  }
}
