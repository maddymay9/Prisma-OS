/**
 * PRISMA OS v3.0 — Smart Cognition v2 (Non-Destructive Thinker Runtime Layer)
 *
 * Wraps all 12 Prisma Luminary Thinkers (ALL-ROUND / LITERARY EMPATH / DIALECTIC /
 * WORLD ARCHITECT × FULL / LITE / TURBO) without ever overwriting user prompts:
 *  1. Proxy-Safe Delivery: suppresses broken assistant_prefill, appends Depth-0
 *     role:"user" Contract + Mechanical Seal after chatHistory & jailbreak.
 *  2. Transparent Tag Alias (<prisma_plan>) for proxies that strip cot or think tags.
 *  3. Concise Fragment Mode: forbids drafting Thai prose inside CoT.
 *  4. Measured <fresh_turn>: JS-only scanner over last 3 AI turns (0 API cost).
 *  5. Smart Tag Recovery v2: fixes the v2.4.0 close-eof prose-swallowing bug.
 *  6. Tier-Aware Watchdog + Thai Lint + Calm Non-Intrusive Diagnostics.
 */

import { getChat, getChatMeta, getConfig, saveChatMeta, updateMessageText } from '../core/st-bridge.js';
import { bus, clip } from '../core/utils.js';
import { getActiveThinker } from './preset-hub.js';

const THAI_CLICHES = [
  'รอยยิ้มมุมปาก',
  'สายตาคมกริบ',
  'หัวใจเต้นแรง',
  'ความเงียบงัน',
  'ลมหายใจอุ่นร้อน',
  'ประกายประหลาด',
  'แรงดึงดูดประหลาด',
  'แววตาลุ่มลึก',
  'น้ำเสียงทุ้มต่ำ',
  'ริมฝีปากหยักได้รูป',
  'กระตุกยิ้ม',
  'ก้าวเข้ามาใกล้',
];

const PHASE_HINT_RE = /(?:PHASE\s*[0-8]|STAGE\s*[1-4]|FINAL\s*GUARDRAILS|CHECKLIST|INTENT|SUBTEXT|PACING|CONTINUITY|BEAT\s*\d|ARCHETYPE)/i;

let _lastAudit = null;

export function getLastAudit() {
  return _lastAudit;
}

/**
 * Determine active CoT tag pair based on user config.
 */
export function getActiveCotTag() {
  const cfg = getConfig();
  return cfg.cognition.tagAlias ? 'prisma_plan' : 'prisma_cot';
}

/**
 * Measured <fresh_turn> anti-repetition scanner (Zero API calls, pure JS).
 */
export function buildFreshTurnGuard(chat = getChat()) {
  const aiMsgs = [];
  for (let i = chat.length - 1; i >= 0 && aiMsgs.length < 3; i--) {
    const m = chat[i];
    if (m && !m.is_user && !m.is_system && m.mes) {
      aiMsgs.push(stripAllCotAndTags(m.mes));
    }
  }
  if (!aiMsgs.length) return '';

  const openings = [];
  const closings = [];
  const clicheHits = new Map();

  for (const txt of aiMsgs) {
    const clean = txt.trim();
    if (!clean) continue;
    const firstLine = clean.split(/\n+/)[0]?.trim() || '';
    if (firstLine.length >= 10) openings.push(clip(firstLine, 26));
    const lines = clean.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const lastLine = lines[lines.length - 1] || '';
    if (lastLine.length >= 10) closings.push(clip(lastLine, 34));

    for (const c of THAI_CLICHES) {
      if (clean.includes(c)) {
        clicheHits.set(c, (clicheHits.get(c) || 0) + 1);
      }
    }
  }

  const hotCliches = [...clicheHits.entries()]
    .filter(([, count]) => count >= 2)
    .map(([word]) => word)
    .slice(0, 5);

  const lines = ['<fresh_turn>'];
  if (openings.length) {
    lines.push(`- อย่าเปิดฉากซ้ำรูปประโยคเดิมของ 3 ตาล่าสุด: ${openings.map((o) => `"${o}"`).join(' / ')}`);
  }
  if (hotCliches.length) {
    lines.push(`- หลีกเลี่ยงสำนวนซ้ำที่เพิ่งใช้ติดกัน: ${hotCliches.join(', ')}`);
  }
  if (closings.length) {
    lines.push(`- เปลี่ยนจังหวะปิดท้ายให้ต่างจากเดิม (ล่าสุดปิดด้วย: "${closings[0]}")`);
  }
  lines.push('</fresh_turn>');
  return lines.join('\n');
}

/**
 * Build the Depth-0 Proxy-Safe Mechanical Seal wrapping the user's active Thinker.
 */
export function buildProxySafeContract(thinker) {
  const cfg = getConfig();
  const tag = getActiveCotTag();
  const tier = thinker?.tier || 'LITE';
  const archetype = thinker?.archetype || 'ALL-ROUND';

  const parts = [
    `[PRISMA RUNTIME CONTRACT · ${tier} · ${archetype}]`,
    `1. MECHANICAL SEAL: Any private model reasoning is invisible to the reader. You MUST begin your visible reply directly with <${tag}>...</${tag}> following the active ${thinker?.label || 'Prisma Thinker'} phases already loaded above, then close </${tag}> and immediately write the Thai narrative prose + scene tags.`,
  ];

  if (cfg.cognition.conciseFragments) {
    parts.push(
      `2. CONCISE FRAGMENT RULE: Inside <${tag}>, write ONLY ultra-brief bullet fragments (state checks, subtext, beat plan, pacing). NEVER draft Thai narrative sentences or dialogue inside <${tag}> — save all literary voice, emotion, and rhythm for the story prose AFTER </${tag}>.`
    );
  }

  if (cfg.cognition.tagAlias) {
    parts.push(
      `3. TAG ALIAS: Use <prisma_plan>...</prisma_plan> strictly (do not emit <prisma_cot> or <think>).`
    );
  }

  parts.push(`4. Always emit both opening <${tag}> and closing </${tag}> cleanly before prose begins.`);
  return parts.join('\n');
}

/**
 * Hook for CHAT_COMPLETION_PROMPT_READY.
 * Mutates outgoing payload safely without touching user's saved preset!
 */
export function handlePromptReady(eventData) {
  const cfg = getConfig();
  if (!cfg.cognition.on || !eventData || !Array.isArray(eventData.chat)) return;

  const thinker = getActiveThinker();
  const messages = eventData.chat;

  // 1) Suppress broken trailing assistant prefill (<prisma_cot>) when Proxy-Safe is on
  if (cfg.cognition.proxySafe && messages.length > 0) {
    const last = messages[messages.length - 1];
    if (last && last.role === 'assistant') {
      const t = String(last.content || '').trim();
      if (/^<(?:prisma_cot|prisma_plan|think)>$/i.test(t)) {
        messages.pop();
      }
    }
  }

  // 2) Inject Measured <fresh_turn> anti-repetition guard + Proxy-Safe Depth-0 Contract
  const injections = [];
  if (cfg.cognition.freshTurn) {
    const ft = buildFreshTurnGuard();
    if (ft) injections.push(ft);
  }
  if (cfg.cognition.proxySafe && thinker) {
    injections.push(buildProxySafeContract(thinker));
  }

  if (injections.length > 0) {
    messages.push({
      role: 'user',
      content: injections.join('\n\n'),
      _prismaRuntime: true,
    });
  }
}

/**
 * Smart Tag Recovery v2 — NEVER swallows Thai narrative prose!
 * Fixes the v2.4.0 close-eof bug observed in user's screenshot.
 */
export function smartRecoverCoT(rawText) {
  const text = String(rawText || '');
  if (!text) return { text, changed: false, action: 'none' };

  // Case 1: Properly paired <prisma_cot>, <prisma_plan>, or <think>
  const pairedRe = /<(prisma_cot|prisma_plan|think|thinking)>([\s\S]*?)<\/\1>/i;
  if (pairedRe.test(text)) {
    return { text, changed: false, action: 'paired' };
  }

  // Case 2: Orphan opening tag (e.g., proxy ate the closing tag OR ST prepended <prisma_cot> directly onto Thai prose!)
  const orphanOpenRe = /^\s*<(prisma_cot|prisma_plan|think|thinking)>\s*/i;
  const om = orphanOpenRe.exec(text);
  if (om) {
    const tag = om[1];
    const body = text.slice(om[0].length);
    const hasPhaseHeaders = PHASE_HINT_RE.test(body.slice(0, 1400));

    if (!hasPhaseHeaders) {
      // Pure Thai narrative prose with stray prepended <prisma_cot> -> strip orphan tag cleanly!
      return {
        text: body.trimStart(),
        changed: true,
        action: 'strip-orphan-open',
      };
    }

    // Has genuine CoT phase headers, find exact boundary where Thai narrative or [LOC] begins
    const cutIdx = findProseBoundary(body);
    if (cutIdx > 0 && cutIdx < body.length - 10) {
      const cotPart = body.slice(0, cutIdx).trimEnd();
      const prosePart = body.slice(cutIdx).trimStart();
      return {
        text: `<${tag}>\n${cotPart}\n</${tag}>\n\n${prosePart}`,
        changed: true,
        action: 'insert-smart-close',
      };
    }

    // Never append </prisma_cot> at EOF if prose boundary is uncertain — strip orphan tag to protect story!
    return {
      text: body.trimStart(),
      changed: true,
      action: 'strip-unsafe-open',
    };
  }

  // Case 3: Orphan closing tag (opening tag was stripped by proxy, closing </prisma_cot> survived)
  const orphanCloseRe = /<\/(prisma_cot|prisma_plan|think|thinking)>/i;
  const cm = orphanCloseRe.exec(text);
  if (cm && cm.index > 20 && cm.index < text.length * 0.65) {
    const tag = cm[1];
    const before = text.slice(0, cm.index).trim();
    if (PHASE_HINT_RE.test(before)) {
      const after = text.slice(cm.index + cm[0].length).trimStart();
      return {
        text: `<${tag}>\n${before}\n</${tag}>\n\n${after}`,
        changed: true,
        action: 'prepend-open',
      };
    }
    // Stray closing tag inside prose -> strip it
    return {
      text: (text.slice(0, cm.index) + text.slice(cm.index + cm[0].length)).trim(),
      changed: true,
      action: 'strip-orphan-close',
    };
  }

  return { text, changed: false, action: 'none' };
}

function findProseBoundary(body) {
  // 1) Look for [LOC| or [LOCS| or [MOVE| tag starting a scene
  const locMatch = /\n\s*\[(?:LOC|LOCS|MOVE)\|/i.exec(body);
  if (locMatch && locMatch.index > 40) return locMatch.index;

  // 2) Look for blank line followed by Thai narrative paragraph (not a phase/bullet header)
  const blocks = body.split(/\n{2,}/);
  let offset = 0;
  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    const trimmed = blk.trim();
    if (i > 0 && trimmed.length >= 40) {
      const isMeta = PHASE_HINT_RE.test(trimmed.slice(0, 80)) || /^[-*•#\d.\[\]]/.test(trimmed);
      const thaiRatio = (trimmed.match(/[\u0E00-\u0E7F]/g) || []).length / Math.max(1, trimmed.length);
      if (!isMeta && thaiRatio > 0.45) {
        return offset;
      }
    }
    offset += blk.length + 2;
  }
  return -1;
}

export function stripAllCotAndTags(text) {
  return String(text || '')
    .replace(/<(prisma_cot|prisma_plan|think|thinking)>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:prisma_cot|prisma_plan|think|thinking)>/gi, '')
    .replace(/<!--\s*⚡S[\s\S]*?-->/g, '')
    .replace(/\[[A-Z_]+\|[\s\S]*?\]/g, '')
    .trim();
}

/**
 * Audit a received AI message (Tier-Aware + Mode-Aware + Thai Lint).
 */
export function auditMessage(msg, mid = -1) {
  const cfg = getConfig();
  const thinker = getActiveThinker();
  const raw = String(msg?.mes || '');
  const nativeReasoning = String(msg?.extra?.reasoning || msg?.reasoning || '').trim();

  const cotMatch = /<(prisma_cot|prisma_plan|think|thinking)>([\s\S]*?)<\/\1>/i.exec(raw);
  const cotText = cotMatch ? cotMatch[2].trim() : '';
  const hasVisibleCoT = !!cotText;
  const hasNativeReasoning = !!nativeReasoning;

  const issues = [];
  const lint = [];

  if (thinker) {
    if (!hasVisibleCoT) {
      if (hasNativeReasoning) {
        if (cfg.cognition.mode === 'strict') {
          issues.push('พบเฉพาะ Native Reasoning (ไม่มีบล็อก CoT ตาม Thinker)');
        }
      } else if (cfg.cognition.mode !== 'observe') {
        issues.push('ไม่พบ CoT — พร็อกซีหรือโมเดลอาจข้ามบล็อกคิด (ลองเปิด Tag Alias <prisma_plan>)');
      }
    } else {
      // Check tier-appropriate phases
      const phaseList = thinker.phases.split('|');
      const hitCount = phaseList.filter((ph) => new RegExp(ph.replace(/\s+/g, '\\s+'), 'i').test(cotText)).length;
      const minExpected = thinker.tier === 'TURBO' ? 2 : thinker.tier === 'LITE' ? 3 : 4;
      if (cfg.cognition.mode === 'strict' && hitCount < minExpected) {
        issues.push(`ครบ ${hitCount}/${phaseList.length} เฟส (${thinker.label})`);
      }

      // Check prose-drafting leak inside CoT
      const longThaiLine = cotText.split('\n').some((l) => {
        const t = l.trim();
        const th = (t.match(/[\u0E00-\u0E7F]/g) || []).length;
        return t.length > 260 && th / t.length > 0.65 && !/^[-*•]/.test(t);
      });
      if (longThaiLine) {
        issues.push('พบการร่างย่อหน้านิยายยาวใน CoT (อาจทำให้สำนวนหลักทื่อ)');
      }
    }
  }

  // Thai Lint on narrative prose
  if (cfg.cognition.thaiLint) {
    const prose = stripAllCotAndTags(raw);
    if (/\{\{(?:char|user)\}\}/i.test(prose)) {
      lint.push('หลุดมาโคร {{char}}/{{user}} ในเนื้อเรื่อง');
    }
    if (/\[(?:INSERT|TODO|PLACEHOLDER)/i.test(prose)) {
      lint.push('พบข้อความ Placeholder ค้างในเนื้อเรื่อง');
    }
    if (/(?:As an AI|I cannot fulfill|Certainly! Here)/i.test(prose)) {
      lint.push('พบประโยคหลุดบทบาท (OOC) ภาษาอังกฤษ');
    }
    const foundCliches = THAI_CLICHES.filter((c) => prose.includes(c));
    if (foundCliches.length >= 3) {
      lint.push(`สำนวนซ้ำหนาแน่น (${foundCliches.slice(0, 3).join(', ')})`);
    }
  }

  let status = 'ok';
  if (issues.length > 0) status = 'warn';
  else if (!hasVisibleCoT && hasNativeReasoning) status = 'native';

  const result = {
    mid,
    status,
    thinker: thinker ? thinker.label : 'ไม่มี Thinker เปิดอยู่',
    tier: thinker?.tier || 'NONE',
    archetype: thinker?.archetype || 'NONE',
    hasVisibleCoT,
    hasNativeReasoning,
    cotTag: cotMatch ? cotMatch[1] : null,
    cotChars: cotText.length,
    issues,
    lint,
    healedAction: 'none',
    ts: Date.now(),
  };

  _lastAudit = result;
  return result;
}

/**
 * Full pipeline called on MESSAGE_RECEIVED:
 * 1. Smart Tag Recovery (if silentHeal enabled)
 * 2. Tier-Aware Audit + Thai Lint
 * 3. Update per-chat Thinker stats & emit calm notification
 */
export async function processReceivedMessage(mid) {
  const cfg = getConfig();
  if (!cfg.cognition.on) return null;

  const chat = getChat();
  const msg = chat[mid];
  if (!msg || msg.is_user || msg.is_system) return null;

  let healedAction = 'none';
  if (cfg.cognition.silentHeal) {
    const rec = smartRecoverCoT(msg.mes);
    if (rec.changed) {
      healedAction = rec.action;
      await updateMessageText(mid, rec.text);
    }
  }

  const audit = auditMessage(chat[mid], mid);
  audit.healedAction = healedAction;
  if (healedAction !== 'none' && audit.status === 'ok') {
    audit.status = 'healed';
  }

  // Track stats in per-chat metadata
  const meta = getChatMeta();
  if (meta) {
    meta.thinkStats.total++;
    if (audit.hasVisibleCoT) meta.thinkStats.visible++;
    else if (audit.hasNativeReasoning) meta.thinkStats.native++;
    if (healedAction !== 'none') meta.thinkStats.recovered++;
    saveChatMeta();
  }

  _lastAudit = audit;
  bus.emit('cognition-audit', audit);
  return audit;
}
