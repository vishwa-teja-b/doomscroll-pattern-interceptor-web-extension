/**
 * platform/YouTubeShortsStrategy.ts — YouTube Shorts DOM scraping implementation
 * 
 * SOLID: Single Responsibility
 * This class knows ONLY how to read YouTube Shorts DOM. It doesn't know about
 * classification, escalation, or overlays. When YouTube changes their DOM,
 * only this file needs to change.
 * 
 * Detection approach:
 * - YouTube Shorts use `ytd-reel-video-renderer` elements in a vertical feed
 * - The active (visible) Short has the `is-active` attribute
 * - MutationObserver watches for `is-active` attribute changes
 * - Fallback: URL-based detection for `/shorts/VIDEO_ID` pattern
 */

import { PlatformStrategy } from './PlatformStrategy';
import { ContentMetadata, ContentCallback } from '../types';
import { PLATFORM_CONFIG } from '../config';

export class YouTubeShortsStrategy extends PlatformStrategy {
  private _feedObserver: MutationObserver | null = null;
  private _navigationObserver: MutationObserver | null = null;
  private _lastVideoId: string | null = null;
  private _debounceTimer: number | null = null;
  private _contentCallback: ContentCallback | null = null;

  constructor() {
    super('youtube_shorts', ['*://www.youtube.com/*']);
  }

  /**
   * Returns true if we're on a YouTube Shorts page.
   * Checks URL path — Shorts live at /shorts or /shorts/VIDEO_ID
   */
  isActive(): boolean {
    return (
      location.hostname === 'www.youtube.com' &&
      (location.pathname.startsWith('/shorts') || location.pathname === '/shorts')
    );
  }

  /**
   * Returns the container selector for overlay injection.
   * The Shorts feed container varies — we target the renderer container.
   */
  getContainerSelector(): string {
    return 'ytd-shorts, ytd-reel-video-renderer[is-active], #shorts-container';
  }

  /**
   * Extracts metadata from the currently active YouTube Short.
   * 
   * YouTube Shorts DOM structure (as of 2024-2025):
   * ytd-reel-video-renderer[is-active]
   *   ├── #shorts-title / h2.ytShortsVideoTitleViewModelShortsVideoTitle
   *   ├── ytd-channel-name / #channel-name
   *   ├── #description / yt-formatted-string (description)
   *   └── Various metadata elements
   * 
   * We use multiple selector fallbacks because YouTube A/B tests their DOM.
   */
  extractContent(activeElement?: Element): ContentMetadata {
    const container = activeElement || this._getActiveRenderer();

    if (!container) {
      return this._emptyMetadata();
    }

    const title = this._extractTitle(container);
    const channel = this._extractChannel(container);
    const description = this._extractDescription(container);
    const hashtags = this._extractHashtags(title + ' ' + description);
    const videoId = this._extractVideoId();

    return {
      title,
      channel,
      description,
      hashtags,
      videoId,
      platform: this.name,
    };
  }

  /**
   * Sets up observers to detect when a new Short scrolls into view.
   * 
   * Strategy:
   * 1. Watch for `is-active` attribute changes on reel renderers (primary)
   * 2. Watch for URL changes (fallback — catches SPA navigation)
   * 3. Debounce to prevent duplicate fires on rapid scrolling
   */
  observeNewContent(callback: ContentCallback): void {
    this._contentCallback = callback;

    // Strategy 1: Watch for is-active attribute changes on reel renderers
    this._setupFeedObserver(callback);

    // Strategy 2: Watch for URL changes (SPA navigation)
    this._setupNavigationObserver(callback);

    // Fire immediately if we're already on a Short
    if (this.isActive()) {
      this._debouncedFire(callback);
    }
  }

  /**
   * Tears down all observers.
   */
  cleanup(): void {
    if (this._feedObserver) {
      this._feedObserver.disconnect();
      this._feedObserver = null;
    }
    if (this._navigationObserver) {
      this._navigationObserver.disconnect();
      this._navigationObserver = null;
    }
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    this._lastVideoId = null;
    this._contentCallback = null;
  }

  // ─── Private: DOM Extraction Methods ──────────────────────────────────────

  /**
   * Finds the currently active reel renderer element.
   * Uses multiple selector strategies for resilience.
   */
  private _getActiveRenderer(): Element | null {
    // Primary: look for the is-active attribute
    const active = document.querySelector('ytd-reel-video-renderer[is-active]');
    if (active) return active;

    // Fallback 1: look for the focused/visible renderer
    const renderers = document.querySelectorAll('ytd-reel-video-renderer');
    for (const renderer of renderers) {
      if (renderer.hasAttribute('is-active') || this._isInViewport(renderer)) {
        return renderer;
      }
    }

    // Fallback 2: try the shorts player container
    return (
      document.querySelector('#shorts-player') ||
      document.querySelector('ytd-shorts')
    );
  }

  /**
   * Extracts the video title with multiple selector fallbacks.
   */
  private _extractTitle(container: Element): string {
    // Try multiple selectors — YouTube A/B tests different DOM structures
    const selectors = [
      // Modern Shorts title (2024+)
      'yt-shorts-video-title-view-model h2 span',
      'h2.ytShortsVideoTitleViewModelShortsVideoTitle span',
      // Older Shorts title
      '#shorts-title',
      '#title-text',
      'h2 a.yt-simple-endpoint',
      // Fallback: any heading in the renderer
      'h2 span',
      'yt-formatted-string#text',
    ];

    for (const selector of selectors) {
      const el = container.querySelector(selector);
      if (el && el.textContent?.trim()) {
        return el.textContent.trim();
      }
    }

    // Last resort: try to get title from the page
    return this._extractTitleFromPage();
  }

  /**
   * Extracts channel name with multiple selector fallbacks.
   */
  private _extractChannel(container: Element): string {
    const selectors = [
      // Modern channel name elements
      'ytd-channel-name #text a',
      'ytd-channel-name #text',
      '#channel-name a',
      '#channel-name #text',
      'yt-formatted-string.ytd-channel-name a',
      // Fallback patterns
      '.ytd-reel-player-header-renderer #channel-name a',
      '#owner-name a',
      // Broader search
      'a.yt-simple-endpoint[href*="/@"]',
    ];

    for (const selector of selectors) {
      const el = container.querySelector(selector);
      if (el && el.textContent?.trim()) {
        return el.textContent.trim();
      }
    }

    return '';
  }

  /**
   * Extracts description text (often minimal on Shorts).
   */
  private _extractDescription(container: Element): string {
    const selectors = [
      '#description-text',
      '#description yt-formatted-string',
      '#snippet-text',
      // Shorts often embed description in the title area
      'yt-formatted-string[slot="content"]',
    ];

    for (const selector of selectors) {
      const el = container.querySelector(selector);
      if (el && el.textContent?.trim()) {
        return el.textContent.trim();
      }
    }

    return '';
  }

  /**
   * Extracts hashtags from combined text content.
   */
  private _extractHashtags(text: string): string[] {
    if (!text) return [];
    const matches = text.match(/#[\w\u0080-\uFFFF]+/g);
    return matches
      ? [...new Set(matches.map(h => h.toLowerCase()))]
      : [];
  }

  /**
   * Extracts video ID from the current URL.
   * YouTube Shorts URL format: /shorts/VIDEO_ID
   */
  private _extractVideoId(): string {
    const match = location.pathname.match(/\/shorts\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : '';
  }

  /**
   * Fallback title extraction from the page level.
   */
  private _extractTitleFromPage(): string {
    // Try the page title (YouTube sets "TITLE - YouTube" format)
    const pageTitle = document.title;
    if (pageTitle && pageTitle !== 'YouTube') {
      return pageTitle.replace(/ - YouTube$/, '').trim();
    }
    return '';
  }

  /**
   * Returns empty metadata object when no content is found.
   */
  private _emptyMetadata(): ContentMetadata {
    return {
      title: '',
      channel: '',
      description: '',
      hashtags: [],
      videoId: '',
      platform: this.name,
    };
  }

  // ─── Private: Observer Setup ──────────────────────────────────────────────

  /**
   * Sets up a MutationObserver to watch for new active reel renderers.
   * 
   * Watches for:
   * 1. `is-active` attribute changes on existing renderers
   * 2. New renderer elements being added to the feed
   */
  private _setupFeedObserver(callback: ContentCallback): void {
    this._feedObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        // Case 1: Attribute change — a renderer became active
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'is-active' &&
          (mutation.target as Element).hasAttribute('is-active')
        ) {
          this._debouncedFire(callback, mutation.target as Element);
          return;
        }

        // Case 2: New nodes added — new renderers loaded into feed
        if (mutation.type === 'childList') {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const el = node as Element;
              // Check if the added node is a reel renderer
              if (
                el.tagName === 'YTD-REEL-VIDEO-RENDERER' &&
                el.hasAttribute('is-active')
              ) {
                this._debouncedFire(callback, el);
                return;
              }
              // Check children of added nodes
              const activeChild = el.querySelector?.(
                'ytd-reel-video-renderer[is-active]'
              );
              if (activeChild) {
                this._debouncedFire(callback, activeChild);
                return;
              }
            }
          }
        }
      }
    });

    // Observe the entire body for attribute changes on reel renderers
    // and child list changes on the feed container
    this._feedObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['is-active'],
      childList: true,
      subtree: true,
    });
  }

  /**
   * Sets up a URL observer to detect SPA navigation to/from Shorts.
   * YouTube is an SPA — page navigations don't trigger full reloads.
   */
  private _setupNavigationObserver(callback: ContentCallback): void {
    // Watch for URL changes by observing the title element
    // (YouTube updates the title on navigation)
    this._navigationObserver = new MutationObserver(() => {
      if (this.isActive()) {
        this._debouncedFire(callback);
      }
    });

    const titleEl = document.querySelector('title');
    if (titleEl) {
      this._navigationObserver.observe(titleEl, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    // Also listen for popstate (back/forward navigation)
    window.addEventListener('popstate', () => {
      if (this.isActive()) {
        this._debouncedFire(callback);
      }
    });

    // Listen for YouTube's custom navigation events
    window.addEventListener('yt-navigate-finish', () => {
      if (this.isActive()) {
        this._debouncedFire(callback);
      }
    });
  }

  /**
   * Debounced content fire — prevents duplicate processing on rapid scroll.
   * Only fires if the video ID has changed since the last fire.
   */
  private _debouncedFire(callback: ContentCallback, element?: Element): void {
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
    }

    this._debounceTimer = window.setTimeout(() => {
      const videoId = this._extractVideoId();

      // Skip if same video (prevent duplicate classification)
      if (videoId && videoId === this._lastVideoId) {
        return;
      }

      this._lastVideoId = videoId;
      const activeEl = element || this._getActiveRenderer();
      if (activeEl) {
        callback(activeEl);
      }
    }, PLATFORM_CONFIG.CONTENT_DEBOUNCE_MS);
  }

  /**
   * Checks if an element is in the viewport.
   */
  private _isInViewport(el: Element): boolean {
    const rect = el.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <=
        (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }
}
