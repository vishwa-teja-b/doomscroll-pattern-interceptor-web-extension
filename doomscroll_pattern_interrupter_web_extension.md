# Doomscroll Pattern Interrupter — Revised Plan

The core bet: **content classification, not time tracking.** Every existing blocker operates at the app level. This one distinguishes "3-minute physics explainer" from "47th consecutive gym-fail Short" — entirely client-side, privacy-first.

---

## First Principles & Building Intuition (5W1H)

### WHY — The Root Problem (reasoning from first principles)

**Start from the ground truth, not from existing products.**

The human brain didn't evolve for infinite content feeds. It evolved for a world where novelty was scarce and genuinely useful — a new fruit tree, an unfamiliar animal sound, a stranger approaching the village. The dopamine system exists to say "pay attention, this might matter."

Social media exploits this exact circuitry. Every new Short is a novel stimulus. The brain releases dopamine **before** it evaluates whether the content is valuable — it rewards *looking*, not *learning*. This is why you can watch 45 minutes of gym-fail compilations and feel worse afterward. The dopamine circuit fired on every swipe, but the prefrontal cortex (the "was that useful?" evaluator) never got a vote.

```
┌──────────────────────────────────────────────────────────────┐
│                   THE ATTENTION HIJACK                        │
│                                                              │
│   Novelty stimulus (new Short)                               │
│         │                                                    │
│         ▼                                                    │
│   Dopamine spike ("look at this!")  ← Algorithm optimizes    │
│         │                             for THIS moment        │
│         ▼                                                    │
│   Content consumed                                           │
│         │                                                    │
│         ▼                                                    │
│   Value evaluation ("was that useful?")  ← This happens      │
│         │                                  TOO LATE           │
│         ▼                                                    │
│   Next stimulus already loaded  ← Infinite scroll ensures    │
│                                    there's always a next one │
└──────────────────────────────────────────────────────────────┘
```

**The fundamental insight:** The problem isn't *time spent* on the app. It's that the user's own evaluation system (prefrontal cortex) gets bypassed by the speed of the feed. A person watching 2 hours of MIT lectures on YouTube is fine. A person watching 20 minutes of pure slop feels terrible. **Duration is the wrong metric. Content quality is the right one.**

**Why every existing solution fails — wrong abstraction layer:**

```
┌─────────────────────────────────────────────────────────────────┐
│              EXISTING SOLUTIONS vs. THIS ONE                     │
│                                                                 │
│  Layer 4: APP LEVEL ─── "You've been on YouTube for 30 min"    │
│           │              ↑ Opal, Screen Time, Digital Wellbeing │
│           │              ✗ Can't distinguish lecture from slop  │
│           │              ✗ Punishes learning alongside waste    │
│           │              ✗ User disables after 2 days           │
│           │                                                     │
│  Layer 3: FEED LEVEL ── "You've scrolled 50 items"             │
│           │              ↑ One Sec, app-open friction           │
│           │              ✗ Still blind to content quality       │
│           │              ✗ Uniform friction = quickly ignored   │
│           │                                                     │
│  Layer 2: CONTENT LEVEL "This specific Short is dopamine slop" │
│           │              ↑ THIS PROJECT                         │
│           │              ✓ Classifies WHAT you're watching      │
│           │              ✓ Never blocks educational content     │
│           │              ✓ Friction escalates, not repeats      │
│           │                                                     │
│  Layer 1: INTENT LEVEL  "Are you doing this deliberately?"     │
│                          ↑ Theoretical (brain-computer interface│
│                          someday, not buildable today)          │
└─────────────────────────────────────────────────────────────────┘
```

**The first-principles reasoning chain:**
1. Attention is finite → wasting it has real cost
2. Infinite scroll bypasses deliberate choice → the user isn't *choosing* to watch slop, they're *sliding* into it
3. Blocking at the app level punishes good and bad usage equally → users disable it
4. The only meaningful intervention operates at the **content level** → classify each item, intervene only on low-value content
5. Friction must escalate or it gets habituated → the 47th identical "are you sure?" dialog has zero effect
6. The classifier must be local → sending what you watch to a server is surveillance, not self-improvement

---

### WHAT — What exactly is being built?

**A Chrome browser extension** that acts as a real-time content quality filter for short-form video feeds, starting with YouTube Shorts.

**What it is NOT:**
| What it's NOT | Why not |
|---------------|---------|
| A screen-time blocker | Those are app-level (Layer 4). This is content-level (Layer 2). |
| A parental control tool | It's for adults who *want* to use their time better but can't break the scroll pattern unaided |
| A content filter/censor | It never blocks anything permanently. It adds friction. The user can always continue. |
| A data collection service | Raw content never leaves the device. Only labels + timestamps sync to backend. |
| An ad blocker | It doesn't touch ads. It classifies the actual content you're consuming. |

**What it IS — decomposed into atomic capabilities:**

```
┌─────────────────────────────────────────────────────────────────┐
│                    CAPABILITY STACK                              │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │  PERCEPTION   │  │ JUDGMENT     │  │ INTERVENTION       │    │
│  │              │  │              │  │                    │    │
│  │ "What is the │  │ "Is this     │  │ "Should I add     │    │
│  │  user looking│  │  worth their │  │  friction right    │    │
│  │  at right    │  │  time?"      │  │  now?"             │    │
│  │  now?"       │  │              │  │                    │    │
│  │              │  │              │  │                    │    │
│  │ DOM scraping │  │ Classifier   │  │ Escalation engine  │    │
│  │ title,       │  │ seed-set     │  │ silent → dim →     │    │
│  │ channel,     │  │ embedding    │  │ blur + type        │    │
│  │ captions     │  │ similarity   │  │                    │    │
│  └──────┬───────┘  └──────┬───────┘  └────────┬───────────┘    │
│         │                 │                    │                │
│         ▼                 ▼                    ▼                │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │  MEMORY       │  │ REFLECTION   │  │ PRIVACY            │    │
│  │              │  │              │  │                    │    │
│  │ Session log  │  │ Weekly AI    │  │ Local-only         │    │
│  │ (labels +    │  │ insight      │  │ classification.    │    │
│  │  timestamps  │  │ "You scroll  │  │ Labels-only sync.  │    │
│  │  only)       │  │  most on     │  │ Never raw content. │    │
│  │              │  │  Sundays"    │  │                    │    │
│  └──────────────┘  └──────────────┘  └────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

### WHO — Who is this for, and who are the actors in the system?

**Primary user:** A person who:
- Uses YouTube Shorts (or similar short-form feeds) on desktop
- Knows they waste time doomscrolling but can't stop through willpower alone
- Doesn't want to block the entire app (they also watch educational content there)
- Values privacy — doesn't want a service logging what they watch

**Why this person exists (market validation from first principles):**
- Screen Time reports exist because Apple/Google know this is a problem
- 200M+ users have tried app-level blockers and most disable them within a week
- The "I'll just watch one more" loop is universally recognized but unsolved
- Nobody has shipped a content-level solution because the classification problem was too hard for client-side until recently (transformers.js, ONNX Runtime Web)

**System actors — who does what:**

| Actor | Role | Touches user data? |
|-------|------|--------------------|
| **Content Script** | Reads DOM text (title, channel, captions). The "eyes" of the system. | Yes — reads page text, but text never leaves the device |
| **Local Classifier** | Decides if content is educational or slop. The "brain." | No — all computation is local, no network calls |
| **Escalation Engine** | Counts consecutive slop, decides when/how to intervene. The "judgment." | No — stateless counter in memory |
| **Overlay Renderer** | Shows the visual intervention. The "voice." | No — injects CSS/HTML into the page |
| **User** | Watches, scrolls, dismisses, corrects, types reflections. The human in the loop. | N/A — the user IS the data subject |
| **Background Sync** | Batches labels + timestamps, sends to backend. The "logger." | Yes — but only labels ("educational", "dopamine_slop"), never raw content |
| **LangGraph Agent** | Reads weekly label patterns, generates narrative insight. | Yes — but only reads aggregated labels, never what was watched |

---

### WHEN — When does each part of the system act?

This is the critical product question. Timing is everything — intervene too early and you annoy. Intervene too late and the damage is done.

```
Timeline of a doomscroll session:
═══════════════════════════════════════════════════════════════════

 Short #1          Short #2          Short #3          Short #4
 "Physics of       "Dog prank        "Wait for it      "She didn't
  black holes"      gone wrong 😂"    💀🔥 #fail"       see THAT 💀"
     │                 │                 │                 │
     ▼                 ▼                 ▼                 ▼
 ┌────────┐       ┌────────┐       ┌────────┐       ┌────────┐
 │CLASSIFY│       │CLASSIFY│       │CLASSIFY│       │CLASSIFY│
 │  edu   │       │  slop  │       │  slop  │       │  slop  │
 └───┬────┘       └───┬────┘       └───┬────┘       └───┬────┘
     │                 │                 │                 │
     ▼                 ▼                 ▼                 ▼
 counter = 0      counter = 1      counter = 2      counter = 3
                                                         │
 ══════════════════════════════════════════════════════════╪══
    SILENT ZONE (counter 0-2)                             │
    Nothing visible. Just logging.                        │
    User doesn't know the system exists yet.              │
 ═════════════════════════════════════════════════════════╪══
                                                         ▼
                                                    ┌──────────┐
                                                    │SOFT NUDGE│
                                                    │ Feed dims│
                                                    │ "3 in a  │
                                                    │  row —   │
                                                    │ autopilot│
                                                    │  ?"      │
                                                    └────┬─────┘
                                                         │
 Short #5          Short #6          Short #7
 "Only 1% can      "Day 347 of       "Sigma male
  solve this 🧠"    eating weird 🤮"   compilation #89"
     │                 │                 │
     ▼                 ▼                 ▼
 counter = 4      counter = 5      counter = 6
                                        │
 ═══════════════════════════════════════╪═════════════════════
    SOFT NUDGE ZONE (counter 3-5)       │
    Feed dimmed. Small badge visible.   │
    User gets the message but can       │
    choose to continue.                 │
 ═══════════════════════════════════════╪═════════════════════
                                        ▼
                                   ┌───────────────┐
                                   │HARD INTERRUPT  │
                                   │                │
                                   │ Full blur.     │
                                   │ "Type one      │
                                   │  honest        │
                                   │  sentence      │
                                   │  about what    │
                                   │  you're        │
                                   │  feeling       │
                                   │  right now."   │
                                   │                │
                                   │ [____________] │
                                   │                │
                                   └───────────────┘

 ═══════════════════════════════════════════════════════════════
    AT ANY POINT: if the user scrolls to an educational Short,
    counter RESETS TO ZERO. The system is not punishing time —
    it's filtering quality.
 ═══════════════════════════════════════════════════════════════
```

**When things DON'T happen (equally important):**
| Scenario | System behavior | Why |
|----------|----------------|-----|
| User watches 50 educational Shorts in a row | Nothing. No intervention. Counter stays at 0. | Never punish learning. |
| User is on youtube.com/watch (regular video) | Extension is dormant. No classification. | Only activates on short-form feeds. |
| User is on a whitelisted domain | Extension skips classification entirely. | Respect user preferences. |
| User corrects a classification ("This IS educational") | Counter resets to 0, label is corrected in log. | Trust the user. Build labeled dataset. |
| Extension is paused | No classification, no overlays, no logging. | Hard off switch must exist. |

---

### WHERE — Where does each computation happen, and where does data live?

**The WHERE question is the privacy architecture.** It's not a policy ("we promise not to look") — it's structural ("we literally cannot look because the data never exists on our servers").

```
┌───────────────────────────────────────────────────────────────┐
│                    DATA FLOW MAP                               │
│                                                               │
│  ┌─────────────────────────────────────────────┐              │
│  │           USER'S BROWSER (Chrome)           │              │
│  │                                              │              │
│  │   YouTube DOM                                │              │
│  │   ┌──────────────────────┐                   │              │
│  │   │ Title: "Physics..."  │──┐                │              │
│  │   │ Channel: "Veritasium"│  │ DOM read       │              │
│  │   │ Desc: "In this..."  │  │ (no copy,       │              │
│  │   └──────────────────────┘  │  just reads)    │              │
│  │                             ▼                │              │
│  │            ┌──────────────────┐              │              │
│  │            │ LOCAL CLASSIFIER  │              │              │
│  │            │                  │              │              │
│  │            │ Input: text      │              │              │
│  │            │ Output: label    │              │              │
│  │            │                  │              │              │
│  │            │ ⚡ Runs in       │              │              │
│  │            │ milliseconds     │              │              │
│  │            └────────┬─────────┘              │              │
│  │                     │                        │              │
│  │                     ▼                        │              │
│  │         label: "educational"                 │              │
│  │         confidence: 0.89                     │              │
│  │         timestamp: 1719074400000             │              │
│  │                     │                        │              │
│  │              ┌──────┴──────┐                 │              │
│  │              │             │                 │              │
│  │              ▼             ▼                 │              │
│  │    ┌──────────────┐  ┌──────────┐           │              │
│  │    │ ESCALATION   │  │ BATCH    │           │              │
│  │    │ (in-memory)  │  │ QUEUE    │           │              │
│  │    │ counter: 0   │  │ (labels  │           │              │
│  │    │ level: silent│  │  only)   │           │              │
│  │    └──────────────┘  └────┬─────┘           │              │
│  │                           │                  │              │
│  └───────────────────────────┼──────────────────┘              │
│                              │                                 │
│    ─ ─ ─ ─ ─ ─ ─ NETWORK ─ ─┼─ ─ ─ ─ ─ ─ ─ ─ ─              │
│                              │                                 │
│              ONLY THIS CROSSES THE WIRE:                       │
│              { timestamp, label, confidence,                   │
│                platform, escalation_level }                    │
│              NO title. NO text. NO URL.                        │
│                              │                                 │
│  ┌───────────────────────────┼──────────────────┐              │
│  │           YOUR BACKEND    │                  │              │
│  │                           ▼                  │              │
│  │    ┌──────────────────────────────┐          │              │
│  │    │ MongoDB: doomscroll_sessions │          │              │
│  │    │                              │          │              │
│  │    │ { "9:42pm", "slop", 0.91,    │          │              │
│  │    │   "youtube_shorts", 2 }      │          │              │
│  │    │                              │          │              │
│  │    │ The backend literally CANNOT  │          │              │
│  │    │ reconstruct what was watched. │          │              │
│  │    └──────────────┬───────────────┘          │              │
│  │                   │ weekly                   │              │
│  │                   ▼                          │              │
│  │    ┌────────────────────────────┐            │              │
│  │    │ LangGraph Insight Agent    │            │              │
│  │    │ "You doomscroll most on    │            │              │
│  │    │  Sunday 9-11pm"            │            │              │
│  │    └────────────────────────────┘            │              │
│  └──────────────────────────────────────────────┘              │
└───────────────────────────────────────────────────────────────┘
```

**The privacy argument in one sentence:** *"The server knows you watched something low-value at 9:42pm on YouTube Shorts. It cannot know whether it was a gym fail, a prank, or celebrity gossip. By design, not by policy."*

---

### WHO builds it, WHO maintains it — Stakeholder map

| Stakeholder | Relationship | Key concern |
|-------------|-------------|-------------|
| **You (developer)** | Builder, maintainer | Prove the classification problem is solvable client-side |
| **End user** | Consumer | "Will this actually help, or is it another nag screen I'll disable?" |
| **YouTube (platform)** | Unwilling participant | DOM structure may change; extension must be resilient |
| **Interviewer / evaluator** | Audience for the project | "What's the hard technical problem here?" → classification + escalation |
| **Future contributors** | May add Instagram, TikTok adapters | Strategy Pattern ensures they don't need to understand the classifier |

---

### HOW — How does each atomic capability work (from first principles)?

#### HOW does the classifier work?

**First-principles reasoning:** YouTube Short titles are extremely information-dense. Educational creators signal value ("explained", "how to", "crash course"). Slop creators signal dopamine ("wait for it", "😂💀🔥", "#fail"). This isn't subtle — it's two completely different languages.

```
"Quantum Computing Explained in 60 Seconds | MIT"
       │              │          │           │
       │              │          │           └─ Institutional signal
       │              │          └─ Specific, bounded scope
       │              └─ Explicit knowledge-transfer verb
       └─ Technical domain term

 vs.

"She didn't see THAT coming 💀😂🔥 #fail #fyp"
       │              │          │        │
       │              │          │        └─ Engagement-farming tags
       │              │          └─ Emoji density = dopamine signaling
       │              └─ Vague clickbait ("THAT")
       └─ Generic subject, no domain specificity
```

The classifier doesn't need to "understand" the video. It needs to recognize **which language the title is written in** — the language of education or the language of engagement-farming. These are distinct enough that even simple keyword scoring works on YouTube Shorts.

**The classification spectrum:**

```
  EDUCATIONAL ◄──────────────────────────────────────► SLOP
       │                                                 │
  Strong signals:                                  Strong signals:
  • "tutorial"        • "explained"                • "wait for it"
  • "crash course"    • "deep dive"                • "💀😂🔥" (emoji flood)
  • "how to"          • "MIT"/"Stanford"            • "#fyp" "#viral"
  • "fundamentals"    • "algorithm"                 • "part 47" "day 365"
  • "coding"          • "research"                  • "gone wrong"
                                                    • "only 1% can..."
                                                    • "she didn't expect"
```

#### HOW does the escalation work?

**First-principles reasoning:** Humans habituate to repeated identical stimuli. The 10th "are you sure?" dialog has zero psychological impact. But humans do NOT habituate to *escalating* stimuli — a dimmer room makes you notice, a dark room makes you stop, a locked room makes you reconsider your choices.

```
                    PSYCHOLOGICAL IMPACT
                    
   High │                               ╱──── Escalating friction
        │                           ╱───╱      (this project)
        │                       ╱───
        │                   ╱───
        │               ╱───
        │           ╱───
        │       ╱───
        │   ╱───
   Low  │──╱────────────────────────────────── Uniform friction
        │                                      (every other app)
        └────────────────────────────────────
         1st    3rd    5th    7th    9th
              consecutive interventions
```

The typing prompt at Level 3 is the product design core. It's not "are you sure?" (binary → always "yes"). It's **"what are you feeling?"** — which forces metacognition. The user has to actually introspect before they can continue. This is what breaks the autopilot loop.

#### HOW does privacy-by-architecture work?

**First-principles reasoning:** Privacy policies are promises. Architectures are constraints. A promise can be broken. A constraint cannot.

```
POLICY-BASED PRIVACY:          ARCHITECTURE-BASED PRIVACY:
"We won't look at your data"   "Your data doesn't exist on our servers"

  ┌───────────┐                  ┌───────────┐
  │ Raw data  │ ──── sent ────→  │ Raw data  │ ✗ never sent
  │ on device │    to server     │ on device │
  └───────────┘                  └─────┬─────┘
                                       │ classified locally
                                       ▼
                                 ┌───────────┐
                                 │ Label only│ ──── sent ────→
                                 │ "slop"    │    to server
                                 └───────────┘
                                 
  Broken by:                     Broken by:
  • Policy change                • Rewriting the extension
  • Data breach                    to send raw text
  • Employee access              • Which users can inspect
  • Legal subpoena                 and refuse to install
```

The label `"dopamine_slop"` at timestamp `1719074400000` tells you exactly enough to compute patterns ("Sunday nights are bad") and exactly nothing about what was watched. This is the **minimum viable data** principle — collect the smallest amount of information needed to make the intervention work.

---

### The 5W1H at a glance

| Question | Answer |
|----------|--------|
| **WHAT** | A Chrome extension that classifies short-form video content as educational vs. dopamine slop, in real-time, on-device |
| **WHY** | Every existing blocker operates at the wrong layer (app, not content). This one intervenes based on what you're watching, not how long. |
| **WHO** | Adults who doomscroll on YouTube Shorts and want to stop but can't through willpower alone |
| **WHEN** | After 3+ consecutive low-value items (soft nudge), after 6+ (hard interrupt). Never on educational content. |
| **WHERE** | Classification: 100% in-browser. Sync: labels-only to your backend. Insight: LangGraph agent on server. Raw content: never leaves the device. |
| **HOW** | DOM scraping → local embedding similarity classifier → escalation state machine → progressive overlay friction → batched label sync → weekly pattern narrative |

---

## Architecture

```mermaid
graph TD
    subgraph "Chrome Extension (all classification happens here)"
        CS["Content Script<br>DOM Observer → reads titles,<br>captions, channel metadata"]
        CL["Local Classifier<br>transformers.js (ONNX Runtime Web)<br>Seed-set embedding similarity"]
        SM["Session State Machine<br>consecutive low-value count<br>→ escalation level"]
        OV["Intervention Overlay<br>Dim → Blur → Type-to-unlock"]
        FC["User Feedback<br>One-tap correction → relabel"]
    end

    subgraph "Background Sync (batched, not real-time)"
        BG["Service Worker<br>Batches labels + timestamps<br>NEVER raw content"]
    end

    subgraph "Backend (existing FastAPI + MongoDB)"
        API["POST /api/doomscroll/sessions<br>Labels + timestamps only"]
        DB["MongoDB: doomscroll_sessions"]
        LG["LangGraph Weekly Insight Agent<br>'You doomscroll most Sunday 9-11pm,<br>usually after closing your prep app'"]
    end

    subgraph "Frontend Dashboard"
        DASH["/sessions/focus<br>Stats + Config + Weekly Narrative"]
    end

    CS --> CL
    CL --> SM
    SM --> OV
    OV --> FC
    FC -->|"correction"| CL
    
    SM -->|"batched sync"| BG
    BG --> API
    API --> DB
    DB --> LG
    LG --> DASH
    DB --> DASH
```

## Key Design Decisions (Locked In)

| Decision | Choice | Why |
|----------|--------|-----|
| Classification location | **100% client-side** | Zero latency, nothing leaves device, strongest privacy story |
| MVP classifier | **Seed-set embedding similarity** | Ships in days, no training needed, swap to distilled model later |
| Target platform | **YouTube Shorts on web first** | DOM is scrapable, single platform proves the hard part |
| Escalation model | **3-tier progressive** | Silent → dim → blur+type. Never identical repeat friction |
| Data sent to server | **Labels + timestamps only** | Never raw content. Say this proactively in interviews |
| User corrections | **One-tap relabel** | Builds labeled dataset for future fine-tuning |

## Open Questions

> [!IMPORTANT]
> **Embedding model choice for transformers.js**: For the MVP seed-set approach, I'll use `Xenova/all-MiniLM-L6-v2` (~23MB ONNX) — it's the standard lightweight sentence embeddings model that runs well in browser via transformers.js. It gives 384-dim embeddings, fast cosine similarity. Good starting choice, or do you have a preference?

---

## Low-Level Design: SOLID Principles + DRY

Every module in this codebase maps to a clear SOLID principle. This isn't cosmetic — it's what makes the system survivable when YouTube changes their DOM, when you swap the classifier from seed-set to ML, or when you add Facebook Shorts six months from now.

### Module Responsibility Map

```mermaid
classDiagram
    class PlatformStrategy {
        <<interface>>
        +name: string
        +hostPatterns: string[]
        +isActive() bool
        +getContainerSelector() string
        +extractContent(activeElement) ContentMetadata
        +observeNewContent(callback) void
        +cleanup() void
    }

    class ContentMetadata {
        +title: string
        +channel: string
        +description: string
        +hashtags: string[]
        +videoId: string
        +platform: string
    }

    class Classifier {
        <<interface>>
        +classify(metadata: ContentMetadata) ClassificationResult
    }

    class ClassificationResult {
        +category: string
        +confidence: number
    }

    class EscalationStateMachine {
        -consecutiveSlopCount: int
        -currentLevel: string
        +handleClassification(result, metadata) void
        +reset() void
        +onCorrection() void
    }

    class OverlayRenderer {
        <<interface>>
        +show(level, stats) void
        +dismiss() void
        +removeAll() void
    }

    class SyncService {
        -entries: SessionEntry[]
        +logEntry(entry) void
        +flush() Promise
    }

    class YouTubeShortsStrategy { }
    class InstagramReelsStrategy { }
    class FacebookShortsStrategy { }
    class SeedSetClassifier { }
    class MLClassifier { }
    class SoftNudgeOverlay { }
    class HardInterruptOverlay { }

    class PlatformRegistry {
        -strategies: Map~string, PlatformStrategy~
        +register(strategy: PlatformStrategy) void
        +getActiveStrategy() PlatformStrategy | null
    }

    class ContentEngine {
        -registry: PlatformRegistry
        -classifier: Classifier
        -escalation: EscalationStateMachine
        -sync: SyncService
        +start() void
        +onNewContent(metadata: ContentMetadata) void
    }

    PlatformStrategy <|.. YouTubeShortsStrategy
    PlatformStrategy <|.. InstagramReelsStrategy
    PlatformStrategy <|.. FacebookShortsStrategy
    Classifier <|.. SeedSetClassifier
    Classifier <|.. MLClassifier
    OverlayRenderer <|.. SoftNudgeOverlay
    OverlayRenderer <|.. HardInterruptOverlay
    PlatformRegistry o-- PlatformStrategy
    ContentEngine --> PlatformRegistry
    ContentEngine --> Classifier
    ContentEngine --> EscalationStateMachine
    ContentEngine --> SyncService
    EscalationStateMachine --> OverlayRenderer
    PlatformStrategy ..> ContentMetadata
    Classifier ..> ClassificationResult
```

---

### S — Single Responsibility Principle

Every class does exactly one thing. When YouTube changes their DOM, you touch `YouTubeShortsStrategy` and nothing else. When you upgrade the classifier, you touch `MLClassifier` and nothing else.

| Class | Single Responsibility |
|-------|----------------------|
| `YouTubeShortsStrategy` | Knows how to read YouTube Shorts DOM. That's it. |
| `SeedSetClassifier` | Scores text against seed embeddings. Doesn't know what platform it came from. |
| `EscalationStateMachine` | Tracks consecutive slop count and decides the current escalation level. Doesn't render anything. |
| `OverlayRenderer` | Injects/removes overlay DOM elements. Doesn't decide when to show them. |
| `SyncService` | Batches entries and pushes to backend. Doesn't know what the entries mean. |
| `ContentEngine` | Orchestrates the pipeline. Doesn't know DOM selectors, classification math, or overlay HTML. |
| Backend `DoomscrollService` | Business logic (aggregation, config). Doesn't handle HTTP. |
| Backend `doomscroll_router` | HTTP request/response handling. Delegates all logic to the service. |

---

### O — Open/Closed Principle

The system is **open for extension** (new platforms, new classifiers, new overlay styles) but **closed for modification** (core engine never changes).

| Extension point | How to extend | What stays untouched |
|-----------------|---------------|---------------------|
| New platform (Facebook Shorts) | Implement `PlatformStrategy`, call `registry.register()` | ContentEngine, Classifier, Escalation, Sync |
| New classifier (fine-tuned ML model) | Implement `Classifier` interface | ContentEngine, PlatformStrategies, Escalation |
| New escalation tier (e.g., "tab redirect") | Add a new level handler in `OverlayRenderer` | Classifier, PlatformStrategies, SyncService |
| New backend endpoint (e.g., real-time alerts) | Add new route in router | Existing routes, service logic |

---

### L — Liskov Substitution Principle

Any concrete implementation can replace its interface without breaking the system. The `ContentEngine` never downcasts or type-checks — it calls interface methods and trusts the contract.

```javascript
// ContentEngine doesn't care WHICH strategy or classifier it gets.
// All three of these are interchangeable at runtime:

const engine1 = new ContentEngine(registry, new SeedSetClassifier(), escalation);
const engine2 = new ContentEngine(registry, new MLClassifier(),      escalation);
const engine3 = new ContentEngine(registry, new HybridClassifier(),  escalation);

// All three work identically because they all implement:
//   classify(metadata: ContentMetadata) → ClassificationResult
```

**Concrete guarantees:**
- Every `PlatformStrategy` returns a valid `ContentMetadata` — never `null`, never a partial shape
- Every `Classifier` returns `{ category, confidence }` — never throws on valid input
- Every `OverlayRenderer` can `show()` and `dismiss()` — no hidden prerequisites

---

### I — Interface Segregation Principle

No class is forced to implement methods it doesn't need. Interfaces are minimal and focused.

```javascript
// ✅ Segregated: Classifier only needs ONE method
class Classifier {
  classify(metadata) → ClassificationResult
}

// ✅ Segregated: OverlayRenderer only needs render/dismiss
class OverlayRenderer {
  show(level, stats) → void
  dismiss() → void
  removeAll() → void
}

// ✅ Segregated: SyncService only needs log/flush
class SyncService {
  logEntry(entry) → void
  flush() → Promise
}

// ❌ WRONG: One fat interface that forces everything together
class MonolithicHandler {
  classify()       // Why does the renderer need this?
  renderOverlay()  // Why does the classifier need this?
  syncToBackend()  // Why does the overlay need this?
}
```

**In the backend, same principle:**
- `DoomscrollService` doesn't know about HTTP status codes
- `doomscroll_router` doesn't know about MongoDB queries
- Pydantic models don't contain business logic

---

### D — Dependency Inversion Principle

High-level modules (ContentEngine) depend on **abstractions** (interfaces), not on low-level modules (YouTubeShortsStrategy, SeedSetClassifier). Dependencies are injected, never instantiated internally.

```javascript
// ✅ CORRECT: ContentEngine receives its dependencies
class ContentEngine {
  constructor(registry, classifier, escalation, sync) {
    this.registry = registry;       // ← injected interface
    this.classifier = classifier;   // ← injected interface
    this.escalation = escalation;   // ← injected interface
    this.sync = sync;               // ← injected interface
  }
}

// Composition root — the ONLY place concrete classes are instantiated
const registry = new PlatformRegistry();
registry.register(new YouTubeShortsStrategy());

const engine = new ContentEngine(
  registry,
  new SeedSetClassifier(seedEmbeddings),
  new EscalationStateMachine(new OverlayRenderer()),
  new SyncService(BACKEND_URL)
);
engine.start();
```

```python
# Backend — same principle
# Router depends on service abstraction, not MongoDB directly
@router.post("/api/doomscroll/sessions")
async def log_session(data: SessionBatch, db = Depends(get_db)):
    service = DoomscrollService(db)  # ← injected dependency
    return await service.log_session(data)
```

---

### DRY — Don't Repeat Yourself

Every piece of knowledge has a **single authoritative source**. When something changes, you change it in one place.

| Knowledge | Single Source | What it prevents |
|-----------|-------------|-----------------|
| Content shape (title, channel, description, ...) | `ContentMetadata` value object | No ad-hoc `{title: ..., channel: ...}` objects scattered across files |
| Classification categories (`educational`, `dopamine_slop`, `mixed`) | `CATEGORIES` enum/const | No magic strings — classifier, escalation, sync, and dashboard all import from one place |
| Escalation thresholds (3 for nudge, 6 for interrupt) | `ESCALATION_CONFIG` object | Change thresholds in one place, entire system updates |
| Cosine similarity math | `utils/similarity.js` | Classifier and future ML module share the same function |
| Overlay base styles (glassmorphism, blur, colors) | CSS custom properties in `overlays.css` | All tiers inherit base styles, tier-specific styles only add differences |
| Backend API URL | `config.js` constant | Extension popup, content script, and background worker all read from one place |
| Pydantic models for session entries | `doomscroll_models.py` | Router, service, and tests all use the same shapes |
| Auth middleware | Existing `get_current_user` dependency | Not duplicated for doomscroll endpoints — reuses existing auth |
| MongoDB connection | Existing `app.state.db` from `main.py` | Not a new connection — piggybacks on the existing lifespan setup |

```javascript
// ❌ DRY VIOLATION — threshold repeated in 3 places:
if (count >= 6) showHardInterrupt();        // escalation.js
if (entry.escalationLevel >= 6) flag();     // sync.js
if (data.threshold >= 6) highlight();       // popup.js

// ✅ DRY — single source:
import { ESCALATION_CONFIG } from './config.js';
if (count >= ESCALATION_CONFIG.HARD_INTERRUPT_THRESHOLD) ...
```

---

### Singleton Pattern

Several core objects **must** have exactly one instance per content-script lifecycle. A second `PlatformRegistry` would register duplicate observers. A second `EscalationStateMachine` would track a parallel counter. A second `SyncService` would double-post to the backend.

```mermaid
classDiagram
    class PlatformRegistry {
        -static instance: PlatformRegistry
        -strategies: Map
        +static getInstance() PlatformRegistry
        +register(strategy) void
        +getActiveStrategy() PlatformStrategy
    }

    class EscalationStateMachine {
        -static instance: EscalationStateMachine
        -consecutiveSlopCount: int
        -currentLevel: string
        +static getInstance(overlayFactory) EscalationStateMachine
        +handleClassification(result) void
        +reset() void
    }

    class SyncService {
        -static instance: SyncService
        -entries: SessionEntry[]
        -flushTimer: number
        +static getInstance(config) SyncService
        +logEntry(entry) void
        +flush() Promise
    }

    class ContentEngine {
        -static instance: ContentEngine
        +static getInstance(registry, classifierFactory, escalation, sync) ContentEngine
        +start() void
    }

    note for PlatformRegistry "Exactly ONE registry per tab.\nPrevents duplicate MutationObservers."
    note for SyncService "Exactly ONE sync pipeline.\nPrevents double-posting to backend."
```

**Implementation:**

```javascript
// ✅ Singleton with lazy initialization
class PlatformRegistry {
  static #instance = null;

  constructor() {
    if (PlatformRegistry.#instance) {
      throw new Error('Use PlatformRegistry.getInstance()');
    }
    this.strategies = new Map();
  }

  static getInstance() {
    if (!PlatformRegistry.#instance) {
      PlatformRegistry.#instance = new PlatformRegistry();
    }
    return PlatformRegistry.#instance;
  }

  register(strategy) {
    this.strategies.set(strategy.name, strategy);
  }

  getActiveStrategy() {
    for (const strategy of this.strategies.values()) {
      if (strategy.isActive()) return strategy;
    }
    return null;
  }
}

// Usage — always the same instance
const registry = PlatformRegistry.getInstance();
registry.register(new YouTubeShortsStrategy());

// Anywhere else in the codebase:
const sameRegistry = PlatformRegistry.getInstance(); // ← same object
```

**Where each Singleton is used:**

| Singleton | Why exactly one? | What breaks with two? |
|-----------|-----------------|----------------------|
| `PlatformRegistry` | One registry = one set of observers per tab | Duplicate MutationObservers fire callbacks twice → double classifications |
| `EscalationStateMachine` | One counter = one coherent escalation path | Two counters diverge → user sees random escalation levels |
| `SyncService` | One batch queue = one sync timer | Two queues each flush independently → backend receives duplicate entries |
| `ContentEngine` | One orchestrator per tab | Two engines both call `strategy.observeNewContent()` → everything fires twice |

**Backend singletons** (handled naturally by FastAPI):

```python
# FastAPI's Depends() already ensures singleton-like behavior per request
# The MongoDB client is a true singleton via app.state
@router.post("/api/doomscroll/sessions")
async def log_session(data: SessionBatch, db = Depends(get_db)):
    # get_db always returns app.state.db — one connection, not a new one
    service = DoomscrollService(db)
    return await service.log_session(data)
```

---

### Factory Method Pattern

The system needs to create the **right implementation** based on runtime conditions — which classifier to use, which overlay to render. The Factory Method pattern centralizes this decision so the calling code never needs `if/else` chains to pick a concrete class.

```mermaid
classDiagram
    class ClassifierFactory {
        +static create(config: ClassifierConfig) Classifier
    }

    class ClassifierConfig {
        +type: "seed_set" | "ml_model" | "hybrid"
        +seedEmbeddings: object
        +modelPath: string
    }

    class Classifier {
        <<interface>>
        +classify(metadata) ClassificationResult
    }

    class SeedSetClassifier {
        -seedEmbeddings: object
        +classify(metadata) ClassificationResult
    }

    class MLClassifier {
        -model: TransformersModel
        +classify(metadata) ClassificationResult
    }

    class HybridClassifier {
        -seedClassifier: SeedSetClassifier
        -mlClassifier: MLClassifier
        +classify(metadata) ClassificationResult
    }

    ClassifierFactory ..> Classifier : creates
    Classifier <|.. SeedSetClassifier
    Classifier <|.. MLClassifier
    Classifier <|.. HybridClassifier

    class OverlayFactory {
        +static create(level, stats) OverlayRenderer
    }

    class OverlayRenderer {
        <<interface>>
        +show() void
        +dismiss() void
    }

    class SoftNudgeOverlay {
        +show() void
        +dismiss() void
    }

    class HardInterruptOverlay {
        +show() void
        +dismiss() void
    }

    OverlayFactory ..> OverlayRenderer : creates
    OverlayRenderer <|.. SoftNudgeOverlay
    OverlayRenderer <|.. HardInterruptOverlay
```

**ClassifierFactory — picks the right classifier at startup:**

```javascript
class ClassifierFactory {
  /**
   * Factory Method: creates the correct classifier based on config.
   * The ContentEngine calls this once at startup and never knows
   * which concrete classifier it received.
   */
  static create(config) {
    switch (config.type) {
      case 'seed_set':
        return new SeedSetClassifier(config.seedEmbeddings);

      case 'ml_model':
        // Phase 2: transformers.js distilled model
        return new MLClassifier(config.modelPath);

      case 'hybrid':
        // Use seed-set as fast pre-filter, ML for borderline cases
        return new HybridClassifier(
          new SeedSetClassifier(config.seedEmbeddings),
          new MLClassifier(config.modelPath)
        );

      default:
        // Fallback: always return seed-set (safe default)
        console.warn(`Unknown classifier type: ${config.type}, falling back to seed_set`);
        return new SeedSetClassifier(config.seedEmbeddings);
    }
  }
}

// Usage in composition root:
const classifier = ClassifierFactory.create({
  type: 'seed_set',  // ← change this one string to swap classifiers
  seedEmbeddings: await loadSeedEmbeddings(),
});
```

**OverlayFactory — creates the right overlay for each escalation level:**

```javascript
class OverlayFactory {
  /**
   * Factory Method: creates the correct overlay for the current
   * escalation level. The EscalationStateMachine calls this
   * and never knows which concrete overlay it gets.
   */
  static create(level, stats) {
    switch (level) {
      case 'soft_nudge':
        return new SoftNudgeOverlay(stats);

      case 'hard_interrupt':
        return new HardInterruptOverlay(stats);

      default:
        return null;  // 'silent' level = no overlay
    }
  }
}

// Usage inside EscalationStateMachine:
handleClassification(result, metadata) {
  // ... update counter logic ...

  const level = this.getCurrentLevel();
  const overlay = OverlayFactory.create(level, this.getStats());

  if (overlay) {
    overlay.show();
    overlay.onCorrection(() => this.handleCorrection());
    overlay.onDismiss(() => this.trackDismiss());
  }
}
```

**Why Factory Method over direct instantiation:**

| Without Factory | With Factory |
|----------------|-------------|
| `if (config.type === 'ml') new MLClassifier()` scattered in 3 files | One `ClassifierFactory.create(config)` call in composition root |
| Adding `HybridClassifier` means finding and updating every `if/else` | Adding `HybridClassifier` means one new `case` in the factory |
| ContentEngine knows about every classifier implementation | ContentEngine only knows the `Classifier` interface |
| Test setup requires constructing the right concrete class | Test setup calls `ClassifierFactory.create({ type: 'seed_set', ... })` |

---

### Pattern Summary

All design patterns used across the codebase:

| Pattern | Where | Purpose |
|---------|-------|---------|
| **Strategy** | `PlatformStrategy` → YouTube, Instagram, Facebook | Swap DOM scraping logic per platform without touching the engine |
| **Singleton** | `PlatformRegistry`, `EscalationStateMachine`, `SyncService`, `ContentEngine` | Exactly one instance per tab — prevents duplicate observers, conflicting state, double API calls |
| **Factory Method** | `ClassifierFactory`, `OverlayFactory` | Centralized creation logic — swap classifier or overlay tier via config, not code changes |
| **Observer** | `MutationObserver` inside each `PlatformStrategy` | React to DOM changes (new Short scrolled into view) without polling |
| **State Machine** | `EscalationStateMachine` | Clean transitions: silent → soft_nudge → hard_interrupt, with defined reset/correction paths |

---

### Platform Strategy Pattern (detailed)

The content scraping layer uses the **Strategy Pattern** so that adding a new platform (Instagram Reels, Facebook Shorts, TikTok web, etc.) means implementing a single interface — zero changes to the classifier, escalation engine, or sync logic.

**Interface contract** — every platform strategy must implement:

| Method | Purpose |
|--------|---------|
| `isActive()` | Returns `true` if the current page is this platform's short-form feed (e.g., URL starts with `/shorts`) |
| `getContainerSelector()` | Returns the CSS selector for the scrollable feed container (for overlay injection) |
| `extractContent(el)` | Reads the currently active item's DOM and returns a `ContentMetadata` object |
| `observeNewContent(cb)` | Sets up MutationObserver / IntersectionObserver / URL watcher — calls `cb` whenever a new item scrolls into view |
| `cleanup()` | Tears down observers when navigating away from the feed |

**Adding a new platform** (e.g., Facebook Shorts):

```javascript
// 1. Create the strategy (one file)
class FacebookShortsStrategy extends PlatformStrategy {
  name = 'facebook_shorts';
  hostPatterns = ['*://www.facebook.com/*'];

  isActive() {
    return location.pathname.includes('/reel') || location.pathname.includes('/shorts');
  }

  getContainerSelector() {
    return 'div[role="main"]';
  }

  extractContent() {
    return {
      title: document.querySelector('span[dir="auto"]')?.textContent || '',
      channel: document.querySelector('strong > span')?.textContent || '',
      description: '',
      hashtags: [],
      videoId: location.pathname.split('/').pop() || '',
      platform: this.name,
    };
  }

  observeNewContent(callback) {
    // FB Reels use virtual scroll — observe URL hash changes
  }
}

// 2. Register it (one line)
platformRegistry.register(new FacebookShortsStrategy());

// 3. Add host to manifest.json content_scripts matches
// That's it. Classifier, escalation, sync — all unchanged.
```

---

## Proposed Changes

### Phase 1: Extension Skeleton + DOM Scraping (YouTube Shorts)

---

#### [NEW] manifest.json

Manifest V3:
- `content_scripts`: Match `*://www.youtube.com/*` (Shorts detection in script)
- `permissions`: `storage`, `alarms` (for batch sync timer)
- `background`: service worker
- No `<all_urls>` in MVP — YouTube only

#### [NEW] content.js

Content script implementing the **ContentEngine** from the Strategy Pattern LLD above:

```javascript
// ContentEngine — platform-agnostic core
// Delegates all DOM interaction to the active PlatformStrategy
class ContentEngine {
  constructor(registry, classifier, escalation) {
    this.registry = registry;
    this.classifier = classifier;
    this.escalation = escalation;
    this.activeStrategy = null;
  }

  start() {
    // Detect which platform we're on
    this.activeStrategy = this.registry.getActiveStrategy();
    if (!this.activeStrategy) return; // Not on a supported feed

    // Subscribe to new content events via the strategy's observer
    this.activeStrategy.observeNewContent((el) => this.onNewContent(el));
  }

  onNewContent(el) {
    const metadata = this.activeStrategy.extractContent(el);
    const result = this.classifier.classify(metadata);
    this.escalation.handleClassification(result, metadata);
  }
}

// Register strategies — one line per platform
platformRegistry.register(new YouTubeShortsStrategy());
// platformRegistry.register(new InstagramReelsStrategy());  // uncomment when ready
// platformRegistry.register(new FacebookShortsStrategy());   // uncomment when ready

const engine = new ContentEngine(platformRegistry, classifier, escalation);
engine.start();
```

Key behaviors:
- **MutationObserver** (inside each strategy) on the platform's feed container — fires when a new item scrolls into view
- Each strategy extracts: video title, channel name, description text, hashtag list into a uniform `ContentMetadata` object
- Debounced: only classifies once per new item, not on scroll events
- ContentEngine is **platform-blind** — it never touches the DOM directly, only through the active strategy
- Adding a new platform = one new strategy class + one `register()` call

#### [NEW] classifier.js

**Phase 1 (MVP): Seed-set embedding similarity**

```javascript
// Pre-computed embeddings for ~30 curated examples per category
const SEED_EMBEDDINGS = {
  educational: [
    { text: "How quantum entanglement actually works — explained simply", embedding: [...] },
    { text: "Data structures crash course: trees, graphs, heaps", embedding: [...] },
    // ... 28 more
  ],
  dopamine_slop: [
    { text: "Wait for it... 😂🔥 #fail #funny", embedding: [...] },
    { text: "She didn't see THAT coming 💀", embedding: [...] },
    // ... 28 more
  ]
};

// At runtime: embed the current video's title+description,
// compute cosine similarity against both seed sets,
// classify based on which set has higher average top-5 similarity

function classify(content) {
  const embedding = await embed(content.title + ' ' + content.description);
  const eduScore = avgTopK(cosineSim(embedding, SEED_EMBEDDINGS.educational), 5);
  const slopScore = avgTopK(cosineSim(embedding, SEED_EMBEDDINGS.dopamine_slop), 5);
  
  if (eduScore > slopScore + MARGIN) return { category: 'educational', confidence: eduScore };
  if (slopScore > eduScore + MARGIN) return { category: 'dopamine_slop', confidence: slopScore };
  return { category: 'mixed', confidence: Math.max(eduScore, slopScore) };
}
```

The seed set of ~30 examples per category will be curated to cover:
- **Educational**: science explainers, coding tutorials, history deep-dives, math visualizations, language learning, documentary clips, tech reviews with substance
- **Dopamine slop**: fail compilations, rage bait, "wait for it" clips, prank videos, celebrity gossip, engagement-farming ("only 1% can solve this"), reaction content, mindless ASMR/satisfying compilations

**Phase 2 (post-MVP)**: Swap to a distilled text classifier fine-tuned on user-corrected labels.

#### [NEW] seed_embeddings.json

Pre-computed 384-dim embeddings for all seed examples. Generated once offline via a Python script, shipped as static JSON with the extension.

#### [NEW] generate_seeds.py

One-time script to generate seed embeddings from curated text examples using `sentence-transformers` (same model as the ONNX version used in-browser).

---

### Phase 2: Escalation State Machine + Overlay UI

---

#### [NEW] escalation.js

State machine tracking consecutive low-value content:

```
consecutiveSlop: 0-2  → SILENT (log only, no UI)
consecutiveSlop: 3-5  → SOFT_NUDGE (dim the feed, subtle amber border)
consecutiveSlop: 6+   → HARD_INTERRUPT (blur + type-to-unlock)

On educational content → reset counter to 0
On user correction "this IS educational" → reset counter, relabel
On dismiss-spam (3+ dismissals in <10s) → jump directly to HARD_INTERRUPT
```

Critical rule: **never interrupt educational content, even at 50 in a row.** Misclassifying that kills trust in one session.

#### [NEW] overlays.js + overlays.css

Three escalation tiers, each visually distinct:

| Level | Visual | Interaction | Bypass |
|-------|--------|-------------|--------|
| **Silent** | Nothing visible | — | — |
| **Soft Nudge** | Feed dims to 40% opacity, subtle amber glow border, small floating badge: "3 in a row — autopilot?" | Auto-clears after 4s or on next educational content | Click "I know" |
| **Hard Interrupt** | Full-screen blur (backdrop-filter: blur 20px) + dark overlay. Shows: session stats, time spent, consecutive count. **Text input: "Type one honest sentence about what you're feeling right now"** | Unblurs only after typing ≥20 chars | Cannot dismiss without typing |

The typing prompt is the key product insight — it forces metacognition. Not "are you sure?" (everyone clicks yes), but "what are you feeling?" which requires actual self-reflection.

One-tap correction button visible on all overlays: "This IS educational" → relabels, resets counter, logs correction for future training.

#### [NEW] popup.html + popup.js + popup.css

Toolbar popup:
- 🟢/🔴 Active/Paused toggle
- Today: `X shorts watched` | `Y% educational` | `Z interventions`
- "Pause 30 min" quick button
- "Open Dashboard →" link
- Dark glassmorphic design, gold accents matching your app theme

---

### WORKING (HIGH-LEVEL STEPS)

1. YouTube renders a new Short in the DOM
         │
2. MutationObserver fires (is-active attribute changed)
         │
3. YouTubeShortsStrategy.extractContent() reads title + channel + description
         │
4. SeedSetClassifier embeds the text locally (transformers.js, ~50ms)
         │
5. Cosine similarity against 30 educational + 30 slop seed embeddings
         │
6. Classification: { category: "dopamine_slop", confidence: 0.87 }
         │
7. EscalationStateMachine.consecutiveSlopCount++ (now 3)
         │
8. OverlayFactory.create("soft_nudge") → SoftNudgeOverlay
         │
9. SoftNudgeOverlay.show() → feed dims, badge slides in
         │
10. Entry added to SyncService batch queue (label + timestamp ONLY)
         │
11. ~5 min later: SyncService.flush() → POST /api/doomscroll/sessions
         │
12. MongoDB stores: { timestamp, "dopamine_slop", 0.87, "youtube_shorts" }
         │
13. Weekly: LangGraph agent reads labels → generates pattern narrative
         │
14. Dashboard displays stats + heatmap + AI insight


### Phase 3: Backend Logging

---

#### [NEW] doomscroll.py

```python
# Privacy-first: receives ONLY classification labels + timestamps
# NEVER raw content text

@router.post("/api/doomscroll/sessions")
async def log_session(data: SessionBatch):
    """Batched sync from extension — called every ~5 minutes"""
    # data.entries = [{ timestamp, platform, category, confidence, 
    #                   was_corrected, escalation_level, domain }]
    # NO title, NO text, NO URL path

@router.get("/api/doomscroll/sessions")
async def get_sessions(range: str = "7d"):
    """Dashboard data — aggregated stats"""

@router.get("/api/doomscroll/insights")  
async def get_weekly_insight():
    """LangGraph-generated weekly narrative"""

@router.put("/api/doomscroll/config")
async def update_config(config: DoomscrollConfig):
    """User preferences — synced to extension via background worker"""
```

#### [NEW] doomscroll_models.py

Pydantic models — note: no field for raw content text. By design.

#### [NEW] doomscroll_service.py

Session aggregation, analytics computation, config CRUD. All MongoDB (`doomscroll_sessions`, `doomscroll_config` collections).

#### [MODIFY] main.py

Register `doomscroll_router`.

---

### Phase 4: Frontend Dashboard

---

#### [NEW] page.tsx — `/sessions/focus`

Focus dashboard with:
1. **Hero stats**: shorts watched today, % educational, interventions triggered, focus streak
2. **7-day activity heatmap**: when doomscrolling happens most (CSS Grid, amber-to-red)
3. **Content breakdown**: animated SVG donut chart (educational / slop / mixed)
4. **Weekly AI insight card**: LangGraph-generated narrative with pattern analysis
5. **Config panel**: sensitivity, pause duration, correction history

Uses existing `useThemeColors()`, `Space Grotesk`, `framer-motion`, gold accent palette.

#### [NEW] Components in `/components/doomscroll/`

- `FocusStatsCard.tsx` — animated counter stat card
- `ActivityHeatmap.tsx` — CSS Grid 7×24 heatmap
- `ContentPieChart.tsx` — SVG donut with interactive legend
- `WeeklyInsight.tsx` — LangGraph narrative display card
- `DoomscrollConfig.tsx` — settings panel

#### [NEW] doomscrollApi.ts

API client for sessions, insights, and config endpoints.

---

### Phase 5: LangGraph Weekly Insight Agent

---

#### [NEW] weekly_insight/

LangGraph agent that:
1. Queries 7 days of session data from MongoDB
2. Computes temporal patterns (day-of-week, time-of-day, duration trends)
3. Generates a human-readable narrative insight via LLM:
   > "You doomscrolled most on Sunday 9-11pm (23 slop shorts), usually after closing your prep app. Tuesday was your best day — 89% educational. Your trigger pattern: late-night + post-study sessions."
4. Stores the generated insight, served via `/api/doomscroll/insights`

---

## MVP Build Order

| Step | What | Time Estimate |
|------|------|---------------|
| 1 | Extension skeleton + YouTube Shorts DOM scraping | Day 1-2 |
| 2 | Seed-set embedding classifier (~30 examples/category) + `generate_seeds.py` | Day 2-3 |
| 3 | Escalation state machine + overlay UI (3 tiers) | Day 3-5 |
| 4 | Backend session logging (FastAPI + MongoDB) | Day 5-6 |
| 5 | Frontend dashboard page | Day 6-8 |
| 6 | LangGraph weekly insight agent | Day 8-10 |
| 7 | Polish, testing, Instagram Reels adapter | Day 10-14 |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Classifier misfires on ambiguous content (cooking video — relaxing or mindless?) | One-tap user correction → feeds back into labeled set |
| Users dismiss-spam to bypass friction | Track dismiss velocity as meta-signal → escalate faster on rapid-dismiss |
| Privacy concerns reading screen content | Local-only classification + label-only logging. Say this proactively |
| transformers.js model too slow on first load | Cache model in IndexedDB after first load (~23MB one-time). Warm on extension install |
| YouTube DOM structure changes | Platform adapter pattern → single file to update per platform. MutationObserver on semantic selectors, not brittle CSS classes |

---

## Verification Plan

### Automated Tests
```bash
# Backend
cd backend && python -m pytest app/tests/test_doomscroll.py -v

# Seed embeddings generation
cd extension/scripts && python generate_seeds.py --verify
```

### Manual Verification
1. Load unpacked extension → navigate to YouTube Shorts → verify metadata extraction in console
2. Scroll through 6+ Shorts → verify escalation progression: silent → dim → blur+type
3. Tap "This IS educational" on a misclassified Short → verify counter resets
4. Check `/sessions/focus` dashboard → verify stats render with correct theme
5. `npm run build` on frontend to verify no build errors
