# TypeScript Files - Complete Reference

## Overview
This document provides a detailed reference for all TypeScript files created during the conversion.

---

## Core Type Definitions

### `src/types.ts` ⭐
**The central hub of all type definitions**

**Exports:**
- Enums: `Category`, `EscalationLevel`, `ExtensionState`
- Interfaces: 15+ core interfaces
- Type Aliases: Callback types and utility types

**Key Exports:**
```typescript
export enum Category { EDUCATIONAL, DOPAMINE_SLOP, MIXED }
export enum EscalationLevel { SILENT, SOFT_NUDGE, HARD_INTERRUPT }
export interface ContentMetadata { ... }
export interface ClassificationResult { ... }
export interface IClassifier { ... }
export interface IPlatformStrategy { ... }
export interface IOverlay { ... }
```

**Usage:** Import all type definitions from this file
```typescript
import { Category, ContentMetadata, IClassifier } from './types';
```

---

## Configuration

### `src/config.ts`
**Single source of truth for all configuration constants**

**Exports:**
- `CATEGORIES`: Classification category constants
- `ESCALATION_CONFIG`: Escalation thresholds and levels
- `CLASSIFIER_CONFIG`: Classifier configuration
- `CLASSIFIER_CONSTANTS`: Model parameters
- `SYNC_CONFIG`: Batch logging settings
- `PLATFORM_CONFIG`: Platform detection settings
- `DEFAULT_EXTENSION_CONFIG`: Default extension settings

**Usage:**
```typescript
import { ESCALATION_CONFIG, CATEGORIES } from './config';

if (count >= ESCALATION_CONFIG.SOFT_NUDGE_THRESHOLD) {
  // Escalate to soft nudge
}
```

---

## Entry Points

### `content.ts` ⭐
**Content script composition root - runs on YouTube pages**

**Responsibilities:**
1. Guard against multiple initialization
2. Check if extension is paused
3. Instantiate all dependencies in correct order
4. Wire up MessageListener for pause/unpause
5. Start ContentEngine

**Key Functions:**
- `checkPausedState()`: Check if extension is paused
- `initialize()`: Main initialization flow

**Imports:**
- ContentEngine, PlatformRegistry, YouTubeShortsStrategy
- KeywordClassifier, ClassifierFactory
- EscalationStateMachine, SyncService
- Configuration modules

**Chrome APIs Used:**
- `chrome.storage.local.get()`
- `chrome.runtime.onMessage.addListener()`

---

### `background.ts` ⭐
**Service worker - handles background tasks**

**Responsibilities:**
1. Initialize extension on install
2. Handle periodic sync alarm
3. Relay messages between popup and content scripts
4. Manage pause/unpause state
5. Update badge text

**Event Listeners:**
- `chrome.runtime.onInstalled` - Setup default config
- `chrome.alarms.onAlarm` - Periodic sync and unpause
- `chrome.runtime.onMessage` - Message relay

**Message Types Handled:**
- `PAUSE` - Pause extension for duration
- `UNPAUSE` - Unpause immediately
- `GET_STATUS` - Get current pause status
- `FLUSH_SYNC` - Flush batch queue

**Chrome APIs Used:**
- `chrome.storage.local.set/get`
- `chrome.alarms.create/clear`
- `chrome.tabs.query/sendMessage`
- `chrome.action.setBadgeText`

---

## Data Layer

### `data/seed_examples.ts`
**Seed data and embedding loading**

**Exports:**
- `seedExamples`: Placeholder seed set
- `loadSeedEmbeddings()`: Async function to load from JSON

**Responsibilities:**
- Load pre-computed seed embeddings from JSON file
- Provide fallback empty seed set
- Handle loading errors gracefully

**Usage:**
```typescript
import { loadSeedEmbeddings } from './data/seed_examples';

const seeds = await loadSeedEmbeddings();
const classifier = new SeedSetClassifier(seeds);
```

---

## Platform Layer

### `src/platform/PlatformStrategy.ts`
**Abstract base class for platform-specific DOM scraping**

**Exports:**
- `PlatformStrategy`: Abstract class

**Abstract Methods:**
- `isActive()`: Check if current page matches platform
- `getContainerSelector()`: CSS selector for overlay injection
- `extractContent(activeElement?)`: Extract metadata from DOM
- `observeNewContent(callback)`: Set up observers
- `cleanup()`: Tear down observers

**Design Pattern:** Strategy Pattern
**Role:** Open/Closed Principle - new platforms extend, don't modify

```typescript
export abstract class PlatformStrategy implements IPlatformStrategy {
  protected constructor(name: string, hostPatterns: string[]) { }
  abstract isActive(): boolean;
  abstract extractContent(activeElement?: Element): ContentMetadata;
}
```

---

### `src/platform/YouTubeShortsStrategy.ts`
**YouTube Shorts DOM scraping implementation**

**Extends:** `PlatformStrategy`

**Key Methods:**
- `isActive()`: Check if on `/shorts` URL
- `extractContent()`: Read YouTube Shorts DOM
- `observeNewContent()`: MutationObserver + URL watcher

**Private Helpers:**
- `_extractTitle()`: Multiple selector fallbacks
- `_extractChannel()`: Channel name extraction
- `_extractDescription()`: Description text
- `_extractHashtags()`: Hashtag parsing
- `_extractVideoId()`: URL-based video ID extraction

**Observers Set Up:**
1. MutationObserver for `is-active` attribute changes
2. Navigation observer for URL changes
3. YouTube custom event listener (`yt-navigate-finish`)

**Debouncing:** Prevents duplicate classification on rapid scroll

---

### `src/platform/PlatformRegistry.ts`
**Singleton registry for platform strategies**

**Design Pattern:** Singleton + Registry

**Methods:**
- `getInstance()`: Get singleton instance
- `register(strategy)`: Add platform strategy
- `getActiveStrategy()`: Find active platform
- `getStrategy(name)`: Get by name
- `getRegisteredPlatforms()`: List all platforms

**Usage:**
```typescript
const registry = PlatformRegistry.getInstance();
registry.register(new YouTubeShortsStrategy());
const active = registry.getActiveStrategy();
```

**Singleton Guarantee:** Only one registry per tab prevents duplicate observers

---

## Classifier Layer

### `src/classifier/similarity.ts`
**Vector math utilities for embeddings**

**Exports:**
- `cosineSimilarity(a, b)`: Calculate cosine similarity
- `computeSimilarities(query, targets)`: Score query against targets
- `avgTopK(similarities, k)`: Average of top-K scores

**Mathematical Functions:**
- Cosine similarity: `(a·b) / (|a| |b|)`
- Returns value between -1 and 1
- Handles zero vectors safely

**Usage:**
```typescript
const similarities = computeSimilarities(embedding, seeds);
const topKScore = avgTopK(similarities, 5);
```

---

### `src/classifier/KeywordClassifier.ts`
**Lightweight fallback classifier (no model needed)**

**Implements:** `IClassifier`

**Classification Approach:**
1. Keyword matching (40% weight)
2. Hashtag analysis (15% weight)
3. Channel name scoring (30% weight)
4. Emoji density analysis (15% weight)

**Embedded Lists:**
- `EDUCATIONAL_KEYWORDS`: 30+ education-related terms
- `SLOP_KEYWORDS`: 40+ engagement-farming terms
- `SLOP_EMOJI_PATTERNS`: 20+ dopamine-triggering emojis

**Key Methods:**
- `classify(metadata)`: Main classification
- `_scoreKeywords()`: Keyword matching
- `_scoreEmojis()`: Emoji density
- `_scoreHashtags()`: Hashtag pattern
- `_scoreChannel()`: Creator recognition

**Strengths:**
- Instant (no model loading)
- High accuracy on short titles
- Works offline

**Limitations:**
- No semantic understanding
- Can't handle nuance

---

### `src/classifier/SeedSetClassifier.ts`
**Embedding-based classifier using transformers.js**

**Implements:** `IClassifier`

**Initialization:**
```typescript
const classifier = new SeedSetClassifier(seedEmbeddings);
await classifier.initialize(); // Load model async
```

**Methods:**
- `classify(metadata)`: Sync classification (uses fallback)
- `classifyAsync(metadata)`: Async with embeddings
- `initialize()`: Load transformer model
- `isModelReady()`: Check model status

**Model Details:**
- Model: `Xenova/all-MiniLM-L6-v2`
- Dimensions: 384
- Loading: Lazy loaded in background
- Fallback: KeywordClassifier if model unavailable

**Advantages:**
- Semantic understanding
- Better for nuanced content
- Learns from seed examples

**Limitations:**
- Requires model loading (~50MB)
- Slower than keyword classifier

---

### `src/classifier/ClassifierFactory.ts`
**Factory for creating the right classifier**

**Design Pattern:** Factory Method

**Supported Types:**
- `'keyword'`: Always returns KeywordClassifier
- `'seed_set'`: Returns SeedSetClassifier (if seeds available)
- `'hybrid'`: Future two-stage classification (not implemented)

**Usage:**
```typescript
const config: ClassifierConfig = { type: 'keyword' };
const classifier = ClassifierFactory.create(config);
// Returns IClassifier (type-safe)
```

**Design Benefits:**
- New classifier types = new factory case
- ContentEngine doesn't care which classifier it gets
- Easy to swap implementations

---

## Escalation Layer

### `src/escalation/EscalationStateMachine.ts`
**Progressive friction state machine**

**Design Pattern:** State Machine + Singleton

**States:**
- `SILENT` (0-2 consecutive slop): No intervention
- `SOFT_NUDGE` (3-5 consecutive slop): Dim + badge
- `HARD_INTERRUPT` (6+ consecutive slop): Blur + reflection

**State Transitions:**
```
SILENT
  ↓ (slop #3)
SOFT_NUDGE
  ↓ (slop #6)
HARD_INTERRUPT
  ↑ (educational resets)
SILENT
```

**Key Methods:**
- `handleClassification(result, metadata)`: Process classification
- `handleCorrection()`: User says "This IS educational"
- `handleDismiss()`: User dismisses overlay
- `handleReflection(text)`: User submits reflection
- `reset()`: Clear all state

**Session Stats Tracked:**
- `totalShorts`: Total videos seen
- `educationalCount`: Educational videos
- `slopCount`: Dopamine-slop videos
- `mixedCount`: Ambiguous videos
- `interventionCount`: Overlays shown
- `currentStreak`: Consecutive slop count
- `sessionDuration`: Time on feed

**Dismiss-Spam Detection:**
- Tracks dismiss button clicks
- 3+ clicks in 10 seconds → escalate to hard interrupt
- Prevents habituation

**Singleton Guarantee:** Only one state machine per tab

---

## Overlay Layer

### `src/overlays/OverlayFactory.ts`
**Factory for creating the right overlay**

**Design Pattern:** Factory Method

**Overlay Types:**
- `SILENT`: null (no overlay)
- `SOFT_NUDGE`: SoftNudgeOverlay
- `HARD_INTERRUPT`: HardInterruptOverlay

**Usage:**
```typescript
const stats: SessionStats = { /* ... */ };
const overlay = OverlayFactory.create(EscalationLevel.SOFT_NUDGE, stats);
overlay?.show();
```

---

### `src/overlays/SoftNudgeOverlay.ts`
**Tier 1 intervention: Dim + floating badge**

**Implements:** `IOverlay`

**Visual Elements:**
- Full-screen dim overlay (40% opacity)
- Floating badge with icon and message
- Action buttons: "This IS educational" + "Dismiss"
- Animated timer bar
- Auto-dismiss after 4 seconds

**Key Methods:**
- `show()`: Render overlay with animation
- `dismiss()`: Fade out and remove
- `onDismiss(callback)`: Wire up dismiss handler
- `onCorrection(callback)`: Wire up correction handler

**Private Helpers:**
- `_createDimOverlay()`: Create background dim
- `_createBadge()`: Create message badge
- `_startAutoDismiss()`: Timer and progress bar
- `_clearTimers()`: Clean up timers

**User Interactions:**
- Click "This IS educational" → correction
- Click "Dismiss" → dismiss (dismiss-spam tracked)
- Auto-dismiss after 4s → dismiss silently

---

### `src/overlays/HardInterruptOverlay.ts`
**Tier 2 intervention: Blur + reflection prompt**

**Implements:** `IHardInterruptOverlay`

**Visual Elements:**
- Full-screen blur backdrop
- Central card with emoji and title
- Session stats display
- Reflection text input (min 20 chars)
- Progress bar showing character count
- Action buttons

**Key Methods:**
- `show()`: Render with animation
- `dismiss()`: Exit animation
- `onDismiss()`: Dismiss callback
- `onCorrection()`: Correction callback
- `onReflection(callback)`: Reflection text handler

**Reflection Prompts** (varies to prevent habituation):
1. "Type one honest sentence about what you're feeling right now."
2. "What were you hoping to find in this scroll session?"
3. "If you stopped scrolling right now, what would you do instead?"
4. "Write one thing that happened today that actually mattered."
5. "What would future-you think about this last half hour?"

**Form Validation:**
- Minimum 20 characters required
- Real-time character count
- Progress bar visualization
- "Continue scrolling" button disabled until min chars met

**Design Principle:** Metacognition over binary choice
- Forces reflection instead of just "are you sure?"
- User must articulate reason to continue

---

## Sync & Logging Layer

### `src/sync/SyncService.ts`
**Batch logging with privacy-first architecture**

**Design Pattern:** Singleton

**Data Logged:**
- `timestamp`: When content was seen
- `platform`: Where it was seen
- `category`: Classification result
- `confidence`: Confidence score
- `escalation_level`: Current intervention level
- `was_corrected`: Whether user corrected it

**Data NOT Logged:**
- Video titles
- Video descriptions
- Channel names
- URLs
- Raw content of any kind

**Methods:**
- `logEntry(entry)`: Add to batch queue
- `correctLastEntry(category)`: Correct last entry
- `logReflection(text)`: Store reflection locally
- `flush()`: Send batch to storage
- `getEntries()`: Get pending entries
- `getReflections()`: Get local reflections

**Reflection Storage:**
- Stored locally only
- Never sent to backend
- Privacy-preserving

**Flushing:**
- Automatic every 5 minutes
- Forced when batch reaches 50 entries
- On-demand via `flush()`
- Persisted to chrome.storage

**Backend Integration** (Phase 3):
```typescript
// Prepared but not implemented
async _sendToBackend(entries: SyncEntry[]): Promise<void> {
  // POST to backend URL with sanitized entries
}
```

---

## Main Orchestrator

### `src/ContentEngine.ts`
**Composition root and main orchestrator**

**Design Pattern:** Singleton + Dependency Injection

**Responsibilities:**
1. Detect active platform
2. Subscribe to content events
3. Run classification pipeline
4. Trigger escalation
5. Manage pause/resume state

**Pipeline:**
```
New content detected
  ↓
Platform strategy extracts metadata
  ↓
Classifier categorizes content
  ↓
Escalation machine updates state
  ↓
Sync service logs entry
  ↓
Background notified for stats
```

**Key Methods:**
- `getInstance()`: Get singleton
- `start()`: Detect platform and begin
- `stop()`: Cleanup
- `pause()`: Disable without stopping
- `resume()`: Re-enable
- `onNewContent(element)`: Pipeline trigger
- `swapClassifier(newClassifier)`: Runtime swap

**Example Initialization:**
```typescript
const registry = PlatformRegistry.getInstance();
const classifier = ClassifierFactory.create(config);
const escalation = EscalationStateMachine.getInstance(syncService);
const engine = ContentEngine.getInstance(registry, classifier, escalation, syncService);

engine.start(); // Begin monitoring
```

**Dependency Injection:**
- All dependencies provided to constructor
- Nothing instantiated internally
- Easy to test with mock objects

---

## Summary Table

| File | Purpose | Pattern | Lines |
|------|---------|---------|-------|
| `types.ts` | Type definitions | Central hub | 200+ |
| `config.ts` | Constants | DRY | 100+ |
| `content.ts` | Entry point | Composition | 150 |
| `background.ts` | Service worker | Message handler | 150 |
| `ContentEngine.ts` | Orchestrator | Singleton | 200+ |
| `PlatformStrategy.ts` | Strategy base | Abstract | 50 |
| `YouTubeShortsStrategy.ts` | YouTube impl | Strategy | 350 |
| `PlatformRegistry.ts` | Registry | Singleton | 80 |
| `similarity.ts` | Vector math | Utilities | 60 |
| `KeywordClassifier.ts` | Keyword classifier | IClassifier | 250 |
| `SeedSetClassifier.ts` | Embedding classifier | IClassifier | 150 |
| `ClassifierFactory.ts` | Classifier factory | Factory | 50 |
| `EscalationStateMachine.ts` | State machine | Singleton | 300+ |
| `OverlayFactory.ts` | Overlay factory | Factory | 40 |
| `SoftNudgeOverlay.ts` | Tier 1 overlay | IOverlay | 200 |
| `HardInterruptOverlay.ts` | Tier 2 overlay | IOverlay | 250 |
| `SyncService.ts` | Batch logging | Singleton | 200 |
| `seed_examples.ts` | Seed loader | Utilities | 30 |

---

## Import Paths Quick Reference

```typescript
// Core types
import { Category, ContentMetadata, IClassifier } from './types';

// Configuration
import { ESCALATION_CONFIG, CATEGORIES } from './config';

// Platform
import { PlatformStrategy } from './platform/PlatformStrategy';
import { YouTubeShortsStrategy } from './platform/YouTubeShortsStrategy';
import { PlatformRegistry } from './platform/PlatformRegistry';

// Classification
import { KeywordClassifier } from './classifier/KeywordClassifier';
import { SeedSetClassifier } from './classifier/SeedSetClassifier';
import { ClassifierFactory } from './classifier/ClassifierFactory';
import { cosineSimilarity, computeSimilarities } from './classifier/similarity';

// Escalation
import { EscalationStateMachine } from './escalation/EscalationStateMachine';

// Overlays
import { SoftNudgeOverlay } from './overlays/SoftNudgeOverlay';
import { HardInterruptOverlay } from './overlays/HardInterruptOverlay';
import { OverlayFactory } from './overlays/OverlayFactory';

// Sync
import { SyncService } from './sync/SyncService';

// Main orchestrator
import { ContentEngine } from './ContentEngine';
```

---

**End of Reference Guide**
