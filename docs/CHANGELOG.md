# Changelog — PRISMA OS

## [3.2.0] — Real ⚡S Continuity Parser, Turn Audit Report, 1-Click Auto Preset Updater & Rock-Solid Floating Dock
### Fixed
- **Floating Dock Tap-to-Open & Edge-Tuck Position (`modules/ui/shell.js`, `styles/shell.css`)**:
  - Fixed the mobile tap race condition where `pointerup` opened `<dialog id="plm-root">` synchronously and the browser's synthetic `click` hit the backdrop and closed it 15ms later (added `requestAnimationFrame` defer + 420ms `_openedAtTs` backdrop guard + real DOM `_rootEl.open` check).
  - Fixed dock jumping back to top-right when edge-tucking on Android Chrome: tracked `lastDragX/lastDragY`, committed dragged coordinates even when `pointercancel` fires near screen edges, mirrored coordinates in `localStorage` (`prisma_os_v3_dock_pos`), removed `contain: layout style`, and reduced tuck overhang to `24%`.
- **Official PRISMA LUMINARY `⚡S` & `⚡L` Parser (`modules/engines/continuity.js`, `tab-continuity.js`)**:
  - Added full native parsing for the actual PRISMA LUMINARY `<!-- ⚡S ... -->` specification (`@ YYYY-MM-DD HH:MM | place | cast:`, `# Name | ใส่: | ถอด: | ท่า: | ที่: | ถือ: | กาย:`, `+`, `>`, `~`) plus `<!-- ⚡L ... -->` Story Ledger (`T: ... | D{n}`, `P:`, `C:`), while preserving legacy `t:/loc:/c:` compatibility.
  - Added automatic Continuity refresh when switching to the `Continuity` tab after new messages arrive, and displayed character exact position (`ตำแหน่ง / ที่`).
- **Evidence-Based AI Start-Date Inference & Narrative Time-Skip Tracking (`modules/engines/continuity.js`)**:
  - Layer 1 now reads `⚡L` Ledgers (with `D{n}` back-calculation) and `⚡S` blocks from turn `#0`, plus detects Thai & English narrative time-skips (`วันรุ่งขึ้น`, `ผ่านไปแล้ว N วัน`, `สามสัปดาห์ต่อมา`, `N เดือนต่อมา`) to advance Story Day accurately.
  - Layer 2 (`inferStartDateWithAI`) now sends a chronological digest of real chat messages (first 6 turns stripped of CoT + all extracted `⚡L`/`⚡S`/`[LOC]` anchors + all middle-chat time-skips + latest 3 turns + Card + Lorebook) so AI grounds `start_date` in real chat evidence.

### Added
- **Every-Turn Completeness Notifications & Per-Turn Audit Overview (`cognition.js`, `tab-cognition.js`, `shell.js`)**:
  - Expanded `auditMessage()` to a 4-pillar check (**CoT**, **`⚡S` Continuity**, **Scene/UI Tags**, **Thai Prose Lint**) emitting a clear Dynamic Island summary on every turn (`✓ ครบถ้วน` / `⚠ ขาดบางส่วน` / `✕ พบปัญหา`, configurable in Cognition).
  - Added persistent per-turn `meta.auditLog` (up to 60 turns) with KPI summary cards, filter chips (`ทั้งหมด` / `ครบถ้วน` / `ขาดบางส่วน` / `พบปัญหา`), and a 1-click **"สแกนทุกเทิร์นในแชท"** history scanner.
- **1-Click Automatic Preset Update & Switch (`st-bridge.js`, `preset-migrator.js`, `tab-hub.js`, `tab-settings.js`, `/presets/`)**:
  - Bundled certified `v18.8 Clean` & `v18.8 NativeOnly` presets inside `/presets/` and auto-detected outdated or uncleaned active presets (`< v18.8`, embedded legacy Tavern Helper script, `assistant_prefill`, `fn-core-jailbreak` role).
  - Added `installAndSwitchPreset()` via SillyTavern's native `PresetManager('openai')` (`savePreset` + `selectPreset` + `#settings_preset_openai` sync) so users can upgrade & activate `v18.8 Clean` directly in 1 click without manual download/import.

## [3.1.0] — Hybrid Dedicated Lane, Font Studio, Zero-OOM Termux Engine, 10px Micro-Dock & Update Log
### Added
- **3-Mode Engine (`Mode A` / `Mode H · Hybrid` / `Mode B`)**:
  - New **Hybrid Mode (`H`, default)**: Normal RP turns stay on Mode A (0 extra API calls), while OS-triggered actions (on-demand Gadgets, Continuity AI start-date scan, utility tools) route through a configurable **Dedicated OS Lane**.
  - Supports **SillyTavern Connection Profiles** natively via `ConnectionManagerRequestService.sendRequest()` (ST 1.12+, zero active-chat side effects) OR a **Custom OpenAI-Compatible API Backend** with quick URL presets, local-only API key storage (`localStorage`), live `GET /models` **Sync Model** dropdown, and 1-tap **Test Connection** with latency readout.
- **Font Studio (`ธีม & ระบบ` Tab)**:
  - 7 curated Thai + English font presets (`IBM Plex Sans Thai`, `Anuphan`, `Prompt`, `Sarabun`, `Kanit`, `Noto Serif Thai`, and zero-overhead `System Native`) plus optional custom font family input and live Thai/EN sample preview.
  - Dynamically loads ONLY the chosen Google Font stylesheet (and skips network font fetches entirely in Performance Lite / System Native mode).
- **Separated Update Log Modal (`modules/core/changelog-data.js`)**:
  - Clickable version badge (`v3.1.0`) in the header and dedicated `เวอร์ชัน & ประวัติอัปเดต` card in Settings display **PRISMA OS (Extension)** version & release date separately from **PRISMA LUMINARY Preset** detected version vs recommended `v18.8 Clean`.
- **10px Micro Floating Dock**:
  - Lowered dock size slider minimum from `32px` down to `10px`. Below `24px`, the dock switches to a clean minimal dot with an invisible `inset: -14px` touch target so it remains effortless to tap on mobile.

### Changed
- **Editorial Preset Hub Redesign (`tab-hub.js`)**:
  - Replaced boxed rows with sleek hairline list items, stripped raw `{{// ... }}` macro clutter & noisy UUID lines, added compact token badges, and collapsed Diagnostics into a slim 1-line expandable bar.

### Fixed
- **Termux / Mobile Chrome OOM & Lag Elimination**:
  - Eliminated heavy preset deep-cloning & immediate disk-write loops on toggle by mutating live `ctx.chatCompletionSettings` in-place, debouncing `savePreset(..., { skipUpdate: true })` (`1.2s`), suppressing self-triggered `OAI_PRESET_CHANGED_AFTER` re-scans, patching only toggled Preset Hub rows in-place, and freeing `.plm-body` DOM immediately inside `closeSheet()`.
  - Short-circuited `onMessageRendered` RAF scheduling whenever `nativeRenderer` is disabled.
- **Decorative Separator Classification (`preset-hub.js`)**:
  - Filtered 0-char decorative divider/symbol prompts (e.g. `⚤ ⚟ · · · · ☆`) out of `โครงสร้างหลัก (Core)` and skipped empty sections (`totalCount === 0`).

## [3.0.7] — SillyCore-Aligned Real SillyTavern Stability, Top-Layer `<dialog>` & Instant Zero-Lag Open
### Fixed
- **Modal Visibility & Stacking Guarantee (SillyCore Top-Layer Pattern)**:
  - Migrated `#plm-root` from a plain `<div>` to a native HTML5 `<dialog id="plm-root" class="plm-dialog">` opened via `showModal()` (`z-index: 2147483600 !important`), rendering in the browser's Top Layer immune to SillyTavern themes, drawers, and `#movingDivs` stacking contexts.
  - Raised `#plm-dock` (`2147483500`) and `#plm-island` (`2147483550`) above all SillyTavern chrome, and added error boundaries inside `openSheet()` and `selectTab()`.
- **SillyTavern Boot Lifecycle & Menu Launcher**:
  - Switched real SillyTavern auto-boot from race-prone `APP_READY` to the proven `window.jQuery(...)` boot pattern with `loading_order: 50` and `minimum_client_version: "1.12.0"` in `manifest.json`.
  - Changed default `dock.mode` to `'both'` and matched SillyTavern's native `#extensionsMenu` item structure (`list-group-item flex-container flexGap5 interactable`) with a 1-shot delayed mount retry so PRISMA OS is always launchable from SillyTavern's Extensions wand menu (`🧩 Extensions → PRISMA OS`) as well as the Floating Dock.
- **Eliminated Open Freeze & Idle Lag on Mobile SillyTavern**:
  - **Lazy-Collapsed Preset Hub (`tab-hub.js`)**: Sections now default to collapsed (`_expanded = new Set()`), rendering only ~10 section headers (`< 50` DOM nodes) instead of all 247 prompts (`~1,800` DOM nodes + 247 listeners) at once on open, with a single delegated click handler and debounced search that preserves Android keyboard focus.
  - **Zero-Overhead Real ST Boot**: Removed boot-time chat/lorebook crawls in real SillyTavern (`index.js`); heavy tabs (`Library`, `Continuity`, `Director`) hydrate lazily on demand when opened.
  - **Safe First-Install Card Engine Default**: Set `DEFAULT_CONFIG.routing.nativeRenderer = false` so real SillyTavern starts in 100% zero-collision Classic Regex mode until the user taps `✨ การ์ดแบบใหม่` in `Routing` (while AI Studio Sandbox preview keeps Native Cards active out of the box).

## [3.0.6] — Performance Lite Mode & Cleaner Chat Composer
### Added
- **1-Click Performance Lite Toggle (`ธีม & ระบบ` Tab)**: Sets `:root[data-plm-perf="lite"]` to disable all box-shadows, `backdrop-filter` blurs, filters, transitions, ambient glow, and card animations across Shell, Floating Dock, Island, and all 23 Native RP Cards for low-spec mobile devices.

### Removed
- Removed the injected Quick-Steer / Director shortcut strip (`#plm-steer-bar`) above SillyTavern's chat input box (`#form_sheld`) to keep the chat composer clean and clutter-free (all One-Shot Director beats remain accessible inside the `Director` tab).

## [3.0.5] — Floating Dock Tap Reliability & SillyTavern 60fps Performance Overhaul
### Fixed
- **Floating Dock Tap Reliability (Mobile & Desktop)**:
  - Fixed touch tap failure caused by removing `.tucked` mid-tap during `pointerdown`, premature `setPointerCapture`, and a low 7px drag threshold.
  - Now uses a 14px touch drag threshold, captures pointer only after drag begins, adds a native `click` fallback listener, raises `z-index` (`99990` / `99995`) above SillyTavern overlays, and makes `openSheet()` open & render instantaneously without waiting for `scanPreset()`.
  - Fixed missing `await` on `getActivePreset()` inside the Preset Migrator active-preset button.
- **SillyTavern Lag Elimination**:
  - **Stopped `saveMetadata()` Storms**: Debounced `saveChatMeta()` (`600ms`), skipped unchanged `setChatVar()` writes, deduplicated `syncContinuityPrompt()`, and batched `backfillLibrary()` into a single save/emit instead of firing per message.
  - **Zero-Freeze Hydration**: Added plain-text fast-skip (`< 0.001ms`), `dataset.prismaSig` DOM hash caching, RAF-batched `CHARACTER_MESSAGE_RENDERED`, chunked `hydrateVisibleChat()` (6 messages/frame newest-first), debounced `CHAT_CHANGED`, and deferred initial boot sync (`requestIdleCallback`).
  - **50x Faster Continuity Rebuilds**: Added `'⚡S'` fast substring pre-check and restricted fallback tag scanning to the most recent 40 messages.
  - **Lighter Mobile Compositor**: Removed full-screen `backdrop-filter` blur on `#plm-root`, switched `#plm-dock` to GPU-only transitions, and enabled `content-visibility: auto` on `.plm-card` / `.plm-cot`.

## [3.0.4] — Clean Upgraded Presets (`v18.8`) & Built-In Preset Migrator
### Added
- **Clean Upgraded Presets (Zero API Keys Verified)**:
  - `public/presets/PRISMA_LUMINARY_v18_8_Clean.json` (Recommended): Removed 212 KB legacy Tavern Helper script + embedded API key, cleared `assistant_prefill`, fixed `fn-core-jailbreak` (`assistant` → `system`), upgraded `pl-cot-start-lock` to Proxy-Safe Depth-0 `role: "user"` + concise-notes guard, synced 23 `prompts[].enabled` flags with `prompt_order`, and preserved all 12 Thinkers, hierarchy dividers, and all 50 Regex scripts + `baibaiToolkit` groups.
  - `public/presets/PRISMA_LUMINARY_v18_8_NativeOnly.json`: Same clean upgrade with 32 legacy display/card Regex scripts pre-disabled while keeping all 8 token-saving `PL-CLEAN` scripts active.
- **Built-In Client-Side Preset Migrator (`modules/engines/preset-migrator.js`)**:
  - Accessible in both PRISMA OS Settings (`ธีม & ระบบ`) and the Sandbox header (`⬇ Preset v18.8`), allowing 1-click migration of the active SillyTavern preset or any uploaded `.json` file locally with deep API-key sanitization.

### Fixed
- Refined `scanLegacyPrismaRegexes()` in `modules/engines/dual-engine.js` to match all real `PL-TAG`, `PL-MIND`, `PL-MEDIA`, `PL-ROOM`, `PL-GADGET`, `PL-ROW`, `PL-CLOSE`, and CoT drawer regexes while explicitly protecting token-saving `PL-CLEAN` prompt-slimming scripts.

## [3.0.3] — Iconic Bespoke Native Cards & 1-Tap Native vs Classic Regex Switcher
### Added
- **Unified 1-Tap Card Render Mode Switcher (Routing Tab)**:
  - `✨ การ์ดแบบใหม่ (PRISMA OS)` — enables Native Card Renderer and automatically disables legacy Prisma card Regexes in SillyTavern (zero double-rendering).
  - `📜 ใช้ Regex เดิมของพรีเซ็ต` — disables Native Card Renderer and automatically restores legacy Prisma card Regexes in SillyTavern so original preset Regex cards render untouched while all other PRISMA OS engines keep running.
  - Powered by atomic `setCardRenderEngine('native' | 'regex')` in `modules/engines/dual-engine.js` with live `render-mode-changed` event synchronization.

### Changed
- **Authentic Iconic Redesign for All 23 Native Cards (`styles/cards.css` & `modules/renderers/native-renderer.js`)**:
  - Upgraded every card family with rich visual identities matching & elevating the original Prisma Luminary Regex aesthetic while sharing ONE lightweight CSS sheet (zero `<iframe>`s):
    - `LOC` / `LOCS` (prismatic top hairline, location pin eyebrow, clock badge, cast pill chips)
    - `MIND_W` / `MIND_M` / `MIND_F` / `MIND_C` / `MIND_T` (whisper quote box, Mask vs glowing Truth split, stepped badges, chat composer deleted draft + sent bubble)
    - `NEWS` (crimson breaking-news masthead), `BANK` (authentic Thai e-slip receipt with verified checkmark & tabular numerals), `SOCIAL` (gradient initial avatar & engagement strip), `EDIT` / `CUT` (cinema clapperboard bar)
    - `LIVE` (pulsing crimson LIVE badge, golden Superchat banner, interactive live polls), `PT` (classic Pantip deep-indigo header + comment counters), `WP` (Wattpad warm coral masthead), `GC`
    - `BAG_UI` (tactile RPG item slots), `REL_WEB` / `REL_CARD` (gradient affinity bars), `WEAR` (Lookbook showcase), `REV` / `RECAP`, and refined `Prisma Mind` CoT drawer.
- **Classic Regex Safety Guard**: `hydrateMessageElement()` exits immediately when `nativeRenderer` is `false`, guaranteeing SillyTavern's own Regex DOM is never touched.

## [3.0.2] — Magnetic Edge-Tuck Dock Studio & Expanded 10-Theme Engine
### Added
- **Magnetic Floating Dock Studio**:
  - Free-slide size (`32px–64px`) and idle opacity (`15%–100%`) sliders with live preview.
  - Full X/Y drag physics with automatic magnetic snap to nearest edge (Left/Right) + **Magnetic Edge-Tuck** (auto-tucks half-way into the screen edge after idle so it never blocks RP text).
  - Position Lock toggle (prevent accidental mobile drag), 3 shapes (`squircle` / `circle` / `pill`), 4 looks (`solid` / `glass` / `ring` / `minimal`), and 5 custom SVG icons (`prism` / `star` / `moon` / `spark` / `orb`).
- **Expanded Theme Studio**:
  - 10 curated themes (7 original classics + 3 new atmospheric themes: `Velvet`, `Aurora`, `Porcelain`).
  - Custom Accent Color picker + 8 quick accent swatches (with 1-click reset to theme default).
  - Live fine-tuning sliders for Corner Radius (`0–26px`), UI Font Scale (`90%–115%`), and Glass Blur (`0–36px`) plus an embedded Live Preview stage.

## [3.0.1] — UI Polish, Mobile Zero-Overflow, ST Toolbar Shortcut & Regex Auto-Migration
### Added
- **SillyTavern Toolbar Shortcut (`#extensionsMenu`)**: 3-way Dock display mode in Settings (`ปุ่มลอย` / `แถบ ST` / `ทั้งคู่`) allowing users to hide the floating dock completely and launch PRISMA OS from SillyTavern's Extensions menu.
- **1-Click Legacy Regex Auto-Migration Helper**: Built directly into the `Routing` tab (`scanLegacyPrismaRegexes`, `disableLegacyPrismaRegexes`, `restoreLegacyPrismaRegexes`) to detect old Prisma card regexes in SillyTavern and disable/restore them safely without deletion.
- **Crisp SVG Tab Icons & Refined Editorial Surfaces**: Unified inline geometric SVG icons for all 9 tabs, ambient prismatic header wash, top inner hairline elevation, mobile bottom-sheet handle bar, and tactile 2-column Mode Cards for Engine/API.

### Changed
- **Logical Tab Order**: Reordered tabs to `Preset Hub → ชุดพรีเซ็ต → Routing → Library → Continuity → Cognition → Director → Engine/API → ธีม & ระบบ`.

### Fixed
- Fixed horizontal container overflow on narrow mobile screens (`360px–420px`) caused by wide inline segmented controls inside `.plm-box-hd` and `.plm-row`.
- Fixed theme/style selector mismatch (`:root[data-plm-theme]` / `:root[data-plm-style]`) so all 7 themes × 4 styles apply seamlessly across Shell, Dock, Island, and Native RP Cards.

## [3.0.0] — Native SillyTavern Extension Release
### Added
- **Standalone Zero-Build SillyTavern Extension**: Installable directly via GitHub URL (`manifest.json` + modular ES Modules).
- **Smart Cognition v2 (Non-Destructive Runtime Layer)**:
  - Works with all 12 Prisma Luminary Thinkers (`ALL-ROUND`, `LITERARY EMPATH`, `DIALECTIC`, `WORLD ARCHITECT` × `FULL / LITE / TURBO`) without modifying preset contents.
  - Proxy-Safe Delivery (`role: "user"` Depth-0 Contract + Mechanical Seal + `assistant_prefill` suppression).
  - Optional Transparent Tag Alias (`<prisma_plan>`) for reverse proxies that strip `*cot*` / `*think*` tags.
  - Optional `Concise Fragment Mode` to prevent prose drafting inside CoT.
  - `Measured <fresh_turn>` anti-repetition scanner (JS-powered, 0 API cost).
  - Thinker Diagnostics panel detecting preset conflicts (e.g. trailing `role: "assistant"` protocols or overlapping Thinkers).
- **Continuity v2**:
  - 3-Layer Auto-Anchor Timeline Bootstrapper (Chat + Character Card + Lorebook scanner + One-Shot AI Context Inference).
  - Daily Outfit Decay (unpinned outfits expire naturally across days instead of locking yesterday's clothes) + per-character **📌 Pin Outfit** lock.
  - Slot Exclusivity Conflict Resolver (prevents simultaneous `held` + `removed` contradictions).
  - Era Guard hint (1-line historical era reminder) and Dual-Calendar (`ค.ศ.` / `พ.ศ.`) support.
  - Incremental Swipe-Aware State Snapshots.
- **Native Card Renderer + Shared CSS**: Replaces 30+ heavy regex `<style>` injections and `<iframe>` cards with one theme-synced stylesheet and interactive widgets (`BAG_UI`, `LIVE`, `Prisma Mind` Drawer).
- **Scene Director Tab**: Stagnation detector + One-Shot Quick-Steer beats.
- **Depth Prompt Slimmer**: Strips old UI tags and CoT blocks from outgoing prompts while keeping cards visible in chat.
- **Security Hardening**: API keys are stored strictly locally (never exported in preset/config backups); `public/assets/aistudio/` added to `.gitignore`.

### Fixed
- Fixed `cotNormalize` `close-eof` bug that swallowed entire Thai RP prose inside `<prisma_cot>` when reverse proxies stripped `assistant_prefill`.
- Fixed mobile top-bar occlusion caused by oversized Watchdog warning banners.
- Removed `setInterval` polling loops (2.5s / 4s) in favor of pure SillyTavern event hooks.
