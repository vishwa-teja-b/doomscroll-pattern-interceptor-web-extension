/**
 * platform/PlatformStrategy.ts — Strategy interface for platform-specific DOM scraping
 * 
 * SOLID: Open/Closed Principle
 * New platforms (Instagram Reels, Facebook Shorts, TikTok web) implement this
 * interface — zero changes to classifier, escalation, or sync logic.
 * 
 * Contract:
 * - isActive()           → true if current page is this platform's short-form feed
 * - getContainerSelector → CSS selector for the scrollable feed container
 * - extractContent(el)   → reads active item DOM → ContentMetadata
 * - observeNewContent(cb)→ sets up observers, calls cb on new item
 * - cleanup()            → tears down observers
 */

import { ContentMetadata, ContentCallback, IPlatformStrategy } from '../types';

export abstract class PlatformStrategy implements IPlatformStrategy {
  name: string;
  hostPatterns: string[];

  /**
   * @param name - Platform identifier (e.g., 'youtube_shorts')
   * @param hostPatterns - URL patterns this strategy handles
   */
  protected constructor(name: string, hostPatterns: string[]) {
    this.name = name;
    this.hostPatterns = hostPatterns;
  }

  /**
   * Returns true if the current page is this platform's short-form feed.
   */
  abstract isActive(): boolean;

  /**
   * Returns the CSS selector for the scrollable feed container.
   * Used for overlay injection targeting.
   */
  abstract getContainerSelector(): string;

  /**
   * Reads the currently active item's DOM and returns structured metadata.
   * @param activeElement - Optional: the specific element to extract from
   */
  abstract extractContent(activeElement?: Element): ContentMetadata;

  /**
   * Sets up observers (MutationObserver, IntersectionObserver, URL watcher)
   * that call the callback whenever a new item scrolls into view.
   * @param callback - Called with the new active element
   */
  abstract observeNewContent(callback: ContentCallback): void;

  /**
   * Tears down all observers. Called when navigating away from the feed.
   */
  abstract cleanup(): void;
}
