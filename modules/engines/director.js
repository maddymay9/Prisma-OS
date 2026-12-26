/**
 * PRISMA OS v3.0 — Scene Director Engine
 *
 * - Real-time RP Stagnation Monitor (pure JS, 0 extra tokens)
 * - 1-Tap One-Shot Quick-Steer Beats (injects 1 turn via setExtensionPrompt,
 *   then auto-clears cleanly on MESSAGE_RECEIVED so it never pollutes later turns)
 */

import { getChat, getChatMeta, getConfig, saveChatMeta, setExtPrompt } from '../core/st-bridge.js';
import { bigramSim, bus } from '../core/utils.js';
import { stripAllCotAndTags } from './cognition.js';

const DIR_PROMPT_KEY = 'prisma-director-beat';

export const QUICK_BEATS = [
  {
    id: 'interrupt',
    icon: '🚪',
    label: 'มีคนแทรกฉาก',
    short: 'คนนอกแทรก',
    hint: 'ส่งตัวละครอื่น เหตุการณ์ หรือเสียงรบกวนเข้ามาตัดจังหวะสนทนาเดิมให้ฉากขยับ',
    directive:
      'ในตานี้ ให้มีบุคคลที่สาม เหตุการณ์ภายนอก หรือสิ่งรบกวนที่สมจริงตามฉากเข้ามาแทรกจังหวะอย่างเป็นธรรมชาติ เพื่อเปิดประเด็นใหม่หรือสร้างแรงกดดันให้ตัวละครต้องตัดสินใจ',
  },
  {
    id: 'twist',
    icon: '⚡',
    label: 'จุดหักมุมเล็กๆ',
    short: 'หักมุม',
    hint: 'เปิดเผยเบาะแส รายละเอียด หรือความจริงที่ไม่คาดคิดซึ่งเชื่อมกับเหตุการณ์ก่อนหน้า',
    directive:
      'ในตานี้ ให้แทรกเบาะแส รายละเอียด หรือความพลิกผันเล็กๆ ที่สมเหตุสมผลและคาดไม่ถึง ซึ่งเปลี่ยนมุมมองหรือเดิมพันของฉากปัจจุบันทันที',
  },
  {
    id: 'tension',
    icon: '🔥',
    label: 'เร่งแรงตึงเครียด',
    short: 'เร่งตึงเครียด',
    hint: 'บีบจังหวะอารมณ์ ความใกล้ชิด หรือความขัดแย้งให้คมชัดขึ้น ไม่วนพูดอ้อมค้อม',
    directive:
      'ในตานี้ ให้ยกระดับแรงตึงเครียดทางอารมณ์หรือความขัดแย้งอย่างชัดเจน ตัดคำพูดอ้อมค้อม ให้การกระทำและคำพูดส่งผลกระทบต่อความสัมพันธ์ทันที',
  },
  {
    id: 'soft',
    icon: '🌙',
    label: 'ละมุนลึกซึ้ง',
    short: 'ละมุนลึก',
    hint: 'ชะลอจังหวะ เปิดพื้นที่ให้อารมณ์เปราะบาง สายตา และความอ่อนโยนที่ไม่พูดตรงๆ',
    directive:
      'ในตานี้ ให้ผ่อนจังหวะลง เปิดมุมเปราะบางหรือความใส่ใจผ่านรายละเอียดเล็กน้อยและอารมณ์ใต้ผิวที่นุ่มนวลลึกซึ้ง โดยไม่เร่งสรุปความสัมพันธ์',
  },
  {
    id: 'secret',
    icon: '🗝️',
    label: 'ความลับหลุด',
    short: 'ความลับหลุด',
    hint: 'เผลอหลุดพิรุธ วัตถุพยาน หรือคำพูดที่เผยสิ่งที่ตัวละครพยายามซ่อนไว้',
    directive:
      'ในตานี้ ให้ตัวละครเผลอแสดงพิรุธ หลุดคำพูด หรือมีสิ่งของที่เผยเงื่อนงำของความลับที่ปกปิดไว้อยู่ ทำให้เกิดคำถามใหม่ในฉาก',
  },
  {
    id: 'timejump',
    icon: '🕰️',
    label: 'ขยับเวลา / เปลี่ยนฉาก',
    short: 'เปลี่ยนฉาก',
    hint: 'พาตัวละครเคลื่อนไปสถานที่ถัดไปหรือขยับช่วงเวลาให้เรื่องเดินหน้า',
    directive:
      'ในตานี้ ให้จบช่วงค้างคาเดิมอย่างกระชับแล้วพาตัวละครขยับเวลาหรือเปลี่ยนไปยังสถานที่ถัดไปตามบริบท พร้อมอัปเดต [LOC] และบล็อก ⚡S ให้ตรงเวลาใหม่',
  },
];

let _lastAnalysis = { score: 0, level: 'fresh', reasons: [] };

export function getStagnationAnalysis() {
  return _lastAnalysis;
}

export function analyzeStagnation(chat = getChat()) {
  const aiMsgs = [];
  for (let i = chat.length - 1; i >= 0 && aiMsgs.length < 4; i--) {
    const m = chat[i];
    if (m && !m.is_user && !m.is_system && m.mes) {
      aiMsgs.push(stripAllCotAndTags(m.mes));
    }
  }

  if (aiMsgs.length < 2) {
    _lastAnalysis = { score: 0, level: 'fresh', reasons: ['เนื้อเรื่องกำลังเริ่มต้น ยังสดใหม่อยู่'] };
    return _lastAnalysis;
  }

  let score = 0;
  const reasons = [];

  // 1) Similarity between consecutive turns
  const sim01 = bigramSim(aiMsgs[0], aiMsgs[1]);
  if (sim01 > 0.42) {
    score += 38;
    reasons.push('โครงสร้างภาษาและบรรยากาศซ้ำกับตาก่อนหน้าสูง');
  } else if (sim01 > 0.3) {
    score += 18;
  }

  // 2) Same location across last 4 messages
  const locs = [];
  for (let i = chat.length - 1; i >= 0 && locs.length < 4; i--) {
    const m = chat[i];
    if (!m || m.is_user || !m.mes) continue;
    const lm = /\[LOCS?\|([^|\]]+)/i.exec(m.mes);
    if (lm) locs.push(lm[1].trim());
  }
  if (locs.length >= 3 && new Set(locs).size === 1) {
    score += 28;
    reasons.push(`อยู่ฉากเดิม ("${locs[0]}") ติดกัน ${locs.length} ตาแล้ว`);
  }

  // 3) Low dialogue / action momentum (long passive reflection)
  const latest = aiMsgs[0];
  const hasDialogue = /["“”「」]/.test(latest);
  if (!hasDialogue && latest.length > 350) {
    score += 18;
    reasons.push('ตาล่าสุดไม่มีบทสนทนา อาจเริ่มเอนไปทางบรรยายนิ่ง');
  }

  // 4) Repeated waiting/silence tropes
  if (/(รอคอย|ความเงียบงัน|ไม่เอ่ยคำใด|ปล่อยให้เวลาผ่าน)/.test(latest) && /(รอคอย|ความเงียบงัน|ไม่เอ่ยคำใด)/.test(aiMsgs[1] || '')) {
    score += 20;
    reasons.push('พบจังหวะเงียบรอคอยซ้ำติดกัน 2 ตา');
  }

  score = Math.min(100, score);
  const level = score >= 60 ? 'stalled' : score >= 32 ? 'warming' : 'fresh';
  if (!reasons.length) reasons.push('จังหวะเรื่องกำลังไหลลื่นดี ยังไม่พบอาการวนลูป');

  _lastAnalysis = { score, level, reasons };
  const meta = getChatMeta();
  if (meta) {
    meta.director.lastStagnation = score;
  }
  bus.emit('director-updated', _lastAnalysis);
  return _lastAnalysis;
}

export function getPendingBeat() {
  const meta = getChatMeta();
  return meta?.director?.pendingBeat || null;
}

export function armBeat(beatOrText) {
  const meta = getChatMeta();
  if (!meta) return null;

  let beat;
  if (typeof beatOrText === 'string') {
    const found = QUICK_BEATS.find((b) => b.id === beatOrText);
    beat = found
      ? { id: found.id, icon: found.icon, label: found.label, directive: found.directive }
      : { id: 'custom', icon: '🎬', label: 'กำกับฉากเอง', directive: beatOrText.trim() };
  } else {
    beat = beatOrText;
  }

  if (!beat || !beat.directive) return null;

  meta.director.pendingBeat = beat;
  saveChatMeta();

  // Inject as 1-turn directive at Depth 0
  setExtPrompt(
    DIR_PROMPT_KEY,
    `[PRISMA SCENE DIRECTOR · ONE-SHOT BEAT]\n${beat.directive}\n(ปฏิบัติเฉพาะตานี้อย่างเป็นธรรมชาติ ไม่ต้องกล่าวถึงคำสั่งนี้)`,
    1,
    0,
    false,
    0
  );

  bus.emit('director-beat', beat);
  return beat;
}

export function clearPendingBeat() {
  const meta = getChatMeta();
  if (meta?.director) {
    meta.director.pendingBeat = null;
    saveChatMeta();
  }
  setExtPrompt(DIR_PROMPT_KEY, '', 1, 0, false, 0);
  bus.emit('director-beat', null);
}

/**
 * Called right after MESSAGE_RECEIVED to auto-clear the One-Shot beat
 * and refresh stagnation analysis.
 */
export function onDirectorMessageReceived() {
  const cfg = getConfig();
  if (getPendingBeat()) {
    clearPendingBeat();
  }
  if (cfg.director?.on) {
    analyzeStagnation();
  }
}
