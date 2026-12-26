/**
 * PRISMA OS v3.0 — Resilient Tag & CoT Parser
 *
 * Parses:
 *  - CoT blocks: <prisma_cot>, <prisma_plan>, <think>, <thinking>
 *  - Hidden Continuity blocks: <!-- ⚡S ... -->
 *  - All 23 Prisma Luminary UI tags:
 *    LOC, LOCS, MOVE, MIND_W, MIND_M, MIND_F, MIND_C, MIND_T,
 *    NEWS, GC, SOCIAL, REV, BANK, WEAR, EDIT, CUT,
 *    LIVE, WP, PT, BAG_UI, REL_WEB, REL_CARD, RECAP
 */

import { TAG_META } from '../core/constants.js';

export const SUPPORTED_TAGS = Object.keys(TAG_META);
const TAG_PATTERN = new RegExp(`\\[(${SUPPORTED_TAGS.join('|')})\\|([\\s\\S]*?)\\]`, 'g');
const COT_PATTERN = /<(prisma_cot|prisma_plan|think|thinking)>([\s\S]*?)<\/\1>/gi;
const DELTA_PATTERN = /<!--\s*⚡S[\s\S]*?-->/g;

/**
 * Split a tag body into pipe-delimited fields while preserving multi-line segments.
 */
export function splitPipes(body) {
  return String(body || '')
    .split('|')
    .map((s) => s.trim());
}

/**
 * Parse multi-line audience/chat rows:
 *  - Normal line: "User: message"
 *  - Superchat:   "$ User (500฿): message" or "$500|User|message"
 *  - Poll Q:      "? Question"
 *  - Poll Opt:    "# Option text (42%)" or "# Option text"
 *  - Deleted:     "x User: deleted message"
 */
export function parseFeedRows(raw) {
  const rows = [];
  const poll = { question: '', options: [] };
  const lines = String(raw || '')
    .split(/\n|;;/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (line.startsWith('?')) {
      poll.question = line.slice(1).trim();
    } else if (line.startsWith('#')) {
      const text = line.slice(1).trim();
      const pctM = /\((\d{1,3})%\)\s*$/.exec(text);
      const pct = pctM ? Math.min(100, parseInt(pctM[1], 10)) : null;
      const label = pctM ? text.slice(0, pctM.index).trim() : text;
      poll.options.push({ label, pct });
    } else if (line.startsWith('$')) {
      const rest = line.slice(1).trim();
      const sep = rest.indexOf(':');
      rows.push({
        type: 'superchat',
        author: sep > 0 ? rest.slice(0, sep).trim() : 'Superchat',
        text: sep > 0 ? rest.slice(sep + 1).trim() : rest,
      });
    } else if (/^x\s+/i.test(line)) {
      const rest = line.replace(/^x\s+/i, '').trim();
      const sep = rest.indexOf(':');
      rows.push({
        type: 'deleted',
        author: sep > 0 ? rest.slice(0, sep).trim() : 'ผู้ใช้',
        text: sep > 0 ? rest.slice(sep + 1).trim() : rest,
      });
    } else {
      const sep = line.indexOf(':');
      rows.push({
        type: 'msg',
        author: sep > 0 ? line.slice(0, sep).trim() : '',
        text: sep > 0 ? line.slice(sep + 1).trim() : line,
      });
    }
  }

  return { rows, poll: poll.question || poll.options.length ? poll : null };
}

/**
 * Parse a complete message string into structured segments:
 *   - cotBlocks: [{ tag, content }]
 *   - tags: [{ tag, body, raw }]
 *   - segments: [{ type: 'text' | 'cot' | 'tag', ... }]
 */
export function parseMessageTokens(rawText) {
  const text = String(rawText || '').replace(DELTA_PATTERN, '');
  const tokens = [];

  // Collect CoT blocks
  COT_PATTERN.lastIndex = 0;
  let m;
  while ((m = COT_PATTERN.exec(text)) !== null) {
    tokens.push({
      type: 'cot',
      start: m.index,
      end: m.index + m[0].length,
      tag: m[1],
      content: m[2].trim(),
    });
  }

  // Collect Prisma UI tags (skip any inside CoT ranges)
  TAG_PATTERN.lastIndex = 0;
  while ((m = TAG_PATTERN.exec(text)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const insideCot = tokens.some((t) => t.type === 'cot' && start >= t.start && end <= t.end);
    if (insideCot) continue;
    tokens.push({
      type: 'tag',
      start,
      end,
      tag: m[1],
      body: m[2].trim(),
      raw: m[0],
    });
  }

  tokens.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;
  for (const tok of tokens) {
    if (tok.start > cursor) {
      const chunk = text.slice(cursor, tok.start);
      if (chunk.trim()) segments.push({ type: 'text', text: chunk });
    }
    segments.push(tok);
    cursor = tok.end;
  }
  if (cursor < text.length) {
    const tail = text.slice(cursor);
    if (tail.trim()) segments.push({ type: 'text', text: tail });
  }

  return {
    segments,
    cotBlocks: tokens.filter((t) => t.type === 'cot'),
    tags: tokens.filter((t) => t.type === 'tag'),
  };
}
