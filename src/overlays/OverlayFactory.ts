/**
 * overlays/OverlayFactory.ts — Factory Method for creating the right overlay
 * 
 * SOLID: Open/Closed Principle
 * Adding a new escalation tier = one new case in the factory.
 */

import { EscalationLevel, SessionStats, IOverlay } from '../types';
import { SoftNudgeOverlay } from './SoftNudgeOverlay';
import { HardInterruptOverlay } from './HardInterruptOverlay';
import { ESCALATION_CONFIG } from '../config';

export class OverlayFactory {
  /**
   * Factory Method: creates the correct overlay for the current escalation level.
   */
  static create(level: EscalationLevel, stats: SessionStats): IOverlay | null {
    switch (level) {
      case EscalationLevel.SOFT_NUDGE:
        return new SoftNudgeOverlay(stats);

      case EscalationLevel.HARD_INTERRUPT:
        return new HardInterruptOverlay(stats);

      case EscalationLevel.SILENT:
      default:
        return null; // Silent level = no overlay
    }
  }
}
