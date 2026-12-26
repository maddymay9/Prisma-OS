/**
 * PRISMA OS v3.0 — Shared Utilities, Event Bus & Dual-Era Thai Calendar Math
 */

export const TH_WD = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
export const TH_MO = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const TH_MO_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clip(str, n = 120) {
  const s = String(str ?? '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s;
}

export function clone(obj) {
  return obj == null ? obj : JSON.parse(JSON.stringify(obj));
}

export function deepMerge(base, add) {
  if (!add || typeof add !== 'object') return base;
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  for (const [k, v] of Object.entries(add)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function clockStr(ts = Date.now()) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function debounce(fn, ms = 250) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function normTh(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF\s.,!?;:'"()[\]{}…\-–—_]+/g, '')
    .trim();
}

export function bigramSim(a, b) {
  const x = normTh(a);
  const y = normTh(b);
  if (x.length < 4 || y.length < 4) return 0;
  const sa = new Set();
  for (let i = 0; i < x.length - 1; i++) sa.add(x.slice(i, i + 2));
  let hit = 0;
  let total = 0;
  const sb = new Set();
  for (let i = 0; i < y.length - 1; i++) sb.add(y.slice(i, i + 2));
  sb.forEach((bg) => {
    total++;
    if (sa.has(bg)) hit++;
  });
  return (2 * hit) / (sa.size + total || 1);
}

/* ── Calendar & Dual-Era (ค.ศ. ↔ พ.ศ.) Math ── */
export function dnum(y, m, d) {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  t.setUTCHours(0, 0, 0, 0);
  return Math.floor(t.getTime() / 864e5);
}

export function fromDnum(dn) {
  const t = new Date(dn * 864e5);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export function weekdayOf(dn) {
  const t = new Date(dn * 864e5);
  return TH_WD[t.getUTCDay()];
}

export function partOfDay(hh) {
  if (hh == null) return '';
  if (hh < 5) return 'ดึก';
  if (hh < 8) return 'เช้าตรู่';
  if (hh < 11) return 'เช้า';
  if (hh < 13) return 'เที่ยง';
  if (hh < 16) return 'บ่าย';
  if (hh < 19) return 'เย็น';
  if (hh < 22) return 'ค่ำ';
  return 'กลางคืน';
}

/**
 * Parse ISO or Thai natural date string (supports both CE 1952/2025 & BE 2495/2568).
 */
export function parseDT(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;

  let y = null, m = null, d = null, isBE = false;

  // 1) YYYY-MM-DD or YYYY/MM/DD
  let mx = /(\d{3,4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);
  if (mx) {
    y = parseInt(mx[1], 10);
    m = parseInt(mx[2], 10);
    d = parseInt(mx[3], 10);
  }

  // 2) Thai natural date: "22 ก.ย. 1952" or "5 กรกฎาคม 2567" or "22 ก.ย. พ.ศ. 2495"
  if (y == null) {
    const moAll = [...TH_MO_FULL, ...TH_MO].map((x) => x.replace(/\./g, '\\.?')).join('|');
    const reTh = new RegExp(`(\\d{1,2})\\s*(${moAll})\\s*(?:พ\\.?ศ\\.?|ค\\.?ศ\\.?)?\\s*(\\d{3,4})`, 'i');
    const mt = reTh.exec(s);
    if (mt) {
      d = parseInt(mt[1], 10);
      const mToken = mt[2].replace(/\.$/, '');
      let mi = TH_MO_FULL.findIndex((x) => x === mt[2]);
      if (mi < 0) mi = TH_MO.findIndex((x) => x.replace(/\.$/, '') === mToken);
      if (mi >= 0) {
        m = mi + 1;
        y = parseInt(mt[3], 10);
      }
    }
  }

  if (y == null || m == null || d == null || m < 1 || m > 12 || d < 1 || d > 31) return null;

  // Detect Buddhist Era (พ.ศ.)
  if (/พ\.?\s*ศ\.?/i.test(s) || (y >= 2400 && y <= 2700)) {
    isBE = true;
    y = y - 543;
  }

  let hh = null, mm = null, tm = null;
  const tmMatch = /(\d{1,2})[:.](\d{2})(?:\s*น\.?)?/.exec(s.replace(/\d{3,4}[-/]\d{1,2}[-/]\d{1,2}/, ''));
  if (tmMatch) {
    const h = parseInt(tmMatch[1], 10);
    const min = parseInt(tmMatch[2], 10);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      hh = h;
      mm = min;
      tm = h * 60 + min;
    }
  }

  return { y, m, d, dn: dnum(y, m, d), hh, mm, tm, srcEra: isBE ? 'be' : 'ce' };
}

export function fmtD(D, withWd = false, yearFmt = 'ce') {
  if (!D) return '—';
  const useBE = yearFmt === 'be' || (yearFmt === 'auto' && D.srcEra === 'be');
  const yr = useBE ? `พ.ศ. ${D.y + 543}` : `${D.y}`;
  const prefix = withWd ? `วัน${weekdayOf(D.dn)}ที่ ` : '';
  return `${prefix}${D.d} ${TH_MO[D.m - 1]} ${yr}`;
}

export function fmtT(D) {
  if (!D || D.hh == null) return '—';
  return `${pad2(D.hh)}:${pad2(D.mm)} น.`;
}

export function cmpDT(a, b) {
  if (!a && !b) return 0;
  if (!a) return -1;
  if (!b) return 1;
  if (a.dn !== b.dn) return a.dn - b.dn;
  return (a.tm ?? 0) - (b.tm ?? 0);
}

export function relLabel(E, N) {
  if (!E || !N) return 'ไม่ระบุวัน';
  const diff = N.dn - E.dn;
  if (diff === 0) {
    if (E.hh != null && N.hh != null) {
      const dm = (N.tm ?? 0) - (E.tm ?? 0);
      if (dm > 0 && dm < 90) return 'เมื่อครู่';
      if (E.hh < 11 && N.hh >= 12) return 'เมื่อเช้านี้';
      if (E.hh >= 11 && E.hh < 16 && N.hh >= 17) return 'เมื่อบ่ายวันนี้';
    }
    return 'วันนี้';
  }
  if (diff === 1) return E.hh != null && E.hh >= 19 ? 'เมื่อคืน' : 'เมื่อวาน';
  if (diff === 2) return 'เมื่อวานซืน';
  if (diff > 2 && diff < 7) return `${diff} วันก่อน`;
  if (diff >= 7 && diff < 14) return 'สัปดาห์ที่แล้ว';
  if (diff >= 14 && diff < 30) return `${Math.floor(diff / 7)} สัปดาห์ก่อน`;
  if (diff >= 30) return `${Math.floor(diff / 30)} เดือนก่อน`;
  // Future
  const ahead = -diff;
  if (ahead === 1) return 'พรุ่งนี้';
  if (ahead === 2) return 'มะรืนนี้';
  if (ahead < 7) return `อีก ${ahead} วัน`;
  return `อีก ${Math.ceil(ahead / 7)} สัปดาห์`;
}

/* ── Lightweight Typed Event Bus ── */
export class EventBus {
  constructor() {
    this._map = new Map();
  }
  on(ev, fn) {
    if (!this._map.has(ev)) this._map.set(ev, new Set());
    this._map.get(ev).add(fn);
    return () => this.off(ev, fn);
  }
  off(ev, fn) {
    const s = this._map.get(ev);
    if (s) s.delete(fn);
  }
  emit(ev, payload) {
    const s = this._map.get(ev);
    if (!s) return;
    for (const fn of [...s]) {
      try { fn(payload); } catch (e) { console.error(`[PRISMA OS] bus(${ev}):`, e); }
    }
  }
}

export const bus = new EventBus();
