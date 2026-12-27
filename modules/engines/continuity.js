/**
 * PRISMA OS v3.2 — Continuity v2.2 Engine
 *
 * Full native support for PRISMA LUMINARY ⚡S & ⚡L (Story Ledger) syntax:
 *  - Parses official ⚡S blocks (`@ YYYY-MM-DD HH:MM | place | cast:`, `# Name | ใส่: ... | ถอด: ... | ท่า: ... | ที่: ... | ถือ: ... | กาย: ...`, `+`, `>`, `~`)
 *    as well as legacy `t:` / `loc:` / `c: Name | wear=...` blocks & ⚡L Ledger (`T: ... | D{n}`, `P:`, `C:`).
 *  - Detects Thai & English narrative time-skips (`วันรุ่งขึ้น`, `ผ่านไปแล้ว 3 วัน`, `สามสัปดาห์ต่อมา`, etc.)
 *    to advance Story Day accurately even on turns without ⚡S.
 *  - 3-Layer Auto-Anchor Timeline:
 *     1. Zero-Cost Scanner (Ledgers ⚡L + ⚡S + [LOC] + Character Card + Lorebook + Early Chat)
 *     2. Deep Chronological AI Start-Date Inference (reads real chat beginning, ledgers, time-skips & latest turns)
 *     3. Dual-Era (ค.ศ. ↔ พ.ศ.) + Era Guard + Daily Outfit Decay + 📌 Pin Outfit + Slot Exclusivity Resolver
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
import { bus, clip, cmpDT, fmtD, fmtT, fromDnum, normTh, parseDT, partOfDay, relLabel } from '../core/utils.js';
import { runDedicatedTask } from './dual-engine.js';

let _state = null;

export function getContinuityState() {
  return _state;
}

/* ── Strip CoT & hidden blocks when scanning pure story prose ── */
function stripCotForProse(text) {
  return String(text || '')
    .replace(/<(prisma_cot|prisma_plan|think|thinking)>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--\s*⚡[SL][\s\S]*?-->/g, '')
    .trim();
}

/* ── Thai & English Narrative Time-Skip Parser ── */
const THAI_NUM_WORDS = {
  'หนึ่ง': 1, 'เอ็ด': 1, 'สอง': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5,
  'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9, 'สิบ': 10,
  'สิบเอ็ด': 11, 'สิบสอง': 12, 'สองสาม': 2, 'ไม่กี่': 3,
  'one': 1, 'a': 1, 'an': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'few': 3, 'several': 4,
};

function parseThaiNumber(token) {
  if (!token) return null;
  const cleaned = String(token)
    .trim()
    .toLowerCase()
    .replace(/[๐-๙]/g, (ch) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(ch)));
  if (/^\d+$/.test(cleaned)) return Math.min(365, Math.max(1, parseInt(cleaned, 10)));
  if (THAI_NUM_WORDS[cleaned] != null) return THAI_NUM_WORDS[cleaned];
  return null;
}

const NUM_PAT = '(\\d+|[๐-๙]+|สิบเอ็ด|สิบสอง|สองสาม|ไม่กี่|หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|one|two|three|four|five|six|seven|eight|nine|ten|few|several|a|an)';

const TIMESKIP_RULES = [
  { re: new RegExp(`(?:ผ่านไป(?:แล้ว)?|เวลาผ่านไป|ล่วงเลยไป|อีก)\\s*${NUM_PAT}\\s*เดือน`, 'i'), mult: 30 },
  { re: new RegExp(`${NUM_PAT}\\s*เดือน(?:ต่อมา|ถัดมา|ให้หลัง|ผ่านไป)`, 'i'), mult: 30 },
  { re: new RegExp(`${NUM_PAT}\\s*months?\\s*later`, 'i'), mult: 30 },
  { re: new RegExp(`(?:ผ่านไป(?:แล้ว)?|เวลาผ่านไป|ล่วงเลยไป|อีก)\\s*${NUM_PAT}\\s*(?:สัปดาห์|อาทิตย์)`, 'i'), mult: 7 },
  { re: new RegExp(`${NUM_PAT}\\s*(?:สัปดาห์|อาทิตย์)(?:ต่อมา|ถัดมา|ให้หลัง|ผ่านไป)`, 'i'), mult: 7 },
  { re: new RegExp(`${NUM_PAT}\\s*weeks?\\s*later`, 'i'), mult: 7 },
  { re: new RegExp(`(?:ผ่านไป(?:แล้ว)?|เวลาผ่านไป|ล่วงเลยไป|อีก)\\s*${NUM_PAT}\\s*วัน`, 'i'), mult: 1 },
  { re: new RegExp(`${NUM_PAT}\\s*วัน(?:ต่อมา|ถัดมา|ให้หลัง|ผ่านไป)`, 'i'), mult: 1 },
  { re: new RegExp(`${NUM_PAT}\\s*days?\\s*later`, 'i'), mult: 1 },
  { re: /(?:เช้าวันรุ่งขึ้น|วันรุ่งขึ้น|เช้าวันถัดมา|วันถัดมา|เช้าวันใหม่|คืนถัดมา|the\s+next\s+(?:morning|day)|following\s+(?:morning|day))/i, fixed: 1 },
];

export function detectNarrativeTimeSkip(rawText) {
  const prose = stripCotForProse(rawText);
  if (!prose) return null;
  for (const rule of TIMESKIP_RULES) {
    const m = rule.re.exec(prose);
    if (!m) continue;
    const days = rule.fixed != null ? rule.fixed : (parseThaiNumber(m[1]) || 0) * rule.mult;
    if (days > 0) {
      const start = Math.max(0, m.index - 28);
      const end = Math.min(prose.length, m.index + m[0].length + 40);
      return { days, match: m[0], excerpt: clip(prose.slice(start, end), 90) };
    }
  }
  return null;
}

function advanceDT(dt, addDays) {
  if (!dt || !addDays) return dt;
  const nextDn = dt.dn + addDays;
  const cal = fromDnum(nextDn);
  return {
    ...dt,
    y: cal.y,
    m: cal.m,
    d: cal.d,
    dn: nextDn,
    hh: dt.hh != null ? 8 : null,
    mm: dt.hh != null ? 0 : null,
    tm: dt.hh != null ? 480 : null,
  };
}

/* ── Parse ⚡S block (Official PRISMA LUMINARY `@ / # / + / > / ~` + Legacy `t: / loc: / c:`) ── */
const DELTA_RE = /<!--\s*⚡S([\s\S]*?)-->/g;
const LEDGER_RE = /<!--\s*⚡L([\s\S]*?)-->/g;

function cleanFieldVal(v) {
  const s = String(v || '').trim();
  if (!s || /^(-|—|ไม่มี|none|n\/a)$/i.test(s)) return '';
  return s;
}

function parseCharSegments(nameRaw, segs) {
  const name = String(nameRaw || '').replace(/^#+\s*/, '').trim();
  if (!name) return null;
  const cObj = { name, present: true };

  for (const seg of segs) {
    // Support BOTH `ใส่: ...` (official PRISMA LUMINARY) AND `wear=...` (legacy/alt)
    const kvMatch = /^([^:=|]+?)\s*[:=]\s*([\s\S]+)$/.exec(seg);
    if (!kvMatch) continue;
    const sk = kvMatch[1].trim().toLowerCase();
    const sv = kvMatch[2].trim();

    if (['ใส่', 'ใส่อยู่', 'ชุด', 'แต่งกาย', 'wear', 'outfit', 'clothes'].includes(sk)) {
      cObj.wear = cleanFieldVal(sv);
    } else if (['ถอด', 'ถอดแล้ว', 'ถอดวาง', 'off', 'removed'].includes(sk)) {
      cObj.off = cleanFieldVal(sv);
    } else if (['ท่า', 'ท่าทาง', 'อิริยาบถ', 'pose', 'posture'].includes(sk)) {
      cObj.pose = cleanFieldVal(sv);
    } else if (['ที่', 'ตำแหน่ง', 'จุด', 'spot', 'pos', 'position', 'loc'].includes(sk)) {
      cObj.spot = cleanFieldVal(sv);
    } else if (['ถือ', 'ถืออยู่', 'ในมือ', 'hold', 'held', 'holding'].includes(sk)) {
      cObj.hold = cleanFieldVal(sv);
    } else if (['กาย', 'สภาพ', 'สภาพกาย', 'ร่างกาย', 'state', 'body', 'cond', 'condition'].includes(sk)) {
      cObj.state = cleanFieldVal(sv) || 'ปกติ';
    } else if (['present', 'in', 'อยู่ในฉาก'].includes(sk)) {
      cObj.present = !/^(0|false|no|ออก|ไม่อยู่)$/i.test(sv);
    }
  }
  return cObj;
}

export function parseDeltaBlock(raw) {
  const out = { t: null, loc: '', cast: null, chars: [], ev: [], plan: [], done: [] };
  const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    // 1) Official PRISMA LUMINARY `@ YYYY-MM-DD HH:MM | place | cast: a, b`
    if (line.startsWith('@')) {
      const body = line.slice(1).trim();
      const segs = body.split('|').map((s) => s.trim()).filter(Boolean);
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const castM = /^(?:cast|คนในฉาก|ผู้ร่วมฉาก|ตัวละคร)\s*[:=]\s*(.+)$/i.exec(seg);
        if (castM) {
          out.cast = castM[1].split(/[,、;\/]/).map((s) => s.trim()).filter(Boolean);
          continue;
        }
        if (!out.t) {
          const dt = parseDT(seg);
          if (dt) {
            out.t = dt;
            // If segment had trailing place text after date/time (rare), keep pure date
            continue;
          }
        }
        if (!out.loc) {
          out.loc = seg.replace(/^(?:place|loc|สถานที่)\s*[:=]\s*/i, '').trim();
        }
      }
      continue;
    }

    // 2) Official PRISMA LUMINARY `# Name | ใส่: ... | ถอด: ... | ท่า: ... | ที่: ... | ถือ: ... | กาย: ...`
    if (line.startsWith('#')) {
      const segs = line.slice(1).split('|').map((s) => s.trim()).filter(Boolean);
      const name = segs.shift();
      const cObj = parseCharSegments(name, segs);
      if (cObj) out.chars.push(cObj);
      continue;
    }

    // 3) Official PRISMA LUMINARY `+ YYYY-MM-DD HH:MM | notable event`
    if (line.startsWith('+')) {
      const body = line.slice(1).trim();
      const pipe = body.indexOf('|');
      if (pipe > 0) {
        const maybeDt = parseDT(body.slice(0, pipe).trim());
        const evText = body.slice(pipe + 1).trim();
        if (evText) out.ev.push({ dt: maybeDt, text: evText });
      } else if (body) {
        out.ev.push({ dt: null, text: body });
      }
      continue;
    }

    // 4) Official PRISMA LUMINARY `> YYYY-MM-DD HH:MM | future appointment`
    if (line.startsWith('>')) {
      const body = line.slice(1).trim();
      const pipe = body.indexOf('|');
      if (pipe > 0) {
        const maybeDt = parseDT(body.slice(0, pipe).trim());
        const plText = body.slice(pipe + 1).trim();
        if (plText) out.plan.push({ dt: maybeDt, text: plText });
      } else if (body) {
        out.plan.push({ dt: null, text: body });
      }
      continue;
    }

    // 5) Official PRISMA LUMINARY `~ done or cancelled appointment`
    if (line.startsWith('~')) {
      const body = line.slice(1).trim();
      if (body) out.done.push(body);
      continue;
    }

    // 6) Legacy / Alternate `key: value` format (`t:`, `loc:`, `c:`, `ev:`, `plan:`, `done:`)
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (!val) continue;

    if (key === 't' || key === 'time' || key === 'date' || key === 'dt') {
      const parsed = parseDT(val);
      if (parsed) out.t = parsed;
    } else if (key === 'loc' || key === 'place' || key === 'สถานที่' || key === 'p') {
      out.loc = val;
    } else if (key === 'cast') {
      out.cast = val.split(/[,、;\/]/).map((s) => s.trim()).filter(Boolean);
    } else if (key === 'ev' || key === 'event' || key === 'เหตุการณ์') {
      out.ev.push({ dt: null, text: val });
    } else if (key === 'plan' || key === 'นัด') {
      out.plan.push({ dt: null, text: val });
    } else if (key === 'done' || key === 'จบ') {
      out.done.push(val);
    } else if (key === 'c' || key === 'char' || key === 'ตัวละคร') {
      const segs = val.split('|').map((s) => s.trim()).filter(Boolean);
      const name = segs.shift();
      const cObj = parseCharSegments(name, segs);
      if (cObj) out.chars.push(cObj);
    }
  }
  return out;
}

/* ── Parse ⚡L (PRISMA LUMINARY Compact Story Ledger) ── */
export function parseLedgerBlock(raw) {
  const out = { t: null, storyDay: null, loc: '', chars: [], log: '' };
  const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const m = /^([A-Za-zก-๙Δ]+)\s*:\s*([\s\S]+)$/.exec(line);
    if (!m) continue;
    const k = m[1].toUpperCase();
    const v = m[2].trim();

    if (k === 'T') {
      const dt = parseDT(v);
      if (dt) out.t = dt;
      const dMatch = /\bD(\d{1,4})\b/i.exec(v) || /วันที่\s*(\d{1,4})/.exec(v);
      if (dMatch) out.storyDay = parseInt(dMatch[1], 10);
    } else if (k === 'P') {
      out.loc = v;
    } else if (k === 'C') {
      const entries = v.split(';').map((s) => s.trim()).filter(Boolean);
      for (const ent of entries) {
        const segs = ent.split('|').map((s) => s.trim()).filter(Boolean);
        if (segs[0]) {
          out.chars.push({
            name: segs[0],
            present: true,
            state: segs[1] || undefined,
            hold: segs[2] || undefined,
          });
        }
      }
    } else if (k === 'LOG') {
      out.log = v;
    }
  }
  return out;
}

function parseFallbackTags(text) {
  const out = { t: null, loc: '', cast: null, chars: [], ev: [], plan: [], done: [] };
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
  return normTh(String(item || '').replace(/\([^)]*\)/g, ''));
}

function resolveCharacterSlots(charState, incoming) {
  let conflictsFixed = 0;

  if (incoming.wear !== undefined) charState.wear = incoming.wear;
  if (incoming.pose !== undefined) charState.pose = incoming.pose;
  if (incoming.spot !== undefined) charState.spot = incoming.spot;
  if (incoming.state !== undefined) charState.state = incoming.state;

  const offList = incoming.off !== undefined ? splitItems(incoming.off) : splitItems(charState.off);
  const holdList = incoming.hold !== undefined ? splitItems(incoming.hold) : splitItems(charState.hold);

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

/* ── Layer 1: Zero-Cost Auto-Anchor Scanner (Ledgers ⚡L + ⚡S + [LOC] + Chat + Card + Lorebook) ── */
const ERA_HINTS_RE = /(?:พ\.?\s*ศ\.?\s*\d{4}|ค\.?\s*ศ\.?\s*\d{4}|ยุค\s*[\u0E00-\u0E7F0-9a-zA-Z]{2,20}|ปี\s*(?:19|20|24|25)\d{2}|พระนคร|รัชกาลที่\s*\d+)/i;

export async function autoDiscoverStartAnchor() {
  const candidates = [];

  // 1) Scan Chat from turn #0 for explicit ⚡L Ledger (with D{n} back-calculation!) and ⚡S blocks
  const chat = getChat();
  for (let i = 0; i < chat.length; i++) {
    const mes = String(chat[i]?.mes || '');
    if (!mes) continue;

    if (mes.includes('⚡L')) {
      LEDGER_RE.lastIndex = 0;
      const lm = LEDGER_RE.exec(mes);
      if (lm) {
        const lg = parseLedgerBlock(lm[1]);
        if (lg.t) {
          let dt = lg.t;
          let src = `Ledger ⚡L (#${i})`;
          if (lg.storyDay && lg.storyDay > 1) {
            const backDn = lg.t.dn - (lg.storyDay - 1);
            const cal = fromDnum(backDn);
            dt = { ...lg.t, y: cal.y, m: cal.m, d: cal.d, dn: backDn };
            src = `Ledger ⚡L (#${i} · ย้อนจาก D${lg.storyDay})`;
          }
          candidates.push({ dt, era: '', source: src, priority: 0 });
        }
      }
    }

    if (mes.includes('⚡S')) {
      DELTA_RE.lastIndex = 0;
      const dm = DELTA_RE.exec(mes);
      if (dm) {
        const d = parseDeltaBlock(dm[1]);
        if (d.t) {
          candidates.push({ dt: d.t, era: '', source: `บล็อก ⚡S (#${i})`, priority: i <= 3 ? 0 : 1 });
        }
      }
    }

    // Early chat text & [LOC] tags (#0..#24)
    if (i < 25) {
      const dt = parseDT(stripCotForProse(mes));
      const eraM = ERA_HINTS_RE.exec(mes);
      if (dt) {
        candidates.push({
          dt,
          era: eraM ? eraM[0] : '',
          source: `แชท #${i}`,
          priority: i <= 1 ? 1 : 3,
        });
      }
    }
  }

  // 2) Active Character Card (scenario, first_mes, description)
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

  // 3) Active Lorebook / World Info entries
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
        priority: 2,
      });
    }
  }

  if (!candidates.length) return null;

  // Prefer explicit Ledger / ⚡S earliest chronological date
  candidates.sort((a, b) => a.priority - b.priority || a.dt.dn - b.dt.dn);
  const best = candidates[0];
  return {
    dt: best.dt,
    iso: `${best.dt.y}-${String(best.dt.m).padStart(2, '0')}-${String(best.dt.d).padStart(2, '0')}`,
    era: best.era || (best.dt.y < 1990 ? `ค.ศ. ${best.dt.y} (พ.ศ. ${best.dt.y + 543})` : ''),
    source: best.source,
  };
}

/**
 * Layer 2: Deep Chronological AI Start-Date Inference.
 * Actually reads real chat turns (beginning + all Ledgers/⚡S + all narrative time-skips + latest turns + Card + Lorebook)
 * so AI never hallucinates a disconnected start date!
 */
export async function inferStartDateWithAI() {
  const chat = getChat();
  const ch = getActiveCharacter();
  const lore = await getActiveLorebookEntries();

  const digest = [];
  digest.push(`[Total Chat Messages]: ${chat.length}`);

  if (ch) {
    const sc = clip(ch.scenario || ch.data?.scenario || '', 360);
    const fm = clip(ch.first_mes || ch.data?.first_mes || '', 450);
    const desc = clip(ch.description || ch.data?.description || '', 260);
    if (sc) digest.push(`[Character Scenario]: ${sc}`);
    if (fm) digest.push(`[Character First Message]: ${fm}`);
    if (desc) digest.push(`[Character Description]: ${desc}`);
  }

  if (lore.length) {
    const timeLore = lore.filter((e) =>
      /(?:ปี|ยุค|พ\.ศ|ค\.ศ|วัน|เดือน|timeline|date|era|calendar|history|19\d\d|20\d\d|24\d\d|25\d\d)/i.test(
        `${e.comment} ${e.content}`
      )
    );
    const chosenLore = (timeLore.length ? timeLore : lore).slice(0, 5);
    digest.push(
      `[Lorebook]:\n${chosenLore.map((e) => `- ${e.comment || e.book}: ${clip(e.content, 200)}`).join('\n')}`
    );
  }

  // Extract ALL Ledger (⚡L), State (⚡S), [LOC], explicit date mentions, and narrative time-skips across the ENTIRE chat!
  const anchors = [];
  const skipNotes = [];
  let totalSkipDays = 0;

  for (let i = 0; i < chat.length; i++) {
    const m = chat[i];
    if (!m || m.is_system || !m.mes) continue;
    const raw = String(m.mes);

    if (raw.includes('⚡L')) {
      LEDGER_RE.lastIndex = 0;
      const lm = LEDGER_RE.exec(raw);
      if (lm) {
        const firstLines = lm[1].trim().split('\n').slice(0, 3).join(' | ');
        anchors.push(`#${i} [⚡L Ledger]: ${clip(firstLines, 160)}`);
      }
    }
    if (raw.includes('⚡S')) {
      DELTA_RE.lastIndex = 0;
      const dm = DELTA_RE.exec(raw);
      if (dm) {
        const atLine = dm[1].trim().split('\n').find((l) => l.trim().startsWith('@') || /^(?:t|date|time)\s*:/i.test(l.trim()));
        if (atLine) anchors.push(`#${i} [⚡S State]: ${clip(atLine.trim(), 140)}`);
      }
    }
    const locM = /\[LOCS?\|([^\]]+)\]/i.exec(raw);
    if (locM) {
      anchors.push(`#${i} [LOC]: ${clip(locM[1], 120)}`);
    }

    const skip = detectNarrativeTimeSkip(raw);
    if (skip) {
      totalSkipDays += skip.days;
      skipNotes.push(`#${i} (+${skip.days} วัน): "${skip.excerpt}"`);
    }
  }

  if (anchors.length) {
    const pickedAnchors =
      anchors.length <= 12
        ? anchors
        : [...anchors.slice(0, 7), '... (ช่วงกลางแชท) ...', ...anchors.slice(-5)];
    digest.push(`[Chronological Ledgers & State Blocks Found in Chat (${anchors.length} total)]:\n${pickedAnchors.join('\n')}`);
  }

  // First 6 real messages (CoT stripped so story prose & dates aren't wasted on thinking text!)
  const earlyMsgs = [];
  for (let i = 0; i < Math.min(chat.length, 6); i++) {
    const m = chat[i];
    if (!m || m.is_system || !m.mes) continue;
    const who = m.is_user ? 'User' : (m.name || 'Char');
    earlyMsgs.push(`#${i} (${who}): ${clip(stripCotForProse(m.mes), 520)}`);
  }
  if (earlyMsgs.length) {
    digest.push(`[Opening Chat Turns (#0..#${Math.min(chat.length - 1, 5)})]:\n${earlyMsgs.join('\n')}`);
  }

  if (skipNotes.length) {
    digest.push(
      `[Narrative Time-Skips Detected Across Chat (รวมประมาณ +${totalSkipDays} วัน)]:\n${skipNotes.slice(0, 18).join('\n')}`
    );
  }

  // Latest 3 messages (if chat is longer than 6) so AI can see current date & cross-check
  if (chat.length > 6) {
    const recentMsgs = [];
    for (let i = Math.max(6, chat.length - 3); i < chat.length; i++) {
      const m = chat[i];
      if (!m || m.is_system || !m.mes) continue;
      const who = m.is_user ? 'User' : (m.name || 'Char');
      recentMsgs.push(`#${i} (${who}): ${clip(stripCotForProse(m.mes), 420)}`);
    }
    if (recentMsgs.length) {
      digest.push(`[Latest Chat Turns]:\n${recentMsgs.join('\n')}`);
    }
  }

  const prompt = `คุณคือนักจดหมายเหตุไทม์ไลน์นิยาย (Timeline Archivist) อ่านหลักฐานจากแชทจริงด้านล่างให้ครบทุกส่วนแล้วคำนวณ "วันเริ่มต้นเรื่อง (Turn #0 / Day 1)" และ "ยุคสมัย" ให้แม่นยำที่สุด

กติกาสำคัญ (ห้ามเดามั่ว):
1. หากมี Ledger (⚡L), บล็อก ⚡S หรือ [LOC] ระบุวันที่จริงในแชท ให้ยึดตามหลักฐานนั้นเป็นอันดับแรก! (ถ้าเจอ D{N} เช่น D4 ให้ลบย้อนกลับ N-1 วันเพื่อหาวันเริ่มต้น D1)
2. หากต้นเรื่องไม่ได้บอกวันชัดเจนแต่ตอนท้ายแชทระบุวันที่ไว้ ให้คำนวณย้อนกลับโดยอ้างอิงจาก Time-Skips ที่เกิดขึ้นจริงในแชท (เช่น วันรุ่งขึ้น, ผ่านไป 3 วัน, สามสัปดาห์ต่อมา)
3. หากทั้งแชทเป็นโลกสมมติ/พีเรียดที่ไม่ระบุวันที่ตรงๆ ให้วิเคราะห์จากยุคสมัย ฤดูกาล และบริบทจริงในเนื้อเรื่องแล้วกำหนดวันเริ่มที่สอดคล้องที่สุด
4. ตอบเป็น JSON เท่านั้น ห้ามใส่คำอธิบายนอก JSON:
{"start_date":"YYYY-MM-DD (ค.ศ.)","current_date":"YYYY-MM-DD หรือว่าง","elapsed_days":1,"era":"คำอธิบายยุคสมัย 1 บรรทัด","evidence":"อ้างอิงเลขข้อความ #... หรือ Ledger ที่ใช้วิเคราะห์","reason":"สรุปเหตุผลสั้นๆ ภาษาไทย"}

${digest.join('\n\n')}`;

  const raw = await runDedicatedTask(
    'continuity',
    prompt,
    'You are a strict, evidence-based timeline archivist. Ground dates strictly in the provided chat messages, ledgers, and time-skips. Output valid JSON only.'
  );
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
    meta.cst.source = parsed.evidence
      ? `AI อ่านแชท (${clip(parsed.evidence, 42)})`
      : 'AI อ่านแชท & Ledger';
    meta.cst.aiReason = String(parsed.reason || '').trim();
    saveChatMeta();
  }
  await rebuildContinuity();
  return {
    startDate: meta?.cst.start,
    currentDate: parsed.current_date || '',
    era: parsed.era,
    evidence: parsed.evidence || '',
    reason: parsed.reason || '',
  };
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
  const timeSkips = [];
  let deltaCount = 0;
  let ledgerCount = 0;
  let lastDeltaMid = -1;
  let conflictsResolved = 0;
  let decayedOutfitsCount = 0;

  const fallbackStart = Math.max(0, chat.length - 40);
  for (let mid = 0; mid < chat.length; mid++) {
    const m = chat[mid];
    if (!m || m.is_system || !m.mes) continue;
    const text = String(m.mes);

    let foundDelta = false;
    let hadExplicitDate = false;

    // 1) Official ⚡S State Blocks
    if (text.includes('⚡S')) {
      DELTA_RE.lastIndex = 0;
      let dm;
      while ((dm = DELTA_RE.exec(text)) !== null) {
        foundDelta = true;
        deltaCount++;
        lastDeltaMid = mid;
        const d = parseDeltaBlock(dm[1]);
        if (d.t) hadExplicitDate = true;
        applyDelta(d, mid);
      }
      // Fallback: bare ⚡S block without HTML comments (in case proxy/regex stripped <!-- -->)
      if (!foundDelta) {
        const bareM = /⚡S\s*\n([\s\S]+?)(?:\n\s*\n|$)/.exec(text);
        if (bareM) {
          foundDelta = true;
          deltaCount++;
          lastDeltaMid = mid;
          const d = parseDeltaBlock(bareM[1]);
          if (d.t) hadExplicitDate = true;
          applyDelta(d, mid);
        }
      }
    }

    // 2) Official ⚡L Story Ledger (supplies date/place/cast when ⚡S isn't present on that turn)
    if (text.includes('⚡L')) {
      LEDGER_RE.lastIndex = 0;
      const lm = LEDGER_RE.exec(text);
      if (lm) {
        ledgerCount++;
        const lg = parseLedgerBlock(lm[1]);
        if (lg.t && !startDT && lg.storyDay && lg.storyDay > 1) {
          const backDn = lg.t.dn - (lg.storyDay - 1);
          const cal = fromDnum(backDn);
          startDT = { ...lg.t, y: cal.y, m: cal.m, d: cal.d, dn: backDn };
          startSource = `Ledger ⚡L (#${mid} · D${lg.storyDay})`;
        }
        if (!foundDelta && (lg.t || lg.loc || lg.chars.length)) {
          if (lg.t) hadExplicitDate = true;
          applyDelta({ t: lg.t, loc: lg.loc, cast: null, chars: lg.chars, ev: [], plan: [], done: [] }, mid);
        }
      }
    }

    // 3) Fallback [LOC] / [WEAR] tags
    if (!foundDelta && mid >= fallbackStart && text.includes('[')) {
      const fb = parseFallbackTags(text);
      if (fb.t || fb.loc || fb.chars.length) {
        if (fb.t) hadExplicitDate = true;
        applyDelta(fb, mid);
      }
    }

    // 4) Narrative time-skip detection when turn had NO explicit date in ⚡S / ⚡L / [LOC]
    if (!hadExplicitDate && !m.is_user) {
      const skip = detectNarrativeTimeSkip(text);
      if (skip) {
        timeSkips.push({ mid, days: skip.days, match: skip.match, excerpt: skip.excerpt });
        if (curDT) {
          curDT = advanceDT(curDT, skip.days);
        }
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
          c.spot = '';
          c.hold = '';
          c.off = '';
        }
      }
      curLoc = d.loc;
    }

    // 3) Cast presence sync (when `@ ... | cast: a, b` is specified)
    if (Array.isArray(d.cast) && d.cast.length) {
      const castNorms = new Set(d.cast.map((n) => normTh(n)));
      for (const [k, c] of chars.entries()) {
        c.present = castNorms.has(k) || [...castNorms].some((cn) => cn && (k.includes(cn) || cn.includes(k)));
      }
    }

    // 4) Characters + Slot Exclusivity Resolver
    for (const inc of d.chars) {
      const key = normTh(inc.name);
      if (!key) continue;
      let c = chars.get(key);
      if (!c) {
        c = {
          name: inc.name,
          present: true,
          pose: '',
          spot: '',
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
      if (inc.present !== undefined) c.present = inc.present;
      c.lastMid = mid;

      if (inc.wear !== undefined && inc.wear) {
        c.wearDay = curDT ? curDT.dn : c.wearDay;
        c.prevDayWear = '';
      }

      if (cfg.continuity.slotConflictResolve) {
        conflictsResolved += resolveCharacterSlots(c, inc);
      } else {
        if (inc.pose !== undefined) c.pose = inc.pose;
        if (inc.spot !== undefined) c.spot = inc.spot;
        if (inc.wear !== undefined) c.wear = inc.wear;
        if (inc.off !== undefined) c.off = inc.off;
        if (inc.hold !== undefined) c.hold = inc.hold;
        if (inc.state !== undefined) c.state = inc.state;
      }
    }

    // 5) Events & Plans
    for (const ev of d.ev) {
      const evText = typeof ev === 'string' ? ev : ev.text;
      const evDt = (typeof ev === 'object' && ev.dt) || (curDT ? { ...curDT } : null);
      if (evText) events.push({ text: evText, dt: evDt, mid });
    }
    for (const pl of d.plan) {
      const plText = typeof pl === 'string' ? pl : pl.text;
      const plDt = (typeof pl === 'object' && pl.dt) || (curDT ? { ...curDT } : null);
      if (plText) plans.push({ text: plText, dt: plDt, mid, done: false });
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

  // Sort present characters first, then by most recently updated
  charList.sort((a, b) => Number(b.present) - Number(a.present) || b.lastMid - a.lastMid);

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
    aiReason: cstMeta.aiReason || '',
    storyDay,
    loc: curLoc || 'ไม่ระบุสถานที่',
    era: eraHint,
    chars: charList,
    events: events.slice(-(cfg.continuity.events || 12)),
    plans: plans.filter((p) => !p.done).slice(-(cfg.continuity.plans || 6)),
    timeSkips: timeSkips.slice(-8),
    deltaCount,
    ledgerCount,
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
  const lines = ['[🧷 CONTINUITY STATE — PRISMA OS]'];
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
    const presentChars = st.chars.filter((c) => c.present);
    const absentChars = st.chars.filter((c) => !c.present);

    if (presentChars.length) {
      lines.push('สถานะตัวละครในฉาก:');
      for (const c of presentChars) {
        const segs = [c.name];
        if (c.wearDecayed) {
          segs.push(`ใส่อยู่:วันใหม่-เปลี่ยนชุดตามบริบทได้อิสระ (วันก่อน: ${c.prevWearRef})`);
        } else if (c.wear) {
          segs.push(`ใส่อยู่:${c.wear}${c.isPinned ? ' [ล็อกชุด]' : ''}`);
        }
        if (c.off) segs.push(`ถอดแล้ว:${c.off}`);
        if (c.pose) segs.push(`ท่า:${c.pose}`);
        if (c.spot) segs.push(`ตำแหน่ง:${c.spot}`);
        if (c.hold) segs.push(`ถือ:${c.hold}`);
        if (c.state && c.state !== 'ปกติ') segs.push(`สภาพกาย:${c.state}`);
        lines.push(`- ${segs.join(' | ')}`);
      }
    }
    if (absentChars.length) {
      lines.push(`ตัวละครที่ไม่อยู่ในฉาก: ${absentChars.map((c) => c.name).join(', ')}`);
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
      lines.push(`- ${pl.dt ? `[${relLabel(pl.dt, st.now)}] ` : ''}${pl.text}`);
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
    meta.cst.aiReason = '';
    meta.cst.autoDetected = false;
  } else {
    const dt = parseDT(val);
    if (!dt) return false;
    meta.cst.start = `${dt.y}-${String(dt.m).padStart(2, '0')}-${String(dt.d).padStart(2, '0')}`;
    meta.cst.source = 'กำหนดเอง';
    meta.cst.aiReason = '';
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
