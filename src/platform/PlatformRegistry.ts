/**
 * platform/PlatformRegistry.ts — Singleton registry for platform strategies
 * 
 * SOLID: Open/Closed Principle + Singleton Pattern
 * Register new platform strategies with one line. The registry finds the
 * active strategy at runtime based on the current URL/host.
 */

import { IPlatformStrategy } from '../types';

export class PlatformRegistry {
  private static instance: PlatformRegistry | null = null;
  private strategies: Map<string, IPlatformStrategy> = new Map();

  private constructor() {}

  /**
   * Returns the singleton instance.
   */
  static getInstance(): PlatformRegistry {
    if (!PlatformRegistry.instance) {
      PlatformRegistry.instance = new PlatformRegistry();
    }
    return PlatformRegistry.instance;
  }

  /**
   * Resets the singleton (for testing only).
   */
  static _resetForTesting(): void {
    if (PlatformRegistry.instance) {
      // Cleanup all strategies
      for (const strategy of PlatformRegistry.instance.strategies.values()) {
        strategy.cleanup();
      }
    }
    PlatformRegistry.instance = null;
  }

  /**
   * Register a platform strategy.
   */
  register(strategy: IPlatformStrategy): void {
    this.strategies.set(strategy.name, strategy);
  }

  /**
   * Returns the first strategy where isActive() is true.
   * In practice, only one platform is active at a time.
   */
  getActiveStrategy(): IPlatformStrategy | null {
    for (const strategy of this.strategies.values()) {
      if (strategy.isActive()) return strategy;
    }
    return null;
  }

  /**
   * Get a strategy by name.
   */
  getStrategy(name: string): IPlatformStrategy | undefined {
    return this.strategies.get(name);
  }

  /**
   * Returns all registered strategy names.
   */
  getRegisteredPlatforms(): string[] {
    return [...this.strategies.keys()];
  }
}
