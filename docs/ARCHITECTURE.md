# PRISMA OS v3.0 — System Architecture

## 1. Overview
**PRISMA OS** is a **Zero-Build Pure ES Modules** Third-Party Extension for **SillyTavern**, purpose-built as the native companion operating system for **Prisma Luminary** presets (all versions). It migrates the monolithic v2.4.0 Tavern Helper script into an event-driven, modular native extension with zero `setInterval` polling loops, single-stylesheet native card rendering (zero per-message `<style>` duplication, zero `<iframe>` cards), non-destructive Proxy-Safe Thinker delivery, and Continuity v2 state lifecycle management.

## 2. Directory Layout
```text
/
├── manifest.json                 # SillyTavern Third-Party Extension manifest (Zero-Build)
├── index.js                      # ST Lifecycle entry point (eventSource hooks + lazy UI mount)
├── style.css                     # Entry CSS importing ./styles/*
├── styles/
│   ├── tokens.css                # 7 color themes × 4 UI style variants (CSS custom properties)
│   ├── shell.css                 # Dock, Dynamic Island, Modal/Bottom-Sheet Shell, Tabs, Preset Hub
│   └── cards.css                 # Shared styling for all Prisma Native UI Cards & CoT Drawer
├── modules/
│   ├── core/
│   │   ├── constants.js          # Themes, Styles, 14 Built-in Sets, 12 Thinkers Catalog, Tag Registry
│   │   ├── utils.js              # EventBus, Thai Gregorian/BE calendar math, bigramSim, HTML escape
│   │   └── st-bridge.js          # SillyTavern Context API adapter + Sandbox fallback adapter
│   ├── engines/
│   │   ├── preset-hub.js         # Live Preset Hierarchy Scanner (╭ / ୨୧ / ┄), Exclusive Guard, Set Planner
│   │   ├── cognition.js          # Smart Cognition v2 (Proxy-Safe Runtime, Tag Alias, Smart Recovery, Watchdog, <fresh_turn>)
│   │   ├── continuity.js         # Continuity v2 (Incremental Swipe-Aware Snapshots, Auto-Anchor, Outfit Decay, Slot Conflict Resolver, Era Guard)
│   │   ├── dual-engine.js        # Dual Update Engine (Mode A Tag Sync / Mode B Background API) + Depth Prompt Slimmer
│   │   └── director.js           # Scene Director & Anti-Stagnation Engine (One-Shot Quick-Steer Beats)
│   ├── renderers/
│   │   ├── parser.js             # Fault-tolerant parser for all Prisma UI tags + CoT blocks
│   │   └── native-renderer.js    # Zero-iframe DOM hydrator + interactive widget delegation
│   └── ui/
│       ├── shell.js              # Lazy UI Shell, Dock, Dynamic Island, Toast/Snack/Modal, Tab Router
│       └── tabs/                 # 9 dedicated tab views (hub, sets, routing, library, cognition, continuity, director, engine, settings)
└── docs/
    ├── ARCHITECTURE.md
    ├── GDD.md
    └── CHANGELOG.md
```

## 3. Core Architectural Upgrades (v2.4.0 → v3.0.0)

### 3.1 Event-Driven Zero-Lag Runtime
- Replaces `setInterval(2500)` and `setInterval(4000)` polling with native SillyTavern events: `CHAT_CHANGED`, `OAI_PRESET_CHANGED_AFTER`, `MESSAGE_RECEIVED`, `MESSAGE_EDITED`, `MESSAGE_SWIPED`, `MESSAGE_DELETED`, `CHARACTER_MESSAGE_RENDERED`, `GENERATION_STARTED`, and `CHAT_COMPLETION_PROMPT_READY`.
- **Lazy UI Mounting**: The full OS modal DOM is not constructed until the user taps the Dock or ST Toolbar button.

### 3.2 Non-Destructive Smart Cognition v2 (Proxy-Safe Thinker Runtime)
- **Preserves all 12 Prisma Luminary Thinkers** (`ALL-ROUND`, `LITERARY EMPATH`, `DIALECTIC`, `WORLD ARCHITECT` × `FULL / LITE / TURBO`) without modifying preset prompt contents.
- Detects active Thinker metadata (`ActiveThinkerID`, `ExpectedPhases`, `ActiveThinkerTier`) dynamically.
- **Proxy-Safe Delivery** (intercepted at `CHAT_COMPLETION_PROMPT_READY`):
  - Suppresses fragile `assistant_prefill` when Proxy-Safe mode is active (prevents ST from gluing orphan `<prisma_cot>` onto prose when proxies strip prefill).
  - Appends a final **`role: "user"`** Depth-0 Contract (after `chatHistory` and after any trailing assistant protocol entries) containing a **Mechanical Seal** distinguishing visible output blocks from private native reasoning.
  - Supports **Transparent Tag Alias** (`<prisma_plan>`) for proxies that strip `*cot*` / `*think*` tags, transparently rendering them in the same Prisma Mind Drawer.
  - Optional **Concise Fragment Mode** prevents models from drafting Thai prose inside CoT, preserving narrative freshness.
- **Smart Tag Recovery v2**: Never appends `</prisma_cot>` to the end of Thai prose when a dangling opening tag is detected. Inspects content heuristically to strip orphan opening tags or close accurately before prose/scene tags.
- **Measured `<fresh_turn>`**: JavaScript scanner evaluates the last 3 AI turns (~1ms, 0 API cost) for repeated opening subjects, Thai AI-isms, or closing-beat loops, injecting a 1-line targeted hint only when actual repetition is measured.

### 3.3 Continuity v2 (Reality Lifecycle Engine)
- **Incremental Swipe-Aware Snapshots**: Caches parsed state keyed by `message_id + swipe_id` so turns update in O(1) and swipes/edits never leave ghost state.
- **3-Layer Auto-Anchor Timeline**:
  1. Zero-cost scanner inspects Chat history (`#0..N`), Character Card (`first_mes`, `scenario`, `description`), and active Lorebook/World Info entries for earliest date/era (supports Gregorian & Buddhist Era พ.ศ.).
  2. One-shot AI Context Inference (via ST `generateRaw` or Mode B profile) estimates starting date & elapsed Story Day when chats migrated from summaries or other presets.
  3. Dual-era calendar normalization (ค.ศ. ↔ พ.ศ.) + **Era Guard** hint to prevent anachronisms.
- **3-Tier State Decay & Conflict Resolver**:
  - *Ephemeral* (`pose`, `hold`, placed `off`): clears on scene/location change or day boundary.
  - *Daily* (`wear`): expires cleanly at day boundary into `วันใหม่ — เปลี่ยนชุดตามบริบทได้อิสระ` (with muted yesterday reference), unless the user explicitly toggles **📌 Pin Outfit** on that character.
  - *Persistent* (`body`, `events`, `plans`): carries across days until resolved.
  - *Slot Exclusivity*: moving an item to `off` prunes it from `wear`/`hold` and vice versa (fixes simultaneous held + removed contradictions).

### 3.4 Native Tag Renderer & Depth Prompt Slimmer
- Hydrates all Prisma tags (`LOC`, `LOCS`, `MOVE`, `MIND_*`, `NEWS`, `GC`, `SOCIAL`, `REV`, `BANK`, `WEAR`, `EDIT`, `CUT`, `LIVE`, `WP`, `PT`, `BAG_UI`, `REL_WEB`, `REL_CARD`, `RECAP`) using one shared `cards.css` stylesheet synced to the active Prisma OS theme — zero per-message `<style>` bloat, zero `<iframe>` overhead.
- Interactive widgets (`BAG_UI` item actions, `LIVE` poll votes, collapsible `Prisma Mind` CoT drawer) use lightweight event delegation.
- **Depth Prompt Slimmer** strips old UI tags and CoT blocks beyond configurable turn depth from outgoing LLM prompts while keeping every card visible in chat history.
