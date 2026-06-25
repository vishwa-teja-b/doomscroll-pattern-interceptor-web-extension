/**
 * content.ts — Content script entry point
 * 
 * This is the composition root — the ONLY place where concrete classes
 * are instantiated and wired together. (Dependency Inversion Principle)
 */

import { ContentEngine } from './src/ContentEngine';
import { PlatformRegistry } from './src/platform/PlatformRegistry';
import { YouTubeShortsStrategy } from './src/platform/YouTubeShortsStrategy';
import { KeywordClassifier } from './src/classifier/KeywordClassifier';
import { ClassifierFactory } from './src/classifier/ClassifierFactory';
import { EscalationStateMachine } from './src/escalation/EscalationStateMachine';
import { SyncService } from './src/sync/SyncService';
import { CLASSIFIER_CONFIG, SYNC_CONFIG } from './src/config';

(function () {
  'use strict';

  // Guard: only run once per page
  if ((window as any).__doomscrollInterrupterInitialized) {
    return;
  }
  (window as any).__doomscrollInterrupterInitialized = true;

  console.log('[DoomscrollInterrupter] Initializing...');

  // Check if extension is paused
  async function checkPausedState(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.get(['doomscroll_paused', 'doomscroll_pause_until'], (result) => {
          if (result.doomscroll_paused) {
            // Check if pause timer has expired
            if (result.doomscroll_pause_until && Date.now() > result.doomscroll_pause_until) {
              // Pause expired — clear it
              chrome.storage.local.remove(['doomscroll_paused', 'doomscroll_pause_until']);
              resolve(false);
            } else {
              resolve(true);
            }
          } else {
            resolve(false);
          }
        });
      } else {
        resolve(false);
      }
    });
  }

  // Main initialization
  async function initialize() {
    // Check if paused
    const isPaused = await checkPausedState();
    if (isPaused) {
      console.log('[DoomscrollInterrupter] Extension is paused');
      return;
    }

    // 1. Set up platform registry
    const registry = PlatformRegistry.getInstance();
    registry.register(new YouTubeShortsStrategy());

    // 2. Create classifier
    let classifier = ClassifierFactory.create(CLASSIFIER_CONFIG);

    // 3. Create sync service
    const syncService = SyncService.getInstance();

    // 4. Create escalation state machine
    const escalation = EscalationStateMachine.getInstance(syncService);

    // 5. Create and start content engine
    const engine = ContentEngine.getInstance(registry, classifier, escalation, syncService);
    engine.start();

    // Listen for pause/unpause messages from background
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener((message: Record<string, unknown>) => {
        if (message.type === 'PAUSE') {
          engine.pause();
        } else if (message.type === 'UNPAUSE') {
          engine.resume();
        } else if (message.type === 'FLUSH_SYNC') {
          syncService.flush();
        }
      });
    }

    console.log('[DoomscrollInterrupter] Content script initialized');
  }

  // Start after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize().catch(console.error);
  }
})();
