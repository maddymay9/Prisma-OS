/**
 * PRISMA OS v3.0 — Continuity v2 Engine
 *
 * Fixes all Continuity v2.4.0 pain points:
 *  1. 3-Layer Auto-Anchor Timeline:
 *     - Layer 1 (Zero-Cost): Scans Chat #0..N + Character Card + Active Lorebook/World Info
 *     - Layer 2 (One-Shot AI): Optional 1-click context inference via ST generateRaw()
 *     - Layer 3 (Dual-Era + Era Guard): Automatic ค.ศ. ↔ พ.ศ. normalization & 1-line era anchor
 *  2. Daily Outfit Decay + 📌 Pin Outfit toggle (no more forcing yesterday's outfit!)
 *  3. Scene-Change Transient Clear (clears stale pose/held/placed on location change)
 *  4. Slot Exclusivity Conflict Resolver (eliminates simultaneous held + removed contradictions)
 *  5. Incremental Swipe-Aware State Builder + PrismaState ChatVar & ExtensionPrompt sync
 */

import { CST_PID } from '../core/constants.js';
import {
  getActiveCharacter,
  getActiveLorebookEntries,
  getChat,
  getChatMeta,
  getConfig,
  saveChatMeta,
  setChatVar,
  setExtPrompt,
} from '../core/st-bridge.js';
import { bus, clip, cmpDT, fmtD, fmtT, normTh, parseDT, partOfDay, relLabel } from '../core/utils.js';
import { runDedicatedTask } from './dual-engine.js';

let _state = null;

export function getContinuityState() {
  return _state;
}

/* ── Parse ⚡S block (and fallback [LOC] / [WEAR] tags) ── */
const DELTA_RE = /<!--\s*⚡S([\s\S]*?)-->/g;

function parseDeltaBlock(raw) {
  const out = { t: null, loc: '', chars: [], ev: [], plan: [], done: [] };
  const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (!val) continue;

    if (key === 't' || key === 'time' || key === 'date' || key === 'dt') {
      const parsed = parseDT(val);
      if (parsed) out.t = parsed;
    } else if (key === 'loc' || key === 'place' || key === 'สถานที่') {
      out.loc = val;
    } else if (key === 'ev' || key === 'event' || key === 'เหตุการณ์') {
      out.ev.push(val);
    } else if (key === 'plan' || key === 'นัด') {
      out.plan.push(val);
    } else if (key === 'done' || key === 'จบ') {
      out.done.push(val);
    } else if (key === 'c' || key === 'char' || key === 'ตัวละคร') {
      // Format: Name | pose=... | wear=... | off=... | hold=... | state=... | present=1
      const segs = val.split('|').map((s) => s.trim()).filter(Boolean);
      const name = segs.shift();
      if (!name) continue;
      const cObj = { name, present: true };
      for (const seg of segs) {
        const eq = seg.indexOf('=');
        if (eq < 0) continue;
        const sk = seg.slice(0, eq).trim().toLowerCase();
        const sv = seg.slice(eq + 1).trim();
        if (['pose', 'ท่า'].includes(sk)) cObj.pose = sv;
        else if (['wear', 'ชุด', 'ใส่อยู่'].includes(sk)) cObj.wear = sv;
        else if (['off', 'removed', 'ถอด', 'ถอดแล้ว'].includes(sk)) cObj.off = sv;
        else if (['hold', 'held', 'ถือ'].includes(sk)) cObj.hold = sv;
        else if (['state', 'body', 'สภาพ', 'สภาพกาย'].includes(sk)) cObj.state = sv;
        else if (['present', 'in'].includes(sk)) cObj.present = !/^(0|false|no|ออก)$/i.test(sv);
      }
      out.chars.push(cObj);
    }
  }
  return out;
}

function parseFallbackTags(text) {
  const out = { t: null, loc: '', chars: [] };
  const locM = /\[LOCS?\|([^\]]+)\]/i.exec(text);
  if (locM) {
    const segs = locM[1].split('|').map((s) => s.trim());
    if (segs[0]) out.loc = segs[0];
    for (const seg of segs) {
      const dt = parseDT(seg);
      if (dt) {
        out.t = dt;
        break;
      }
    }
  }
  const wearM = /\[WEAR\|([^\]]+)\]/i.exec(text);
  if (wearM) {
    const segs = wearM[1].split('|').map((s) => s.trim()).filter(Boolean);
    if (segs.length >= 2) {
      out.chars.push({ name: segs[0], wear: segs.slice(1).join(', '), present: true });
    }
  }
  return out;
}

/* ── Slot Exclusivity Conflict Resolver ── */
function splitItems(str) {
  return String(str || '')
    .split(/[,、;\/]/)
    .map((s) => s.trim())
    .filter((s) => s && !/^(ไม่มี|ปกติ|-|—|none)$/i.test(s));
}

function itemRoot(item) {
  // Strip parenthetical placement notes like "(วางบนโต๊ะ)" for semantic matching
  return normTh(String(item || '').replace(/\([^)]*\)/g, ''));
}

function resolveCharacterSlots(charState, incoming) {
  let conflictsFixed = 0;

  if (incoming.wear !== undefined) charState.wear = incoming.wear;
  if (incoming.pose !== undefined) charState.pose = incoming.pose;
  if (incoming.state !== undefined) charState.state = incoming.state;

  const offList = incoming.off !== undefined ? splitItems(incoming.off) : splitItems(charState.off);
  const holdList = incoming.hold !== undefined ? splitItems(incoming.hold) : splitItems(charState.hold);

  // If an item appears in BOTH off (removed/placed) and hold (held), resolve deterministically:
  // - If this turn explicitly mentions `off` with a location note e.g. "(วางบนโต๊ะ)", drop from `hold`.
  // - Otherwise if this turn explicitly sets `hold` and NOT `off`, drop from `off`.
  const offRoots = new Set(offList.map(itemRoot));
  const holdRoots = new Set(holdList.map(itemRoot));

  const cleanOff = [];
  const cleanHold = [];

  for (const it of offList) {
    const r = itemRoot(it);
    const hasPlacement = /\([^)]+\)/.test(it);
    if (holdRoots.has(r) && incoming.hold !== undefined && incoming.off === undefined && !hasPlacement) {
      conflictsFixed++;
      continue;
    }
    cleanOff.push(it);
  }

  const finalOffRoots = new Set(cleanOff.map(itemRoot));
  for (const it of holdList) {
    const r = itemRoot(it);
    if (finalOffRoots.has(r)) {
      conflictsFixed++;
      continue;
    }
    cleanHold.push(it);
  }

  charState.off = cleanOff.join(', ');
  charState.hold = cleanHold.join(', ');

  // Also ensure an item in `off` is not duplicated verbatim in `wear`
  if (cleanOff.length && charState.wear) {
    const wearItems = splitItems(charState.wear);
    const filteredWear = wearItems.filter((w) => {
      const r = itemRoot(w);
      if (finalOffRoots.has(r)) {
        conflictsFixed++;
        return false;
      }
      return true;
    });
    if (filteredWear.length) charState.wear = filteredWear.join(', ');
  }

  return conflictsFixed;
}

/* ── Layer 1: Zero-Cost Auto-Anchor Scanner (Chat + Card + Lorebook) ── */
const ERA_HINTS_RE = /(?:พ\.?\s*ศ\.?\s*\d{4}|ค\.?\s*ศ\.?\s*\d{4}|ยุค\s*[\u0E00-\u0E7F0-9a-zA-Z]{2,20}|ปี\s*(?:19|20|24|25)\d{2}|พระนคร|รัชกาลที่\s*\d+)/i;

export async function autoDiscoverStartAnchor() {
  const candidates = [];

  // 1) Active Character Card (scenario, first_mes, description)
  const ch = getActiveCharacter();
  if (ch) {
    const cardTexts = [
      { src: 'การ์ดตัวละคร (Scenario)', text: ch.scenario || ch.data?.scenario || '' },
      { src: 'การ์ดตัวละคร (First Message)', text: ch.first_mes || ch.data?.first_mes || '' },
      { src: 'การ์ดตัวละคร (Description)', text: ch.description || ch.data?.description || '' },
    ];
    for (const ct of cardTexts) {
      const dt = parseDT(ct.text);
      const eraM = ERA_HINTS_RE.exec(ct.text);
      if (dt) candidates.push({ dt, era: eraM ? eraM[0] : '', source: ct.src, priority: 2 });
    }
  }

  // 2) Active Lorebook / World Info entries
  const lore = await getActiveLorebookEntries();
  for (const entry of lore) {
    const combined = `${entry.comment || ''}\n${entry.content || ''}`;
    const dt = parseDT(combined);
    const eraM = ERA_HINTS_RE.exec(combined);
    if (dt) {
      candidates.push({
        dt,
        era: eraM ? eraM[0] : '',
        source: `Lorebook (${entry.comment || entry.book})`,
        priority: 1,
      });
    }
  }

  // 3) Early chat messages (#0..#15)
  const chat = getChat();
  for (let i = 0; i < Math.min(chat.length, 20); i++) {
    const mes = String(chat[i]?.mes || '');
    const dt = parseDT(mes);
    const eraM = ERA_HINTS_RE.exec(mes);
    if (dt) {
      candidates.push({
        dt,
        era: eraM ? eraM[0] : '',
        source: `แชท #${i}`,
        priority: i === 0 ? 1 : 3,
      });
    }
  }

  if (!candidates.length) return null;

  // Pick earliest chronological date among high-priority anchors
  candidates.sort((a, b) => a.dt.dn - b.dt.dn || a.priority - b.priority);
  const best = candidates[0];
  return {
    dt: best.dt,
    iso: `${best.dt.y}-${String(best.dt.m).padStart(2, '0')}-${String(best.dt.d).padStart(2, '0')}`,
    era: best.era || (best.dt.y < 1990 ? `ค.ศ. ${best.dt.y} (พ.ศ. ${best.dt.y + 543})` : ''),
    source: best.source,
  };
}

/**
 * Layer 2: One-Shot AI Context Inference for chats without explicit start dates.
 */
export async function inferStartDateWithAI() {
  const chat = getChat();
  const ch = getActiveCharacter();
  const lore = await getActiveLorebookEntries();

  const digest = [];
  if (ch) {
    digest.push(`[Character Scenario]: ${clip(ch.scenario || ch.data?.scenario || '', 300)}`);
    digest.push(`[First Message]: ${clip(ch.first_mes || ch.data?.first_mes || '', 350)}`);
  }
  if (lore.length) {
    digest.push(
      `[Lorebook]: ${lore
        .slice(0, 4)
        .map((e) => `${e.comment}: ${clip(e.content, 160)}`)
        .join(' | ')}`
    );
  }
  const sampleMsgs = chat.slice(0, 4).map((m, i) => `#${i}: ${clip(m.mes, 240)}`);
  if (sampleMsgs.length) digest.push(`[Early Chat]:\n${sampleMsgs.join('\n')}`);

  const prompt = `วิเคราะห์บริบทนิยายต่อไปนี้แล้วระบุ "วันเริ่มเรื่อง" และ "ยุคสมัย" ให้แม่นยำที่สุด\nตอบเป็น JSON เท่านั้นในรูปแบบ:\n{"start_date":"YYYY-MM-DD (ค.ศ.)","era":"คำอธิบายยุคสั้นๆ 1 บรรทัด","reason":"เหตุผลสั้นๆ"}\n\n${digest.join('\n')}`;

  const raw = await runDedicatedTask('continuity', prompt, 'You are a precise timeline archivist. Output valid JSON only.');
  const jsonMatch = /\{[\s\S]*\}/.exec(String(raw || ''));
  if (!jsonMatch) throw new Error('โมเดลไม่ได้ตอบกลับเป็น JSON วันที่');
  const parsed = JSON.parse(jsonMatch[0]);
  const dt = parseDT(parsed.start_date || '');
  if (!dt) throw new Error(`ไม่สามารถแปลงวันที่ "${parsed.start_date}" ได้`);

  const meta = getChatMeta();
  if (meta) {
    meta.cst.start = `${dt.y}-${String(dt.m).padStart(2, '0')}-${String(dt.d).padStart(2, '0')}`;
    if (parsed.era) meta.cst.era = String(parsed.era).trim();
    meta.cst.autoDetected = true;
    meta.cst.source = 'AI Context Inference';
    saveChatMeta();
  }
  await rebuildContinuity();
  return { startDate: meta?.cst.start, era: parsed.era, reason: parsed.reason };
}

/* ── Main State Rebuilder ── */
export async function rebuildContinuity() {
  const cfg = getConfig();
  const chat = getChat();
  const meta = getChatMeta();
  const cstMeta = meta?.cst || { start: '', era: '', pinnedWear: {}, pins: [] };

  let startDT = cstMeta.start ? parseDT(cstMeta.start) : null;
  let startSource = cstMeta.start ? (cstMeta.source || 'กำหนดเอง') : '';
  let eraHint = cstMeta.era || '';

  // Layer 1 Auto-Anchor if no start date saved yet
  if (!startDT && cfg.continuity.autoBootstrap) {
    const auto = await autoDiscoverStartAnchor();
    if (auto) {
      startDT = auto.dt;
      startSource = auto.source;
      if (!eraHint && auto.era) eraHint = auto.era;
      if (meta) {
        meta.cst.start = auto.iso;
        meta.cst.source = auto.source;
        if (eraHint) meta.cst.era = eraHint;
        meta.cst.autoDetected = true;
        saveChatMeta();
      }
    }
  }

  let curDT = startDT ? { ...startDT } : null;
  let curLoc = '';
  const chars = new Map();
  const events = [];
  const plans = [];
  let deltaCount = 0;
  let lastDeltaMid = -1;
  let conflictsResolved = 0;
  let decayedOutfitsCount = 0;

  const fallbackStart = Math.max(0, chat.length - 40);
  for (let mid = 0; mid < chat.length; mid++) {
    const m = chat[mid];
    if (!m || m.is_system || !m.mes) continue;
    const text = String(m.mes);

    let foundDelta = false;
    if (text.includes('⚡S')) {
      DELTA_RE.lastIndex = 0;
      let dm;
      while ((dm = DELTA_RE.exec(text)) !== null) {
        foundDelta = true;
        deltaCount++;
        lastDeltaMid = mid;
        const d = parseDeltaBlock(dm[1]);
        applyDelta(d, mid);
      }
    }

    if (!foundDelta && mid >= fallbackStart && text.includes('[')) {
      const fb = parseFallbackTags(text);
      if (fb.t || fb.loc || fb.chars.length) {
        applyDelta({ ...fb, ev: [], plan: [], done: [] }, mid);
      }
    }
  }

  function applyDelta(d, mid) {
    // 1) Time progression
    if (d.t) {
      if (!curDT || !cfg.continuity.rejectBack || cmpDT(d.t, curDT) >= 0) {
        curDT = d.t;
      }
      if (!startDT) {
        startDT = { ...d.t };
        startSource = `บล็อก ⚡S #${mid}`;
      }
    }

    // 2) Scene change transient clear
    const prevLoc = curLoc;
    if (d.loc && d.loc !== curLoc) {
      if (cfg.continuity.sceneTransientClear && prevLoc && normTh(prevLoc) !== normTh(d.loc)) {
        for (const c of chars.values()) {
          c.pose = '';
          c.hold = '';
          c.off = '';
        }
      }
      curLoc = d.loc;
    }

    // 3) Characters + Slot Exclusivity Resolver
    for (const inc of d.chars) {
      const key = normTh(inc.name);
      let c = chars.get(key);
      if (!c) {
        c = {
          name: inc.name,
          present: true,
          pose: '',
          wear: '',
          wearDay: curDT ? curDT.dn : null,
          prevDayWear: '',
          off: '',
          hold: '',
          state: 'ปกติ',
          lastMid: mid,
        };
        chars.set(key, c);
      }
      c.name = inc.name;
      c.present = inc.present;
      c.lastMid = mid;

      if (inc.wear !== undefined && inc.wear) {
        c.wearDay = curDT ? curDT.dn : c.wearDay;
        c.prevDayWear = '';
      }

      if (cfg.continuity.slotConflictResolve) {
        conflictsResolved += resolveCharacterSlots(c, inc);
      } else {
        if (inc.pose !== undefined) c.pose = inc.pose;
        if (inc.wear !== undefined) c.wear = inc.wear;
        if (inc.off !== undefined) c.off = inc.off;
        if (inc.hold !== undefined) c.hold = inc.hold;
        if (inc.state !== undefined) c.state = inc.state;
      }
    }

    // 4) Events & Plans
    for (const ev of d.ev) {
      events.push({ text: ev, dt: curDT ? { ...curDT } : null, mid });
    }
    for (const pl of d.plan) {
      plans.push({ text: pl, dt: curDT ? { ...curDT } : null, mid, done: false });
    }
    for (const dn of d.done) {
      const dnNorm = normTh(dn);
      for (const pl of plans) {
        if (!pl.done && normTh(pl.text).includes(dnNorm.slice(0, 8))) pl.done = true;
      }
    }
  }

  // Apply Daily Outfit Decay for unpinned outfits across day boundaries
  const pinnedWear = cstMeta.pinnedWear || {};
  const charList = [...chars.values()].map((c) => {
    const isPinned = !!pinnedWear[c.name];
    let wearDecayed = false;
    let displayWear = c.wear;
    let prevWearRef = '';

    if (
      cfg.continuity.dailyOutfitDecay &&
      !isPinned &&
      curDT &&
      c.wearDay != null &&
      curDT.dn > c.wearDay &&
      c.wear
    ) {
      wearDecayed = true;
      decayedOutfitsCount++;
      prevWearRef = c.wear;
      displayWear = 'วันใหม่ — เปลี่ยนชุดตามบริบทได้อิสระ';
    }

    return {
      ...c,
      isPinned,
      wearDecayed,
      displayWear,
      prevWearRef,
    };
  });

  // Compute Story Day number (1-indexed from startDT)
  const storyDay = startDT && curDT ? Math.max(1, curDT.dn - startDT.dn + 1) : 1;

  // Auto era label if still blank
  if (!eraHint && curDT && curDT.y < 1995) {
    eraHint = `ค.ศ. ${curDT.y} (พ.ศ. ${curDT.y + 543}) — รักษาความสมจริงของยุคสมัย ห้ามใส่วัตถุ/เทคโนโลยี/ศัพท์สมัยใหม่`;
  }

  _state = {
    now: curDT,
    start: startDT,
    startSource,
    storyDay,
    loc: curLoc || 'ไม่ระบุสถานที่',
    era: eraHint,
    chars: charList,
    events: events.slice(-(cfg.continuity.events || 12)),
    plans: plans.filter((p) => !p.done).slice(-(cfg.continuity.plans || 6)),
    deltaCount,
    lastDeltaMid,
    conflictsResolved,
    decayedOutfitsCount,
    yearFmt: cfg.continuity.yearFmt || 'auto',
  };

  syncContinuityPrompt();
  bus.emit('continuity-updated', _state);
  return _state;
}

export function renderContinuityPrompt(st = _state) {
  if (!st) return '';
  const cfg = getConfig();
  const lines = ['[PRISMA CONTINUITY SNAPSHOT]'];
  if (st.now) {
    const pod = partOfDay(st.now.hh);
    lines.push(
      `เวลาปัจจุบัน: ${fmtD(st.now, true, st.yearFmt)}${st.now.hh != null ? ` · ${fmtT(st.now)} (${pod})` : ''} · วันที่ ${st.storyDay} ของเรื่อง`
    );
  }
  if (st.loc) lines.push(`สถานที่: ${st.loc}`);
  if (cfg.continuity.eraGuard && st.era) {
    lines.push(`ยุคสมัย (Era Guard): ${st.era}`);
  }

  if (st.chars.length) {
    lines.push('สถานะตัวละครในฉาก:');
    for (const c of st.chars) {
      const segs = [c.name];
      if (c.pose) segs.push(`ท่า:${c.pose}`);
      if (c.wearDecayed) {
        segs.push(`ชุด:วันใหม่-เปลี่ยนชุดตามบริบทได้อิสระ (วันก่อน: ${c.prevWearRef})`);
      } else if (c.wear) {
        segs.push(`ชุด:${c.wear}${c.isPinned ? ' [ล็อกชุด]' : ''}`);
      }
      if (c.off) segs.push(`ถอดวาง:${c.off}`);
      if (c.hold) segs.push(`ถือ:${c.hold}`);
      if (c.state && c.state !== 'ปกติ') segs.push(`สภาพ:${c.state}`);
      lines.push(`- ${segs.join(' | ')}`);
    }
  }

  if (st.events.length) {
    lines.push('เหตุการณ์ล่าสุด:');
    for (const ev of st.events.slice(-6)) {
      lines.push(`- [${relLabel(ev.dt, st.now)}] ${ev.text}`);
    }
  }

  if (st.plans.length) {
    lines.push('นัดหมาย/แผนที่ยังค้าง:');
    for (const pl of st.plans) {
      lines.push(`- ${pl.text}`);
    }
  }

  lines.push('หมายเหตุ: หากขึ้นวันใหม่และชุดไม่ได้ [ล็อกชุด] ให้ตัวละครเปลี่ยนชุดใหม่ให้เข้ากับกิจกรรมและยุคสมัยได้อย่างเป็นธรรมชาติ');
  return lines.join('\n');
}

let _lastSyncedPrompt = null;

export function syncContinuityPrompt() {
  const cfg = getConfig();
  if (!cfg.continuity.on || !cfg.continuity.inject || !_state) {
    if (_lastSyncedPrompt !== '') {
      _lastSyncedPrompt = '';
      setChatVar('PrismaState', '');
      setExtPrompt(CST_PID, '', 1, 1, false, 0);
    }
    return;
  }
  const rendered = renderContinuityPrompt(_state);
  if (rendered === _lastSyncedPrompt) return;
  _lastSyncedPrompt = rendered;
  setChatVar('PrismaState', rendered);
  setExtPrompt(CST_PID, rendered, 1, 1, false, 0);
}

/* ── User Mutators ── */
export async function setManualStartDate(rawDateStr) {
  const meta = getChatMeta();
  if (!meta) return false;
  const val = String(rawDateStr || '').trim();
  if (!val) {
    meta.cst.start = '';
    meta.cst.source = '';
    meta.cst.autoDetected = false;
  } else {
    const dt = parseDT(val);
    if (!dt) return false;
    meta.cst.start = `${dt.y}-${String(dt.m).padStart(2, '0')}-${String(dt.d).padStart(2, '0')}`;
    meta.cst.source = 'กำหนดเอง';
    meta.cst.autoDetected = false;
  }
  saveChatMeta();
  await rebuildContinuity();
  return true;
}

export async function setManualEra(eraText) {
  const meta = getChatMeta();
  if (!meta) return false;
  meta.cst.era = String(eraText || '').trim();
  saveChatMeta();
  await rebuildContinuity();
  return true;
}

export async function togglePinWear(charName) {
  const meta = getChatMeta();
  if (!meta || !charName) return false;
  meta.cst.pinnedWear[charName] = !meta.cst.pinnedWear[charName];
  saveChatMeta();
  await rebuildContinuity();
  return !!meta.cst.pinnedWear[charName];
}
