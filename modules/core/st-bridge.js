/**
 * PRISMA OS v3.0 — Native SillyTavern Context Bridge + Sandbox Adapter
 *
 * Replaces all Tavern Helper APIs (getPreset, getVariables, getTavernRegexes,
 * setChatMessages, triggerSlash) with native SillyTavern Core Context APIs.
 * Also supports attaching a Sandbox Mock Adapter for live preview outside ST.
 */

import { DEFAULT_CONFIG, EXT_ID } from './constants.js';
import { bus, clone, deepMerge } from './utils.js';

const LOCAL_KEY_STORAGE = 'prisma_os_v3_local_secrets';
const SANDBOX_CFG_STORAGE = 'prisma_os_v3_sandbox_cfg';

let _sandbox = null;
let _cfg = clone(DEFAULT_CONFIG);

export function attachSandboxAdapter(adapter) {
  _sandbox = adapter;
}

export function isSandbox() {
  return !!_sandbox && !getNativeST();
}

function getNativeST() {
  try {
    if (typeof window !== 'undefined' && window.SillyTavern && typeof window.SillyTavern.getContext === 'function') {
      return window.SillyTavern;
    }
  } catch (_) {}
  return null;
}

export function getSTContext() {
  const st = getNativeST();
  if (st) return st.getContext();
  if (_sandbox) return _sandbox.getContext();
  return null;
}

/* ── Global Extension Settings (extension_settings['prisma-os']) ── */
export function loadConfig() {
  const ctx = getSTContext();
  if (ctx && ctx.extensionSettings) {
    if (!ctx.extensionSettings[EXT_ID]) {
      ctx.extensionSettings[EXT_ID] = clone(DEFAULT_CONFIG);
    }
    _cfg = deepMerge(clone(DEFAULT_CONFIG), ctx.extensionSettings[EXT_ID]);
    // Security: strip any legacy api key accidentally imported into shared settings
    if (_cfg.engine && 'key' in _cfg.engine) delete _cfg.engine.key;
    ctx.extensionSettings[EXT_ID] = _cfg;
    return _cfg;
  }
  try {
    const raw = localStorage.getItem(SANDBOX_CFG_STORAGE);
    _cfg = raw ? deepMerge(clone(DEFAULT_CONFIG), JSON.parse(raw)) : clone(DEFAULT_CONFIG);
  } catch (_) {
    _cfg = clone(DEFAULT_CONFIG);
  }
  return _cfg;
}

export function getConfig() {
  return _cfg;
}

export function saveConfig() {
  const ctx = getSTContext();
  if (_cfg.engine && 'key' in _cfg.engine) delete _cfg.engine.key;
  if (ctx && ctx.extensionSettings) {
    ctx.extensionSettings[EXT_ID] = _cfg;
    if (typeof ctx.saveSettingsDebounced === 'function') {
      ctx.saveSettingsDebounced();
    }
  } else {
    try { localStorage.setItem(SANDBOX_CFG_STORAGE, JSON.stringify(_cfg)); } catch (_) {}
  }
  bus.emit('cfg', _cfg);
}

/* ── Local-Only API Secret Storage (NEVER saved to preset or exported!) ── */
export function getLocalApiKey() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY_STORAGE);
    return raw ? (JSON.parse(raw).apiKey || '') : '';
  } catch (_) {
    return '';
  }
}

export function setLocalApiKey(key) {
  try {
    localStorage.setItem(LOCAL_KEY_STORAGE, JSON.stringify({ apiKey: String(key || '').trim() }));
  } catch (_) {}
}

/* ── Per-Chat Metadata & Chat Variables ── */
export function getChatMeta() {
  const ctx = getSTContext();
  if (!ctx) return null;
  if (!ctx.chatMetadata) ctx.chatMetadata = {};
  if (!ctx.chatMetadata.prisma_os) {
    ctx.chatMetadata.prisma_os = {
      lib: {},       // { [tag]: [{ id, mid, swipeId, raw, ts, seen }] }
      cst: { start: '', era: '', autoDetected: false, pins: [], pinnedWear: {} },
      thinkStats: { total: 0, visible: 0, native: 0, recovered: 0 },
      auditLog: [],  // per-turn completeness audit history (up to 60 turns)
      director: { pendingBeat: null, lastStagnation: 0 },
    };
  }
  const m = ctx.chatMetadata.prisma_os;
  if (!m.lib) m.lib = {};
  if (!m.cst) m.cst = { start: '', era: '', autoDetected: false, pins: [], pinnedWear: {} };
  if (!m.cst.pinnedWear) m.cst.pinnedWear = {};
  if (!m.thinkStats) m.thinkStats = { total: 0, visible: 0, native: 0, recovered: 0 };
  if (!Array.isArray(m.auditLog)) m.auditLog = [];
  if (!m.director) m.director = { pendingBeat: null, lastStagnation: 0 };
  return m;
}

let _metaSaveTimer = null;

export function saveChatMeta() {
  clearTimeout(_metaSaveTimer);
  _metaSaveTimer = setTimeout(() => {
    const ctx = getSTContext();
    if (ctx && typeof ctx.saveMetadata === 'function') {
      ctx.saveMetadata();
    } else if (_sandbox && typeof _sandbox.saveMetadata === 'function') {
      _sandbox.saveMetadata();
    }
  }, 600);
}

export function getChatVar(name) {
  const ctx = getSTContext();
  if (!ctx) return '';
  if (ctx.variables && ctx.variables.local && typeof ctx.variables.local.get === 'function') {
    return String(ctx.variables.local.get(name) ?? '');
  }
  const vars = ctx.chatMetadata?.variables;
  return vars && vars[name] != null ? String(vars[name]) : '';
}

export function setChatVar(name, value) {
  const ctx = getSTContext();
  if (!ctx) return;
  const val = String(value ?? '');
  if (getChatVar(name) === val) return;
  if (ctx.variables && ctx.variables.local && typeof ctx.variables.local.set === 'function') {
    ctx.variables.local.set(name, val);
  } else {
    if (!ctx.chatMetadata) ctx.chatMetadata = {};
    if (!ctx.chatMetadata.variables) ctx.chatMetadata.variables = {};
    ctx.chatMetadata.variables[name] = val;
  }
  saveChatMeta();
}

/* ── Native Extension Prompt Injection (1-turn or persistent) ── */
export function setExtPrompt(key, text, position = 1, depth = 0, scan = false, role = 0) {
  const ctx = getSTContext();
  if (ctx && typeof ctx.setExtensionPrompt === 'function') {
    // ST signature: setExtensionPrompt(key, value, position, depth, scan, role)
    ctx.setExtensionPrompt(key, String(text || ''), position, depth, scan, role);
  } else if (_sandbox && typeof _sandbox.setExtensionPrompt === 'function') {
    _sandbox.setExtensionPrompt(key, String(text || ''), position, depth, scan, role);
  }
}

/* ── Native OpenAI / Chat Completion Preset Manager (Zero-Clone In-Place!) ── */
let _presetSaveTimer = null;
let _savingPreset = false;

export function isSavingPreset() {
  return _savingPreset;
}

export async function getActivePreset() {
  const ctx = getSTContext();
  if (!ctx) return null;

  if (_sandbox && typeof _sandbox.getActivePreset === 'function') {
    return _sandbox.getActivePreset();
  }

  let pm = null;
  let selectedName = '';
  try {
    pm = typeof ctx.getPresetManager === 'function' ? ctx.getPresetManager('openai') : null;
    if (pm && typeof pm.getSelectedPresetName === 'function') {
      selectedName = pm.getSelectedPresetName() || '';
    }
  } catch (_) {}

  // Prefer live in-RAM ctx.chatCompletionSettings (ZERO deep-clone of 1.2MB preset!)
  if (ctx.chatCompletionSettings && Array.isArray(ctx.chatCompletionSettings.prompts)) {
    return {
      name: selectedName || ctx.chatCompletionSettings.preset_settings_openai || 'PRISMA_LUMINARY',
      data: ctx.chatCompletionSettings,
      manager: pm,
    };
  }

  // Fallback to PresetManager lookup if chatCompletionSettings isn't populated
  try {
    if (pm && selectedName && typeof pm.getCompletionPresetByName === 'function') {
      const data = pm.getCompletionPresetByName(selectedName);
      if (data) return { name: selectedName, data, manager: pm };
    }
  } catch (e) {
    console.warn('[PRISMA OS] PresetManager read fallback:', e);
  }
  return null;
}

function flushPresetSave(ctx, active) {
  clearTimeout(_presetSaveTimer);
  _presetSaveTimer = setTimeout(async () => {
    _savingPreset = true;
    try {
      // Lightest persistence first: ST saves oai_settings via debounced settings save,
      // and updates the named preset file once after rapid clicks settle (prevents Termux OOM!).
      if (typeof ctx?.saveSettingsDebounced === 'function') {
        ctx.saveSettingsDebounced();
      }
      if (active?.manager && typeof active.manager.savePreset === 'function' && active.name) {
        await active.manager.savePreset(active.name, active.data, { skipUpdate: true });
      }
    } catch (e) {
      console.warn('[PRISMA OS] Preset save warning:', e);
    } finally {
      setTimeout(() => { _savingPreset = false; }, 450);
    }
  }, 1200);
}

export async function updatePresetPrompts(onIds = [], offIds = []) {
  const ctx = getSTContext();
  if (!ctx) return false;

  if (_sandbox && typeof _sandbox.updatePresetPrompts === 'function') {
    const ok = await _sandbox.updatePresetPrompts(onIds, offIds);
    bus.emit('preset-mutated');
    return ok;
  }

  const active = await getActivePreset();
  if (!active || !active.data) return false;

  const onSet = new Set(onIds);
  const offSet = new Set(offIds);

  // Update prompt_order (authoritative enabled state in ST OpenAI presets)
  const orders = active.data.prompt_order || [];
  const targetOrder = orders.find((o) => o.character_id === 100001) || orders[orders.length - 1];
  if (targetOrder && Array.isArray(targetOrder.order)) {
    for (const entry of targetOrder.order) {
      if (onSet.has(entry.identifier)) entry.enabled = true;
      if (offSet.has(entry.identifier)) entry.enabled = false;
    }
  }

  // Also sync prompts[].enabled for parity
  if (Array.isArray(active.data.prompts)) {
    for (const p of active.data.prompts) {
      const id = p.identifier ?? p.id;
      if (onSet.has(id)) p.enabled = true;
      if (offSet.has(id)) p.enabled = false;
    }
  }

  // Debounced background persistence (coalesces rapid toggles into 1 save -> zero Termux lag/OOM!)
  flushPresetSave(ctx, active);

  bus.emit('preset-mutated');
  return true;
}

/**
 * 1-Click Auto-Install & Activate Preset directly inside SillyTavern
 * (saves via native PresetManager('openai') and switches active preset automatically — zero manual download/import!)
 */
export async function installAndSwitchPreset(presetData, targetName = 'PRISMA_LUMINARY_v18_8_Clean') {
  const ctx = getSTContext();
  if (!ctx || !presetData || !Array.isArray(presetData.prompts)) {
    throw new Error('ข้อมูลพรีเซ็ตไม่สมบูรณ์หรือไม่พบ SillyTavern Context');
  }

  const cleanName = String(targetName || 'PRISMA_LUMINARY_v18_8_Clean')
    .replace(/\.json$/i, '')
    .trim();

  if (_sandbox && typeof _sandbox.installAndSwitchPreset === 'function') {
    const res = await _sandbox.installAndSwitchPreset(presetData, cleanName);
    bus.emit('preset-mutated');
    return res || { ok: true, name: cleanName, switched: true };
  }

  const pm = typeof ctx.getPresetManager === 'function' ? ctx.getPresetManager('openai') : null;
  if (!pm || typeof pm.savePreset !== 'function') {
    throw new Error('SillyTavern รุ่นนี้ยังไม่รองรับ PresetManager.savePreset อัตโนมัติ');
  }

  _savingPreset = true;
  try {
    // 1) Save preset file directly into SillyTavern OpenAI presets storage
    await pm.savePreset(cleanName, presetData, { skipUpdate: false });

    // 2) Switch active OpenAI preset inside SillyTavern
    let switched = false;
    if (typeof pm.selectPreset === 'function') {
      try {
        await pm.selectPreset(cleanName);
        switched = true;
      } catch (_) {}
    }

    // 3) Sync the native #settings_preset_openai <select> dropdown so ST UI & oai_settings match 100%
    const sel = document.getElementById('settings_preset_openai');
    if (sel instanceof HTMLSelectElement) {
      let opt = Array.from(sel.options).find(
        (o) => o.text === cleanName || o.value === cleanName
      );
      if (!opt) {
        opt = document.createElement('option');
        opt.value = cleanName;
        opt.textContent = cleanName;
        sel.appendChild(opt);
      }
      if (!switched || sel.value !== opt.value) {
        sel.value = opt.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        switched = true;
      }
    }

    // 4) Sync live in-memory chatCompletionSettings for immediate PRISMA OS scan consistency
    if (ctx.chatCompletionSettings && typeof ctx.chatCompletionSettings === 'object') {
      Object.assign(ctx.chatCompletionSettings, presetData);
      ctx.chatCompletionSettings.preset_settings_openai = cleanName;
    }
    if (typeof ctx.saveSettingsDebounced === 'function') {
      ctx.saveSettingsDebounced();
    }

    bus.emit('preset-mutated');
    return { ok: true, name: cleanName, switched };
  } finally {
    setTimeout(() => { _savingPreset = false; }, 600);
  }
}

/* ── Chat Messages, Character Card & Active Lorebook / World Info ── */
export function getChat() {
  return getSTContext()?.chat || [];
}

export function getActiveCharacter() {
  const ctx = getSTContext();
  if (!ctx) return null;
  if (_sandbox && typeof _sandbox.getActiveCharacter === 'function') {
    return _sandbox.getActiveCharacter();
  }
  const ch = ctx.characters?.[ctx.characterId];
  return ch || null;
}

export async function getActiveLorebookEntries() {
  const ctx = getSTContext();
  if (!ctx) return [];

  if (_sandbox && typeof _sandbox.getActiveLorebookEntries === 'function') {
    return _sandbox.getActiveLorebookEntries();
  }

  const out = [];
  try {
    // Read character-bound book + global selected world_info via ST API if exposed
    if (typeof ctx.loadWorldInfo === 'function') {
      const char = getActiveCharacter();
      const charBook = char?.data?.extensions?.world;
      const books = new Set();
      if (charBook) books.add(charBook);
      if (Array.isArray(ctx.worldInfo)) ctx.worldInfo.forEach((b) => books.add(b));
      for (const bName of books) {
        const data = await ctx.loadWorldInfo(bName);
        if (data && data.entries) {
          Object.values(data.entries).forEach((e) => {
            if (e && !e.disable && e.content) {
              out.push({ book: bName, comment: e.comment || '', content: String(e.content) });
            }
          });
        }
      }
    }
  } catch (e) {
    console.warn('[PRISMA OS] Lorebook scan skipped:', e);
  }
  return out;
}

export async function updateMessageText(mid, newText) {
  const ctx = getSTContext();
  const chat = getChat();
  const msg = chat[mid];
  if (!msg) return false;
  msg.mes = newText;
  if (Array.isArray(msg.swipes) && typeof msg.swipe_id === 'number') {
    msg.swipes[msg.swipe_id] = newText;
  }
  if (typeof ctx?.updateMessageBlock === 'function') {
    ctx.updateMessageBlock(mid, msg);
  }
  if (typeof ctx?.saveChat === 'function') {
    await ctx.saveChat();
  } else if (_sandbox && typeof _sandbox.onChatMutated === 'function') {
    _sandbox.onChatMutated();
  }
  return true;
}

export async function runRawPrompt(prompt, systemPrompt = '') {
  const ctx = getSTContext();
  if (ctx && typeof ctx.generateRaw === 'function') {
    return await ctx.generateRaw({ prompt, systemPrompt });
  }
  if (_sandbox && typeof _sandbox.generateRaw === 'function') {
    return await _sandbox.generateRaw({ prompt, systemPrompt });
  }
  throw new Error('ไม่พบฟังก์ชัน generateRaw ใน SillyTavern');
}

export function getConnectionProfiles() {
  const ctx = getSTContext();
  const list = ctx?.extensionSettings?.connectionManager?.profiles;
  if (Array.isArray(list) && list.length) {
    return list
      .filter((p) => p && (p.name || p.id))
      .map((p) => ({
        id: String(p.id || p.name),
        name: String(p.name || p.id),
        api: String(p.api || p.mode || ''),
        model: String(p.model || ''),
      }));
  }
  if (_sandbox && typeof _sandbox.getConnectionProfiles === 'function') {
    const sb = _sandbox.getConnectionProfiles();
    return (sb || []).map((p) =>
      typeof p === 'string' ? { id: p, name: p, api: 'sandbox', model: '' } : p
    );
  }
  return [];
}

/**
 * Execute a prompt using a specific SillyTavern Connection Manager Profile (ST 1.12+)
 * without changing the user's active chat connection!
 */
export async function runWithSTProfile(profileIdOrName, prompt, systemPrompt = '', maxTokens = 900) {
  const ctx = getSTContext();
  const profiles = getConnectionProfiles();
  const target = profiles.find((p) => p.id === profileIdOrName || p.name === profileIdOrName);

  // 1) Native SillyTavern 1.12+ ConnectionManagerRequestService (cleanest, zero side effects!)
  const svc = ctx?.ConnectionManagerRequestService;
  if (svc && typeof svc.sendRequest === 'function' && target?.id) {
    const messages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      { role: 'user', content: prompt },
    ];
    const res = await svc.sendRequest(target.id, messages, maxTokens, {
      stream: false,
      extractData: true,
      includePreset: false,
      includeInstruct: false,
    });
    if (typeof res === 'string') return res;
    return res?.content || res?.text || res?.choices?.[0]?.message?.content || '';
  }

  // 2) Sandbox or older ST fallback
  if (_sandbox && typeof _sandbox.generateRaw === 'function') {
    return await _sandbox.generateRaw({ prompt, systemPrompt, profile: target?.name || profileIdOrName });
  }
  return await runRawPrompt(prompt, systemPrompt);
}

export function insertToChatInput(text, autoSend = false) {
  if (_sandbox && typeof _sandbox.insertToChatInput === 'function') {
    _sandbox.insertToChatInput(text, autoSend);
    return;
  }
  const ta = document.querySelector('#send_textarea');
  if (!ta) return;
  const cur = ta.value.trim();
  ta.value = cur ? `${cur}\n${text}` : text;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.focus();
  if (autoSend) {
    const btn = document.querySelector('#send_but');
    if (btn) btn.click();
  }
}

export function getSTEvents() {
  const ctx = getSTContext();
  return {
    eventSource: ctx?.eventSource || null,
    eventTypes: ctx?.eventTypes || ctx?.event_types || {},
  };
}

/* ── SillyTavern Regex Scripts Access (for 1-Click Legacy Card Auto-Migration) ── */
export function getLegacyRegexScripts() {
  const ctx = getSTContext();
  const out = [];

  if (_sandbox && typeof _sandbox.getRegexScripts === 'function') {
    return _sandbox.getRegexScripts();
  }

  // 1) Global SillyTavern Regex scripts (extensionSettings.regex)
  const globalList = ctx?.extensionSettings?.regex;
  if (Array.isArray(globalList)) {
    for (const s of globalList) {
      if (s) out.push({ scope: 'global', ref: s });
    }
  }

  // 2) Active Preset-scoped Regex scripts (if preset carries extensions.regex_scripts)
  const presetList = ctx?.chatCompletionSettings?.extensions?.regex_scripts;
  if (Array.isArray(presetList)) {
    for (const s of presetList) {
      if (s) out.push({ scope: 'preset', ref: s });
    }
  }

  return out;
}

export function setLegacyRegexDisabled(targetIds = [], disabled = true) {
  const idSet = new Set(targetIds);
  if (!idSet.size) return 0;

  if (_sandbox && typeof _sandbox.setRegexDisabled === 'function') {
    return _sandbox.setRegexDisabled(targetIds, disabled);
  }

  const list = getLegacyRegexScripts();
  let changed = 0;
  for (const item of list) {
    const id = item.ref.id || item.ref.scriptName;
    if (idSet.has(id) && Boolean(item.ref.disabled) !== Boolean(disabled)) {
      item.ref.disabled = Boolean(disabled);
      changed++;
    }
  }

  const ctx = getSTContext();
  if (changed > 0 && typeof ctx?.saveSettingsDebounced === 'function') {
    ctx.saveSettingsDebounced();
  }
  return changed;
}

