/**
 * PRISMA OS v3.0 — Dynamic Preset Hub Scanner, Exclusive Guards,
 * Diagnostics & Atomic Set Planner (100% Preserves Prisma Luminary Structure)
 */

import { BUILTIN_SETS, PRISMA_RE, THINKER_CATALOG } from '../core/constants.js';
import { getActivePreset, getConfig, saveConfig, updatePresetPrompts } from '../core/st-bridge.js';
import { bus, clone } from '../core/utils.js';

let _lastScan = null;
let _undoStack = [];

/* ── Exclusive Guard Rules (auto-turn-off siblings when turning one on) ── */
const EXCLUSIVE_GROUPS = [
  {
    id: 'xg-thinker',
    label: 'Thinker Engine (เลือกได้ 1 ตัว)',
    ids: Object.keys(THINKER_CATALOG),
  },
  {
    id: 'xg-mode',
    label: 'โหมดการเล่น (Story / RPG)',
    ids: ['67301129-1b08-4a86-a0ed-4129ea05a714', '6ded5ba9-c6ae-45d9-bb0c-95c203631dc2'],
  },
  {
    id: 'xg-pacing',
    label: 'จังหวะเรื่อง (Pacing)',
    ids: [
      'e8dd9e02-1511-4fc5-beb2-8ee15125353b',
      '0f8f1789-299b-4bb9-8ff5-40207ec117b6',
      'a7769578-8fac-46d2-8660-afd0635ce316',
      'deef163c-a460-4b24-b641-af850c8eb8dd',
    ],
  },
  {
    id: 'xg-shield',
    label: 'ระดับการกรองเนื้อหา (Shield)',
    ids: ['fn-nsfw-direct', 'fn-shield-adaptive', 'fn-shield-raw'],
  },
  {
    id: 'xg-nsfw-style',
    label: 'โทนฉากเร่าร้อน',
    ids: ['fn-nsfw-elegant', 'fn-nsfw-hybrid', 'fn-nsfw-explicit'],
  },
  {
    id: 'xg-mind-freq',
    label: 'ความถี่ Mind UI',
    ids: ['pl-mod-mind_lo', 'pl-mod-mind_mid', 'pl-mod-mind_hi'],
  },
  {
    id: 'xg-media-freq',
    label: 'ความถี่ Media / Social',
    ids: ['pl-mod-media_lo', 'pl-mod-media_mid', 'pl-mod-media_hi'],
  },
  {
    id: 'xg-chat-freq',
    label: 'ความถี่ห้องผู้ชม (Live/WP/PT)',
    ids: ['pl-mod-chat_lo', 'pl-mod-chat_mid', 'pl-mod-chat_hi'],
  },
  {
    id: 'xg-tag-style',
    label: 'รูปแบบป้ายสถานที่',
    ids: ['pl-mod-tag_plain', 'pl-mod-tag_lite'],
  },
  {
    id: 'xg-tone',
    label: 'โทนห้องผู้ชม',
    ids: ['pl-mod-tone_warm', 'pl-mod-tone_drama', 'pl-mod-tone_chaotic'],
  },
];

const ID_TO_XG = new Map();
for (const g of EXCLUSIVE_GROUPS) {
  for (const id of g.ids) ID_TO_XG.set(id, g);
}

/* ── Structural Classification Helpers (╭, ╰, ⫘, ୨୧, ┄, ↳) ── */
function classifyEntry(name, content = '', id = '') {
  const n = String(name || '').trim();
  const c = String(content || '').trim();

  if (/^[╭┌╔]/.test(n) || /^━━+/.test(n) || /^══+/.test(n)) {
    return { kind: 'section', title: n.replace(/^[╭┌╔━═\s]+/, '').replace(/[╮┐╗━═\s]+$/, '').trim() || n };
  }
  if (/^[╰└╚]/.test(n)) {
    return { kind: 'section-end', title: n };
  }
  if (/^[⫘─━═—–\-]{3,}/.test(n) || /^[\s─━═⫘·•]+$/.test(n)) {
    return { kind: 'divider', title: n };
  }
  if (/^(?:୨୧|✦|◈|❖|▸|▶)/.test(n)) {
    return { kind: 'subgroup', title: n.replace(/^(?:୨୧|✦|◈|❖|▸|▶)\s*/, '').replace(/\s*(?:୨୧|✦|◈|❖)$/, '').trim() || n };
  }
  if (/^[┄┆⋮ℹ💡★]|^\[INFO\]|^หมายเหตุ/i.test(n) || (!c && /^[┄·•\-]/.test(n))) {
    return { kind: 'hint', title: n.replace(/^[┄┆⋮\s]+/, '').trim() || n };
  }

  const isSub = /^(?:↳|└|├|•|◦|·|—|–|\s{2,})/.test(name || '') || /\b(sub|freq|tone|addon|spice)\b/i.test(id);
  const xg = ID_TO_XG.get(id) || null;
  const thinker = THINKER_CATALOG[id] || null;
  return {
    kind: 'item',
    title: n.replace(/^[↳└├•◦·\s]+/, '').trim() || id,
    isSub,
    xg: xg ? xg.id : null,
    xgLabel: xg ? xg.label : '',
    thinker,
  };
}

export async function scanPreset() {
  const active = await getActivePreset();
  if (!active || !active.data) {
    _lastScan = {
      ok: false,
      name: '',
      isPrisma: false,
      total: 0,
      enabledCount: 0,
      sections: [],
      byId: new Map(),
      activeThinkers: [],
      diagnostics: [],
    };
    return _lastScan;
  }

  const prompts = Array.isArray(active.data.prompts) ? active.data.prompts : [];
  const promptMap = new Map();
  for (const p of prompts) {
    const id = p.identifier ?? p.id;
    if (id) promptMap.set(id, p);
  }

  const orders = Array.isArray(active.data.prompt_order) ? active.data.prompt_order : [];
  const targetOrder = orders.find((o) => o.character_id === 100001) || orders[orders.length - 1];
  const orderList = targetOrder && Array.isArray(targetOrder.order)
    ? targetOrder.order
    : prompts.map((p) => ({ identifier: p.identifier ?? p.id, enabled: !!p.enabled }));

  const sections = [];
  let curSec = {
    id: 'sec-root',
    title: 'โครงสร้างหลัก (Core)',
    items: [],
    onCount: 0,
    totalCount: 0,
  };
  let curSubgroup = null;
  const byId = new Map();
  const activeThinkers = [];
  let total = 0;
  let enabledCount = 0;

  for (let idx = 0; idx < orderList.length; idx++) {
    const ord = orderList[idx];
    const id = ord.identifier;
    const p = promptMap.get(id);
    if (!p) continue;
    // Skip ST built-in chat history markers from toggle UI while tracking order
    if (p.marker && ['chatHistory', 'dialogueExamples', 'charDescription', 'charPersonality', 'scenario', 'personaDescription', 'worldInfoBefore', 'worldInfoAfter'].includes(id)) {
      continue;
    }

    const enabled = ord.enabled !== undefined ? !!ord.enabled : !!p.enabled;
    const info = classifyEntry(p.name, p.content, id);

    if (info.kind === 'section') {
      if (curSec.items.length > 0) sections.push(curSec);
      curSec = {
        id: `sec-${idx}`,
        title: info.title,
        rawName: p.name,
        items: [],
        onCount: 0,
        totalCount: 0,
      };
      curSubgroup = null;
      continue;
    }
    if (info.kind === 'section-end') {
      curSubgroup = null;
      continue;
    }
    if (info.kind === 'divider') {
      curSec.items.push({ kind: 'divider', id, title: info.title });
      continue;
    }
    if (info.kind === 'subgroup') {
      curSubgroup = info.title;
      curSec.items.push({ kind: 'subgroup', id, title: info.title });
      continue;
    }
    if (info.kind === 'hint') {
      curSec.items.push({ kind: 'hint', id, title: info.title });
      continue;
    }

    const item = {
      kind: 'item',
      id,
      name: info.title,
      rawName: p.name || id,
      role: p.role || 'system',
      enabled,
      isSub: info.isSub || !!curSubgroup,
      subgroup: curSubgroup,
      xg: info.xg,
      xgLabel: info.xgLabel,
      thinker: info.thinker,
      chars: String(p.content || '').length,
      preview: String(p.content || '').replace(/\s+/g, ' ').trim().slice(0, 140),
      orderIndex: idx,
    };

    total++;
    curSec.totalCount++;
    if (enabled) {
      enabledCount++;
      curSec.onCount++;
    }
    if (item.thinker && enabled) {
      activeThinkers.push({ ...item.thinker, identifier: id, name: item.name });
    }
    byId.set(id, item);
    curSec.items.push(item);
  }

  if (curSec.items.length > 0) sections.push(curSec);

  const diagnostics = computeDiagnostics(active.data, byId, activeThinkers);

  _lastScan = {
    ok: true,
    name: active.name || 'Active Preset',
    isPrisma: PRISMA_RE.test(active.name || '') || byId.has('fn-cog-thinker') || byId.has('fn-core-supreme'),
    total,
    enabledCount,
    sections,
    byId,
    activeThinkers,
    diagnostics,
  };

  bus.emit('preset-scanned', _lastScan);
  return _lastScan;
}

function computeDiagnostics(data, byId, activeThinkers) {
  const list = [];

  if (activeThinkers.length > 1) {
    list.push({
      level: 'err',
      code: 'MULTI_THINKER',
      title: `เปิด Thinker ซ้อนกัน ${activeThinkers.length} ตัว`,
      detail: activeThinkers.map((t) => t.label).join(' + ') + ' — อาจทำให้ CoT ชนกันและเปลืองโทเคน',
      fixLabel: 'เก็บตัวแรก ปิดตัวซ้อน',
      fix: async () => {
        const off = activeThinkers.slice(1).map((t) => t.identifier);
        await applyMutation([], off);
      },
    });
  }

  const jb = byId.get('fn-core-jailbreak');
  if (jb && jb.enabled && activeThinkers.length > 0) {
    list.push({
      level: 'warn',
      code: 'JAILBREAK_COT_CONFLICT',
      title: 'fn-core-jailbreak เปิดอยู่ร่วมกับ Thinker',
      detail: 'พรอมต์ท้ายแชทอาจสั่งให้เริ่มบรรยายทันทีโดยข้าม CoT — PRISMA OS Proxy-Safe จะช่วยวางสัญญา Depth-0 ปิดท้ายทับให้โดยอัตโนมัติ',
    });
  }

  if (data.assistant_prefill && String(data.assistant_prefill).includes('prisma_cot')) {
    const cfg = getConfig();
    list.push({
      level: cfg.cognition.proxySafe ? 'info' : 'warn',
      code: 'PREFILL_PROXY_RISK',
      title: 'ตรวจพบ assistant_prefill (<prisma_cot>) ในพรีเซ็ต',
      detail: cfg.cognition.proxySafe
        ? 'Proxy-Safe กำลังระงับ prefill อัตโนมัติตอนส่งออกเพื่อป้องกันพร็อกซีกลืนแท็กและกินเนื้อเรื่อง'
        : 'แนะนำให้เปิด Proxy-Safe ในแท็บ Cognition เพื่อกันพร็อกซีตัด prefill ทิ้ง',
    });
  }

  const uiEngine = byId.get('9604605b-7b50-4f86-b34b-1b7f8c55adc4');
  const anyUiMod = [...byId.values()].some((it) => it.enabled && /^pl-mod-(social|news|gc|rev|bank|wear|room_)/.test(it.id));
  if (anyUiMod && uiEngine && !uiEngine.enabled) {
    list.push({
      level: 'warn',
      code: 'UI_ENGINE_OFF',
      title: 'เปิดโมดูล UI แต่ตัวหลัก UI Engine ปิดอยู่',
      detail: 'AI อาจไม่ทราบโครงสร้างแท็กการ์ด แนะนำให้เปิด UI Engine หลัก',
      fixLabel: 'เปิด UI Engine',
      fix: async () => applyMutation(['9604605b-7b50-4f86-b34b-1b7f8c55adc4'], []),
    });
  }

  return list;
}

export function getLastScan() {
  return _lastScan;
}

export function getActiveThinker() {
  if (!_lastScan || !_lastScan.activeThinkers.length) return null;
  return _lastScan.activeThinkers[0];
}

/**
 * Toggle single prompt item with automatic Exclusive Group guard.
 */
export async function togglePromptItem(id, desiredState = null) {
  const scan = _lastScan || (await scanPreset());
  const item = scan.byId.get(id);
  if (!item) return { ok: false, reason: 'ไม่พบรายการในพรีเซ็ต' };

  const next = desiredState === null ? !item.enabled : !!desiredState;
  const on = next ? [id] : [];
  const off = next ? [] : [id];

  // Auto-turn-off siblings in the same exclusive group
  if (next && item.xg) {
    const grp = EXCLUSIVE_GROUPS.find((g) => g.id === item.xg);
    if (grp) {
      for (const sibId of grp.ids) {
        if (sibId !== id && scan.byId.get(sibId)?.enabled) {
          off.push(sibId);
        }
      }
    }
  }

  await applyMutation(on, off);
  return { ok: true, id, enabled: next, autoOff: off.filter((x) => x !== id) };
}

export async function applyMutation(onIds = [], offIds = []) {
  const scan = _lastScan || (await scanPreset());
  // Record undo snapshot
  const undoOn = [];
  const undoOff = [];
  for (const id of onIds) {
    if (scan.byId.has(id) && !scan.byId.get(id).enabled) undoOff.push(id);
  }
  for (const id of offIds) {
    if (scan.byId.has(id) && scan.byId.get(id).enabled) undoOn.push(id);
  }
  if (undoOn.length || undoOff.length) {
    _undoStack.push({ on: undoOn, off: undoOff, ts: Date.now() });
    if (_undoStack.length > 12) _undoStack.shift();
  }

  await updatePresetPrompts(onIds, offIds);
  await scanPreset();
  return true;
}

export function canUndoPlan() {
  return _undoStack.length > 0;
}

export async function undoLastMutation() {
  const snap = _undoStack.pop();
  if (!snap) return false;
  await updatePresetPrompts(snap.on, snap.off);
  await scanPreset();
  return true;
}

/* ── Set Planner (All 14 Built-in Sets + Custom User Sets) ── */
export function getAllSets() {
  const cfg = getConfig();
  const custom = Array.isArray(cfg.sets?.custom) ? cfg.sets.custom : [];
  return [...BUILTIN_SETS, ...custom];
}

export function buildSetPlan(setDef) {
  const scan = _lastScan;
  if (!scan || !scan.ok) return { on: [], off: [], missing: [], set: setDef };

  const desiredOn = new Set(setDef.on || []);
  const desiredOff = new Set(setDef.off || []);

  // For full sets: turn off all currently enabled items not in desiredOn (except untouched utility markers)
  const on = [];
  const off = [];
  const missing = [];

  for (const id of desiredOn) {
    if (!scan.byId.has(id)) {
      missing.push(id);
      continue;
    }
    if (!scan.byId.get(id).enabled) on.push(id);
    // Exclusive group sibling protection for partial sets
    const item = scan.byId.get(id);
    if (item.xg) {
      const grp = EXCLUSIVE_GROUPS.find((g) => g.id === item.xg);
      if (grp) {
        for (const sib of grp.ids) {
          if (sib !== id && !desiredOn.has(sib) && scan.byId.get(sib)?.enabled) {
            desiredOff.add(sib);
          }
        }
      }
    }
  }

  if (setDef.kind === 'full') {
    for (const [id, item] of scan.byId.entries()) {
      if (item.enabled && !desiredOn.has(id)) {
        desiredOff.add(id);
      }
    }
  }

  for (const id of desiredOff) {
    if (scan.byId.has(id) && scan.byId.get(id).enabled && !desiredOn.has(id)) {
      off.push(id);
    }
  }

  return { set: setDef, on, off, missing };
}

export async function commitSetPlan(plan) {
  if (!plan) return false;
  return await applyMutation(plan.on, plan.off);
}

export function captureCurrentAsCustomSet(name, icon = '✨', vibe = '') {
  const scan = _lastScan;
  if (!scan || !scan.ok) return null;
  const on = [...scan.byId.values()].filter((it) => it.enabled).map((it) => it.id);
  const cfg = getConfig();
  if (!cfg.sets) cfg.sets = { custom: [] };
  const entry = {
    id: `c-${Date.now().toString(36)}`,
    kind: 'custom',
    icon: icon || '✨',
    name: String(name || 'ชุดของฉัน').trim(),
    vibe: String(vibe || `บันทึกจาก ${scan.name} (${on.length} รายการ)`).trim(),
    on,
  };
  cfg.sets.custom.push(entry);
  saveConfig();
  return entry;
}

export function deleteCustomSet(id) {
  const cfg = getConfig();
  if (!cfg.sets?.custom) return false;
  const before = cfg.sets.custom.length;
  cfg.sets.custom = cfg.sets.custom.filter((s) => s.id !== id);
  if (cfg.sets.custom.length !== before) {
    saveConfig();
    return true;
  }
  return false;
}
