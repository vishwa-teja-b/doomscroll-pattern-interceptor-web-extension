/**
 * ContentEngine.ts — Main orchestrator (composition root)
 * 
 * SOLID: Dependency Inversion
 * Depends on abstractions (interfaces), not concrete implementations.
 * All dependencies are injected — never instantiated internally.
 */

import { IClassifier, ContentMetadata, ClassificationResult, IPlatformStrategy } from './types';
import { PlatformRegistry } from './platform/PlatformRegistry';
import { EscalationStateMachine } from './escalation/EscalationStateMachine';
import { SyncService } from './sync/SyncService';

export class ContentEngine {
  private static instance: ContentEngine | null = null;
  private registry: PlatformRegistry;
  private classifier: IClassifier;
  private escalation: EscalationStateMachine;
  private syncService: SyncService | null;
  private activeStrategy: IPlatformStrategy | null = null;
  private _running = false;
  private _paused = false;

  private constructor(
    registry: PlatformRegistry,
    classifier: IClassifier,
    escalation: EscalationStateMachine,
    syncService: SyncService | null = null
  ) {
    this.registry = registry;
    this.classifier = classifier;
    this.escalation = escalation;
    this.syncService = syncService;
  }

  /**
   * Creates/returns the singleton instance.
   */
  static getInstance(
    registry?: PlatformRegistry,
    classifier?: IClassifier,
    escalation?: EscalationStateMachine,
    syncService?: SyncService | null
  ): ContentEngine {
    if (!ContentEngine.instance) {
      if (!registry || !classifier || !escalation) {
        throw new Error('First call to getInstance() must provide all dependencies');
      }
      ContentEngine.instance = new ContentEngine(registry, classifier, escalation, syncService || null);
    }
    return ContentEngine.instance;
  }

  /**
   * Resets the singleton (for testing only).
   */
  static _resetForTesting(): void {
    if (ContentEngine.instance) {
      ContentEngine.instance.stop();
    }
    ContentEngine.instance = null;
  }

  /**
   * Starts the content engine.
   * Detects the active platform and subscribes to content events.
   */
  start(): void {
    if (this._running) return;

    // Detect which platform we're on
    this.activeStrategy = this.registry.getActiveStrategy();

    if (!this.activeStrategy) {
      console.log('[DoomscrollInterrupter] Not on a supported feed — engine dormant');
      // Set up a watcher for navigation to a supported feed
      this._watchForNavigation();
      return;
    }

    console.log(`[DoomscrollInterrupter] Active on ${this.activeStrategy.name}`);
    this._running = true;

    // Subscribe to new content events via the strategy's observer
    this.activeStrategy.observeNewContent((el) => {
      if (!this._paused) {
        this.onNewContent(el);
      }
    });
  }

  /**
   * Stops the content engine and cleans up.
   */
  stop(): void {
    if (this.activeStrategy) {
      this.activeStrategy.cleanup();
    }
    this._running = false;
    this.activeStrategy = null;
  }

  /**
   * Pauses the engine (no classification, no overlays).
   */
  pause(): void {
    this._paused = true;
    this.escalation.reset();
    console.log('[DoomscrollInterrupter] Paused');
  }

  /**
   * Resumes the engine.
   */
  resume(): void {
    this._paused = false;
    console.log('[DoomscrollInterrupter] Resumed');
  }

  /**
   * Returns whether the engine is paused.
   */
  isPaused(): boolean {
    return this._paused;
  }

  /**
   * Core pipeline: called when a new content item is detected.
   */
  onNewContent(element: Element): void {
    try {
      if (!this.activeStrategy) return;

      // Step 1: Extract metadata (platform strategy handles DOM)
      const metadata = this.activeStrategy.extractContent(element);

      // Skip if we got empty metadata (DOM not ready yet)
      if (!metadata.title && !metadata.channel) {
        console.log('[DoomscrollInterrupter] Empty metadata — skipping classification');
        return;
      }

      // Step 2: Classify the content
      const result = this.classifier.classify(metadata);

      console.log(
        `[DoomscrollInterrupter] ${result.category} (${(result.confidence * 100).toFixed(0)}%) — "${metadata.title.substring(0, 60)}"`
      );

      // Step 3: Update escalation (this handles overlay display internally)
      this.escalation.handleClassification(result, metadata);

      // Step 4: Notify background for stats update
      this._notifyBackground({
        type: 'CLASSIFICATION',
        data: {
          category: result.category,
          confidence: result.confidence,
          platform: metadata.platform,
          escalationLevel: this.escalation.getCurrentLevel(),
        },
      });
    } catch (error) {
      console.error('[DoomscrollInterrupter] Error in content pipeline:', error);
    }
  }

  /**
   * Swaps the classifier at runtime (e.g., when embedding model finishes loading).
   */
  swapClassifier(newClassifier: IClassifier): void {
    this.classifier = newClassifier;
    console.log(`[DoomscrollInterrupter] Classifier swapped to: ${newClassifier.name}`);
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  /**
   * Watches for SPA navigation to a supported feed.
   * YouTube is an SPA — page navigations don't trigger full reloads.
   */
  private _watchForNavigation(): void {
    // Listen for YouTube's navigation events
    const checkNavigation = (): void => {
      if (!this._running) {
        const strategy = this.registry.getActiveStrategy();
        if (strategy) {
          console.log(`[DoomscrollInterrupter] Navigated to ${strategy.name} — starting engine`);
          this.activeStrategy = strategy;
          this.start();
        }
      }
    };

    // Watch for YouTube SPA navigation
    window.addEventListener('yt-navigate-finish', checkNavigation);
    window.addEventListener('popstate', checkNavigation);

    // Also watch for URL changes via title changes
    const titleObserver = new MutationObserver(checkNavigation);
    const titleEl = document.querySelector('title');
    if (titleEl) {
      titleObserver.observe(titleEl, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }

  /**
   * Sends a message to the background service worker.
   */
  private _notifyBackground(message: Record<string, unknown>): void {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage(message).catch(() => {
          // Silently fail if background is not available
        });
      }
    } catch (error) {
      // Silently fail if chrome runtime is not available
    }
  }
}
