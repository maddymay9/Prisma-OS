/**
 * PRISMA OS v3.2 — Smart Cognition v2.2 (Non-Destructive Thinker Runtime Layer & Full Turn Audit Log)
 *
 * Wraps all 12 Prisma Luminary Thinkers (ALL-ROUND / LITERARY EMPATH / DIALECTIC /
 * WORLD ARCHITECT × FULL / LITE / TURBO) without ever overwriting user prompts:
 *  1. Proxy-Safe Delivery: suppresses broken assistant_prefill, appends Depth-0
 *     role:"user" Contract + Mechanical Seal after chatHistory & jailbreak.
 *  2. Transparent Tag Alias (<prisma_plan>) for proxies that strip cot or think tags.
 *  3. Concise Fragment Mode: forbids drafting Thai prose inside CoT.
 *  4. Measured <fresh_turn>: JS-only scanner over last 3 AI turns (0 API cost).
 *  5. Smart Tag Recovery v2: fixes the v2.4.0 close-eof prose-swallowing bug.
 *  6. 4-Pillar Turn Completeness Audit (CoT + ⚡S Continuity + Scene/UI Tags + Thai Lint)
 *     with persistent per-turn Audit History Report & on-demand full-chat scanner!
 */

import { getChat, getChatMeta, getConfig, saveChatMeta, updateMessageText } from '../core/st-bridge.js';
import { bus, clip } from '../core/utils.js';
import { parseDeltaBlock } from './continuity.js';
import { getActiveThinker, getLastScan } from './preset-hub.js';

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
const MAX_AUDIT_LOG = 60;

let _lastAudit = null;

export function getLastAudit() {
  if (_lastAudit) return _lastAudit;
  const log = getAuditLog();
  return log.length ? log[0] : null;
}

export function getAuditLog() {
  const meta = getChatMeta();
  return Array.isArray(meta?.auditLog) ? meta.auditLog : [];
}

function recordAuditToLog(audit) {
  const meta = getChatMeta();
  if (!meta) return;
  if (!Array.isArray(meta.auditLog)) meta.auditLog = [];
  const idx = meta.auditLog.findIndex((a) => a.mid === audit.mid);
  if (idx >= 0) meta.auditLog.splice(idx, 1);
  meta.auditLog.unshift(audit);
  if (meta.auditLog.length > MAX_AUDIT_LOG) {
    meta.auditLog.length = MAX_AUDIT_LOG;
  }
  saveChatMeta();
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

  if (cfg.cognition.proxySafe && messages.length > 0) {
    const last = messages[messages.length - 1];
    if (last && last.role === 'assistant') {
      const t = String(last.content || '').trim();
      if (/^<(?:prisma_cot|prisma_plan|think)>$/i.test(t)) {
        messages.pop();
      }
    }
  }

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
 */
export function smartRecoverCoT(rawText) {
  const text = String(rawText || '');
  if (!text) return { text, changed: false, action: 'none' };

  const pairedRe = /<(prisma_cot|prisma_plan|think|thinking)>([\s\S]*?)<\/\1>/i;
  if (pairedRe.test(text)) {
    return { text, changed: false, action: 'paired' };
  }

  const orphanOpenRe = /^\s*<(prisma_cot|prisma_plan|think|thinking)>\s*/i;
  const om = orphanOpenRe.exec(text);
  if (om) {
    const tag = om[1];
    const body = text.slice(om[0].length);
    const hasPhaseHeaders = PHASE_HINT_RE.test(body.slice(0, 1400));

    if (!hasPhaseHeaders) {
      return {
        text: body.trimStart(),
        changed: true,
        action: 'strip-orphan-open',
      };
    }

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

    return {
      text: body.trimStart(),
      changed: true,
      action: 'strip-unsafe-open',
    };
  }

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
    return {
      text: (text.slice(0, cm.index) + text.slice(cm.index + cm[0].length)).trim(),
      changed: true,
      action: 'strip-orphan-close',
    };
  }

  return { text, changed: false, action: 'none' };
}

function findProseBoundary(body) {
  const locMatch = /\n\s*\[(?:LOC|LOCS|MOVE)\|/i.exec(body);
  if (locMatch && locMatch.index > 40) return locMatch.index;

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
    .replace(/<!--\s*⚡[SL][\s\S]*?-->/g, '')
    .replace(/\[[A-Z_]+\|[\s\S]*?\]/g, '')
    .trim();
}

function isPresetPromptEnabled(id) {
  const scan = getLastScan();
  if (!scan?.ok || !scan.byId) return null;
  const item = scan.byId.get(id);
  return item ? Boolean(item.enabled) : null;
}

/**
 * 4-Pillar Turn Completeness Audit (CoT + ⚡S Continuity + Scene/UI Tags + Thai Prose Lint).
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
  const missing = [];
  const lint = [];
  const checks = [];

  /* ── Pillar 1: CoT / Thinker ── */
  if (thinker) {
    if (!hasVisibleCoT) {
      if (hasNativeReasoning) {
        if (cfg.cognition.mode === 'strict') {
          issues.push('พบเฉพาะ Native Reasoning (ไม่มีบล็อก CoT ตาม Thinker)');
          checks.push({ key: 'cot', label: 'CoT', state: 'err', ok: false, detail: 'มีเฉพาะ Native Think (โหมด Strict)' });
        } else {
          checks.push({ key: 'cot', label: 'CoT', state: 'ok', ok: true, detail: 'Native Reasoning' });
        }
      } else if (cfg.cognition.mode !== 'observe') {
        missing.push('บล็อก CoT');
        issues.push('ไม่พบ CoT — พร็อกซีหรือโมเดลอาจข้ามบล็อกคิด (ลองเปิด Tag Alias <prisma_plan>)');
        checks.push({ key: 'cot', label: 'CoT', state: 'miss', ok: false, detail: 'หายไป / ไม่พบแท็ก' });
      } else {
        checks.push({ key: 'cot', label: 'CoT', state: 'info', ok: true, detail: 'Observe (ไม่พบ CoT)' });
      }
    } else {
      const phaseList = thinker.phases.split('|');
      const hitCount = phaseList.filter((ph) => new RegExp(ph.replace(/\s+/g, '\\s+'), 'i').test(cotText)).length;
      const minExpected = thinker.tier === 'TURBO' ? 2 : thinker.tier === 'LITE' ? 3 : 4;
      let cotOk = true;
      let cotDetail = `ครบ ${hitCount}/${phaseList.length} เฟส`;

      if (cfg.cognition.mode === 'strict' && hitCount < minExpected) {
        cotOk = false;
        issues.push(`CoT ไม่ครบเฟส (${hitCount}/${phaseList.length} · ${thinker.label})`);
      }

      const longThaiLine = cotText.split('\n').some((l) => {
        const t = l.trim();
        const th = (t.match(/[\u0E00-\u0E7F]/g) || []).length;
        return t.length > 260 && th / t.length > 0.65 && !/^[-*•]/.test(t);
      });
      if (longThaiLine) {
        cotOk = false;
        cotDetail = 'พบร่างนิยายยาวใน CoT';
        issues.push('พบการร่างย่อหน้านิยายยาวใน CoT (อาจทำให้สำนวนหลักทื่อ)');
      }

      checks.push({
        key: 'cot',
        label: 'CoT',
        state: cotOk ? 'ok' : 'err',
        ok: cotOk,
        detail: cotDetail,
      });
    }
  } else {
    checks.push({
      key: 'cot',
      label: 'CoT',
      state: hasVisibleCoT ? 'ok' : 'info',
      ok: true,
      detail: hasVisibleCoT ? 'พบ CoT' : 'ไม่ได้เปิด Thinker',
    });
  }

  /* ── Pillar 2: Continuity ⚡S & Story Ledger ⚡L ── */
  const expectState =
    cfg.continuity.on && isPresetPromptEnabled('pl-continuity-state') !== false;
  const deltaMatch = /<!--\s*⚡S([\s\S]*?)-->/.exec(raw);
  const ledgerMatch = /<!--\s*⚡L([\s\S]*?)-->/.exec(raw);
  let hasDelta = false;
  let deltaChars = 0;

  if (deltaMatch) {
    hasDelta = true;
    const parsed = parseDeltaBlock(deltaMatch[1]);
    deltaChars = parsed.chars.length;
    if (!parsed.t && !parsed.loc && !deltaChars) {
      issues.push('พบบล็อก ⚡S แต่รูปแบบภายในอ่านเวลา/ตัวละครไม่ได้');
      checks.push({ key: 'state', label: '⚡S', state: 'err', ok: false, detail: 'รูปแบบผิด/ว่าง' });
    } else {
      checks.push({
        key: 'state',
        label: '⚡S',
        state: 'ok',
        ok: true,
        detail: `ครบ (${deltaChars} ตัวละคร${parsed.t ? ' · มีเวลา' : ''})`,
      });
    }
  } else if (expectState) {
    missing.push('บล็อก ⚡S');
    checks.push({ key: 'state', label: '⚡S', state: 'miss', ok: false, detail: 'ขาดบล็อกสภาพตัวละคร' });
  } else if (ledgerMatch) {
    checks.push({ key: 'state', label: '⚡L', state: 'ok', ok: true, detail: 'พบ Ledger ⚡L' });
  }

  /* ── Pillar 3: Scene & UI Tags ── */
  const tagMatches = [...raw.matchAll(/\[([A-Z][A-Z0-9_]{1,14})\|/g)].map((m) => m[1]);
  const uniqueTags = [...new Set(tagMatches)];
  const hasLoc = uniqueTags.includes('LOC') || uniqueTags.includes('LOCS') || uniqueTags.includes('MOVE');
  const expectLoc = isPresetPromptEnabled('pl-mod-tag_plain') === true;

  if (expectLoc && !hasLoc) {
    missing.push('แท็ก [LOC]');
    checks.push({ key: 'tags', label: 'แท็กฉาก', state: 'miss', ok: false, detail: 'ขาด [LOC] นำฉาก' });
  } else {
    checks.push({
      key: 'tags',
      label: 'แท็กฉาก',
      state: 'ok',
      ok: true,
      detail: uniqueTags.length ? `${uniqueTags.length} แท็ก (${uniqueTags.slice(0, 3).join(', ')})` : 'ไม่มีแท็กเสริม',
    });
  }

  /* ── Pillar 4: Thai Prose Lint ── */
  const prose = stripAllCotAndTags(raw);
  if (prose.length < 30) {
    issues.push('เนื้อเรื่องหลักสั้นผิดปกติหรือว่างเปล่า');
  }
  if (cfg.cognition.thaiLint) {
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
  checks.push({
    key: 'lint',
    label: 'ภาษาไทย',
    state: lint.length ? 'err' : 'ok',
    ok: lint.length === 0,
    detail: lint.length ? `${lint.length} จุดเตือน` : 'สะอาดเรียบร้อย',
  });

  /* ── Overall Verdict & Concise Summary ── */
  let status = 'pass';
  if (issues.length > 0 || lint.length > 0) {
    status = 'warn';
  } else if (missing.length > 0) {
    status = 'partial';
  } else if (!hasVisibleCoT && hasNativeReasoning) {
    status = 'native';
  }

  let summary = '';
  if (status === 'pass' || status === 'native') {
    const bits = [];
    if (hasVisibleCoT) bits.push('CoT ✓');
    else if (hasNativeReasoning) bits.push('Native ✓');
    if (hasDelta) bits.push(`⚡S ✓ (${deltaChars})`);
    if (uniqueTags.length) bits.push(`${uniqueTags.length} แท็ก`);
    summary = bits.join(' · ') || 'ครบถ้วน';
  } else if (status === 'partial') {
    summary = `ขาด ${missing.join(', ')}`;
  } else {
    const errs = [...missing.map((m) => `ขาด ${m}`), ...issues, ...lint];
    summary = clip(errs[0] || `พบปัญหา ${errs.length} จุด`, 48);
  }

  const result = {
    mid,
    status,
    summary,
    thinker: thinker ? thinker.label : 'ไม่มี Thinker เปิดอยู่',
    tier: thinker?.tier || 'NONE',
    archetype: thinker?.archetype || 'NONE',
    hasVisibleCoT,
    hasNativeReasoning,
    hasDelta,
    deltaChars,
    tags: uniqueTags,
    proseChars: prose.length,
    cotTag: cotMatch ? cotMatch[1] : null,
    cotChars: cotText.length,
    checks,
    missing,
    issues,
    lint,
    healedAction: 'none',
    excerpt: clip(prose, 72),
    ts: Date.now(),
  };

  _lastAudit = result;
  return result;
}

/**
 * Scan all existing AI messages in the current chat to populate the Turn Audit Overview Report!
 */
export function scanAllChatTurns() {
  const chat = getChat();
  const meta = getChatMeta();
  const results = [];

  for (let mid = 0; mid < chat.length; mid++) {
    const msg = chat[mid];
    if (!msg || msg.is_user || msg.is_system || !msg.mes) continue;
    const a = auditMessage(msg, mid);
    results.push(a);
  }

  // Newest first, capped at MAX_AUDIT_LOG
  const ordered = results.reverse().slice(0, MAX_AUDIT_LOG);
  if (meta) {
    meta.auditLog = ordered;
    saveChatMeta();
  }
  if (ordered.length) _lastAudit = ordered[0];
  return ordered;
}

/**
 * Full pipeline called on MESSAGE_RECEIVED:
 * 1. Smart Tag Recovery (if silentHeal enabled)
 * 2. 4-Pillar Turn Audit + Thai Lint
 * 3. Persist per-turn report to meta.auditLog + emit notification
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
  if (healedAction !== 'none' && (audit.status === 'pass' || audit.status === 'ok')) {
    audit.status = 'healed';
  }

  const meta = getChatMeta();
  if (meta) {
    meta.thinkStats.total++;
    if (audit.hasVisibleCoT) meta.thinkStats.visible++;
    else if (audit.hasNativeReasoning) meta.thinkStats.native++;
    if (healedAction !== 'none') meta.thinkStats.recovered++;
  }
  recordAuditToLog(audit);

  _lastAudit = audit;
  bus.emit('cognition-audit', audit);
  return audit;
}
