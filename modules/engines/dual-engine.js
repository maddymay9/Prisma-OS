/**
 * PRISMA OS v3.0 — Dual Engine (Mode A Tag Sync / Mode B Background API)
 * + Tag Router + Library Store + Depth Prompt Slimmer
 */

import { GADGET_PROMPTS, OS_DEFAULT_TAGS, TAG_META } from '../core/constants.js';
import {
  getChat,
  getChatMeta,
  getConfig,
  getLegacyRegexScripts,
  getLocalApiKey,
  insertToChatInput,
  runRawPrompt,
  saveChatMeta,
  saveConfig,
  setLegacyRegexDisabled,
} from '../core/st-bridge.js';
import { bus, clip, hashStr } from '../core/utils.js';

const ALL_TAGS = Object.keys(TAG_META);
const TAG_RE = new RegExp(`\\[(${ALL_TAGS.join('|')})\\|([\\s\\S]*?)\\]`, 'g');
const SLIM_TAGS_RE = /\[(?:LIVE|WP|PT|SOCIAL|REV|BANK|BAG_UI|REL_WEB|REL_CARD|GC|NEWS|WEAR|EDIT|RECAP)\|[\s\S]*?\]/g;
const COT_BLOCK_RE = /<(prisma_cot|prisma_plan|think|thinking)>[\s\S]*?<\/\1>/gi;
const DELTA_BLOCK_RE = /<!--\s*⚡S[\s\S]*?-->/g;

let _turnCounter = 0;

/**
 * Determine effective route for a tag: 'os' | 'chat' | 'both'
 */
export function getTagRoute(tag) {
  const cfg = getConfig();
  const override = cfg.routing?.mods?.[tag];
  if (override === 'os' || override === 'chat' || override === 'both') return override;

  const preset = cfg.routing?.preset || 'hybrid';
  if (preset === 'allos') return 'os';
  if (preset === 'allchat') return 'chat';
  // hybrid: Gadgets & heavy panels default to 'both' (or 'os' for library), story cards stay in chat
  return OS_DEFAULT_TAGS.has(tag) ? 'both' : 'chat';
}

export function setTagRoute(tag, route) {
  const cfg = getConfig();
  if (!cfg.routing.mods) cfg.routing.mods = {};
  cfg.routing.mods[tag] = route;
  saveConfig();
  bus.emit('routing-changed', { tag, route });
}

export function setRoutingPreset(preset) {
  const cfg = getConfig();
  cfg.routing.preset = preset;
  cfg.routing.mods = {};
  saveConfig();
  bus.emit('routing-changed', { preset });
}

/* ── Extract Tags from a Message into Library (Mode A) ── */
export function extractTagsFromText(text) {
  const out = [];
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(String(text || ''))) !== null) {
    out.push({
      tag: m[1],
      body: m[2].trim(),
      raw: m[0],
    });
  }
  return out;
}

export function ingestMessageToLibrary(mid, markSeen = false, silent = false) {
  const chat = getChat();
  const msg = chat[mid];
  if (!msg || msg.is_system || !msg.mes || !String(msg.mes).includes('[')) return 0;

  const meta = getChatMeta();
  if (!meta) return 0;

  const cfg = getConfig();
  const maxPerTag = cfg.library?.maxPerTag || 40;
  const swipeId = msg.swipe_id ?? 0;
  const found = extractTagsFromText(msg.mes);
  if (!found.length) return 0;
  let added = 0;

  for (const item of found) {
    const id = `${mid}-${swipeId}-${item.tag}-${hashStr(item.raw)}`;
    if (!meta.lib[item.tag]) meta.lib[item.tag] = [];
    const arr = meta.lib[item.tag];
    if (arr.some((x) => x.id === id)) continue;

    arr.unshift({
      id,
      tag: item.tag,
      mid,
      swipeId,
      body: item.body,
      raw: item.raw,
      ts: Date.now(),
      seen: markSeen,
    });

    if (arr.length > maxPerTag) arr.length = maxPerTag;
    added++;
  }

  if (added > 0 && !silent) {
    saveChatMeta();
    bus.emit('library-updated', { added, mid });
  }
  return added;
}

export function backfillLibrary() {
  const chat = getChat();
  const cfg = getConfig();
  const depth = cfg.library?.backfillDepth || 30;
  const start = Math.max(0, chat.length - depth);
  let total = 0;
  for (let i = start; i < chat.length; i++) {
    total += ingestMessageToLibrary(i, true, true);
  }
  if (total > 0) {
    saveChatMeta();
    bus.emit('library-updated', { added: total, backfill: true });
  }
  return total;
}

export function getLibrarySnapshot() {
  const meta = getChatMeta();
  const lib = meta?.lib || {};
  let total = 0;
  let unread = 0;
  const counts = {};

  for (const tag of ALL_TAGS) {
    const arr = Array.isArray(lib[tag]) ? lib[tag] : [];
    counts[tag] = arr.length;
    total += arr.length;
    unread += arr.filter((x) => !x.seen).length;
  }
  return { lib, counts, total, unread };
}

export function markLibrarySeen(tag = null) {
  const meta = getChatMeta();
  if (!meta?.lib) return;
  const targets = tag ? [tag] : Object.keys(meta.lib);
  let changed = false;
  for (const t of targets) {
    for (const item of meta.lib[t] || []) {
      if (!item.seen) {
        item.seen = true;
        changed = true;
      }
    }
  }
  if (changed) {
    saveChatMeta();
    bus.emit('library-updated', { seen: true });
  }
}

export function clearLibraryTag(tag = null) {
  const meta = getChatMeta();
  if (!meta?.lib) return;
  if (tag) delete meta.lib[tag];
  else meta.lib = {};
  saveChatMeta();
  bus.emit('library-updated', { cleared: tag || 'all' });
}

/* ── On-Demand Gadget Request (Mode A injects chat action, Mode B runs Background API) ── */
export async function triggerGadget(tag) {
  const cfg = getConfig();
  const prompt = GADGET_PROMPTS[tag];
  if (!prompt) return { ok: false, reason: 'ไม่มีคำสั่ง Gadget สำหรับแท็กนี้' };

  if (cfg.engine.mode === 'A') {
    insertToChatInput(`[OOC: ${prompt}]`, false);
    return { ok: true, mode: 'A', message: `วางคำสั่งขอ [${tag}] ลงช่องแชทแล้ว` };
  }

  // Mode B: Run off-band background generation & ingest straight into Library
  const chat = getChat();
  const recent = chat
    .slice(-4)
    .map((m) => `${m.is_user ? 'User' : (m.name || 'AI')}: ${clip(m.mes, 350)}`)
    .join('\n\n');

  const fullPrompt = `${prompt}\n\nบริบทล่าสุด:\n${recent}`;
  const out = await runBackgroundAPI(fullPrompt, 'You are PRISMA OS Background Gadget Engine. Emit ONLY the requested Prisma tag block cleanly.');
  const extracted = extractTagsFromText(out);
  if (!extracted.length) {
    return { ok: false, mode: 'B', reason: 'โมเดลไม่ได้ส่งคืนรูปแบบแท็กที่รองรับ' };
  }

  const meta = getChatMeta();
  if (meta) {
    for (const item of extracted) {
      if (!meta.lib[item.tag]) meta.lib[item.tag] = [];
      meta.lib[item.tag].unshift({
        id: `bg-${Date.now().toString(36)}-${hashStr(item.raw)}`,
        tag: item.tag,
        mid: Math.max(0, chat.length - 1),
        swipeId: 0,
        body: item.body,
        raw: item.raw,
        ts: Date.now(),
        seen: false,
      });
    }
    saveChatMeta();
    bus.emit('library-updated', { added: extracted.length, bg: true });
  }
  return { ok: true, mode: 'B', count: extracted.length };
}

/**
 * Mode B Background API Runner (ST generateRaw / Custom OpenAI-compatible endpoint).
 */
export async function runBackgroundAPI(prompt, systemPrompt = '') {
  const cfg = getConfig();
  const prov = cfg.engine.provider || 'st_raw';

  if (prov === 'st_raw' || prov === 'st_profile') {
    return await runRawPrompt(prompt, systemPrompt);
  }

  const endpoint = String(cfg.engine.endpoint || '').trim();
  const model = String(cfg.engine.model || '').trim();
  const apiKey = getLocalApiKey();

  if (!endpoint || !model) {
    throw new Error('กรุณาระบุ Endpoint และชื่อ Model ในแท็บ Engine / API');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
    }),
  });

  if (!res.ok) throw new Error(`API ตอบกลับสถานะ ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content || '';
}

/* ── Depth Prompt Slimmer (Saves Tokens Without Hiding Cards in UI!) ── */
export function slimOutgoingPrompt(eventData) {
  const cfg = getConfig();
  if (!cfg.routing.promptSlimmer || !eventData || !Array.isArray(eventData.chat)) return { savedChars: 0 };

  const keepDepth = Math.max(0, Number(cfg.routing.promptKeepDepth ?? 2));
  const messages = eventData.chat;
  const cutoff = messages.length - keepDepth;
  let savedChars = 0;

  for (let i = 0; i < cutoff; i++) {
    const m = messages[i];
    if (!m || m.role !== 'assistant' || typeof m.content !== 'string') continue;
    const before = m.content.length;
    const slimmed = m.content
      .replace(COT_BLOCK_RE, '')
      .replace(DELTA_BLOCK_RE, '')
      .replace(SLIM_TAGS_RE, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (slimmed.length > 0 && slimmed.length < before) {
      m.content = slimmed;
      savedChars += before - slimmed.length;
    }
  }
  return { savedChars };
}

export function onTurnReceivedForEngine(mid) {
  ingestMessageToLibrary(mid, false);
  _turnCounter++;
  // Auto-guard cadence check for Mode B (non-blocking)
  const cfg = getConfig();
  if (cfg.engine.mode === 'B' && cfg.engine.autoGuard && _turnCounter % Math.max(1, cfg.engine.cadence || 1) === 0) {
    bus.emit('engine-cadence-ready', { mid, turn: _turnCounter });
  }
}

/* ── Legacy Prisma Card Regex Auto-Migration Helper (1-Click Disable / Restore) ── */
const PROMPT_CLEAN_ONLY_RE = /^PL-CLEAN\s+(?!พับ\s*<prisma_cot>)/i;
const LEGACY_PRISMA_RE = new RegExp(
  `(?:^(?:PL-TAG|PL-MIND|PL-MEDIA|PL-ROOM|PL-GADGET|PL-ROW|PL-CLOSE)|PL-CLEAN\\s+พับ\\s*<prisma_cot>|\\[(?:${ALL_TAGS.join('|')})|\\b(?:${ALL_TAGS.join('|')})\\b|prisma[\\s_-]*(?:cot|luminary|card|ui|mind))`,
  'i'
);

export function scanLegacyPrismaRegexes() {
  const cfg = getConfig();
  const migratedSet = new Set(cfg.routing?.migratedRegexIds || []);
  const rawList = getLegacyRegexScripts();
  const scripts = [];

  for (const item of rawList) {
    const s = item.ref;
    const name = String(s.scriptName || s.name || s.id || 'Unnamed Regex');
    // Never disable token-saving prompt-cleaning PL-CLEAN scripts
    if (PROMPT_CLEAN_ONLY_RE.test(name)) continue;

    const find = String(s.findRegex || '');
    const matchText = `${name}\n${find}`;
    if (!LEGACY_PRISMA_RE.test(matchText)) continue;

    const id = s.id || name;
    const matchedTags = ALL_TAGS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(matchText));
    scripts.push({
      id,
      name,
      scope: item.scope || 'global',
      disabled: Boolean(s.disabled),
      migratedByOS: migratedSet.has(id),
      tags: matchedTags.length ? matchedTags : ['PRISMA'],
    });
  }

  const enabledCount = scripts.filter((x) => !x.disabled).length;
  const disabledCount = scripts.length - enabledCount;
  const canRestore = scripts.some((x) => x.disabled && x.migratedByOS);

  return {
    total: scripts.length,
    enabledCount,
    disabledCount,
    canRestore,
    scripts,
  };
}

export function disableLegacyPrismaRegexes() {
  const cfg = getConfig();
  const scan = scanLegacyPrismaRegexes();
  const activeIds = scan.scripts.filter((s) => !s.disabled).map((s) => s.id);
  if (!activeIds.length) return { changed: 0, scan };

  const changed = setLegacyRegexDisabled(activeIds, true);
  const prev = new Set(cfg.routing.migratedRegexIds || []);
  activeIds.forEach((id) => prev.add(id));
  cfg.routing.migratedRegexIds = [...prev];
  saveConfig();
  bus.emit('routing-changed', { migrated: changed });
  return { changed, scan: scanLegacyPrismaRegexes() };
}

export function restoreLegacyPrismaRegexes() {
  const cfg = getConfig();
  const ids = Array.isArray(cfg.routing.migratedRegexIds) ? cfg.routing.migratedRegexIds : [];
  if (!ids.length) return { changed: 0, scan: scanLegacyPrismaRegexes() };

  const changed = setLegacyRegexDisabled(ids, false);
  cfg.routing.migratedRegexIds = [];
  saveConfig();
  bus.emit('routing-changed', { restored: changed });
  return { changed, scan: scanLegacyPrismaRegexes() };
}

/**
 * Unified 1-Tap Render Engine Switcher:
 *  - 'native': Enables PRISMA OS Native Cards AND auto-disables legacy Prisma card Regexes in ST.
 *  - 'regex' : Disables PRISMA OS Native Cards AND auto-restores legacy Prisma card Regexes in ST.
 */
export function setCardRenderEngine(mode = 'native') {
  const cfg = getConfig();
  if (mode === 'native') {
    cfg.routing.nativeRenderer = true;
    saveConfig();
    const mig = disableLegacyPrismaRegexes();
    bus.emit('render-mode-changed', { mode: 'native', regexChanged: mig.changed });
    return { mode: 'native', regexChanged: mig.changed, scan: mig.scan };
  } else {
    cfg.routing.nativeRenderer = false;
    saveConfig();
    const res = restoreLegacyPrismaRegexes();
    bus.emit('render-mode-changed', { mode: 'regex', regexChanged: res.changed });
    return { mode: 'regex', regexChanged: res.changed, scan: res.scan };
  }
}


