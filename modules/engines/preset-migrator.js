/**
 * PRISMA OS v3.0 — Preset Migrator & Security Cleaner
 *
 * Non-destructively upgrades any Prisma Luminary SillyTavern preset (.json) to
 * v18.8+ (PRISMA OS v3.0 Ready):
 *  1. Strips legacy embedded Tavern Helper PRISMA OS Core scripts (prevents collisions + removes embedded API keys).
 *  2. Deep-scans & redacts any accidental API keys / Bearer tokens before export.
 *  3. Clears `assistant_prefill` so Reverse Proxies never strip CoT or leave unclosed `<prisma_cot>`.
 *  4. Converts trailing `fn-core-jailbreak` role from `"assistant"` -> `"system"` (keeps 100% content untouched).
 *  5. Upgrades `pl-cot-start-lock` (FINAL OUTPUT CONTRACT) to Proxy-Safe `role: "user"` (Depth 0) + Anti-Prose-Leak guard.
 *  6. Syncs `prompts[].enabled` with `prompt_order` (fixes mismatched Turbo Thinker flags).
 *  7. Preserves 100% of all 12 Thinkers, dividers/hierarchy (`╭` / `୨୧`), and all 50 Regex scripts + `baibaiToolkit` groups.
 */

const SECRET_RE = /(?:AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._-]{24,})/g;

export const DISPLAY_CARD_REGEX_RE =
  /^(?:PL-TAG|PL-MIND|PL-MEDIA|PL-ROOM|PL-GADGET|PL-ROW|PL-CLOSE)|PL-CLEAN\s+พับ\s*<prisma_cot>/i;
export const PROMPT_CLEAN_REGEX_RE = /^PL-CLEAN\s+(?!พับ\s*<prisma_cot>)/i;

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function sanitizeSecretsInPlace(node, stats) {
  if (typeof node === 'string') {
    SECRET_RE.lastIndex = 0;
    if (SECRET_RE.test(node)) {
      SECRET_RE.lastIndex = 0;
      const matches = node.match(SECRET_RE) || [];
      stats.secretsRedacted += matches.length;
      return node.replace(SECRET_RE, '');
    }
    return node;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      node[i] = sanitizeSecretsInPlace(node[i], stats);
    }
    return node;
  }
  if (node && typeof node === 'object') {
    for (const k of Object.keys(node)) {
      node[k] = sanitizeSecretsInPlace(node[k], stats);
    }
  }
  return node;
}

/**
 * Upgrade a Prisma Luminary preset JSON object safely.
 * @param {object} rawPreset
 * @param {{ disableCardRegexes?: boolean, keepPromptCleanRegexes?: boolean }} [options]
 */
export function upgradePrismaPreset(rawPreset, options = {}) {
  if (!rawPreset || typeof rawPreset !== 'object' || !Array.isArray(rawPreset.prompts)) {
    throw new Error('ไฟล์นี้ไม่ใช่ SillyTavern Chat Completion Preset (ไม่พบฟิลด์ prompts)');
  }

  const { disableCardRegexes = false } = options;
  const preset = deepClone(rawPreset);
  const beforeBytes = JSON.stringify(rawPreset).length;

  const report = {
    beforeBytes,
    afterBytes: 0,
    savedBytes: 0,
    removedTavernScripts: [],
    secretsRedacted: 0,
    clearedPrefill: false,
    previousPrefill: '',
    fixedJailbreakRole: false,
    upgradedOutputContract: false,
    syncedEnabledFlags: 0,
    totalPrompts: preset.prompts.length,
    totalRegexes: Array.isArray(preset.extensions?.regex_scripts) ? preset.extensions.regex_scripts.length : 0,
    cardRegexesDisabled: 0,
    thinkersPreserved: 0,
  };

  /* 1. Strip legacy PRISMA OS Tavern Helper scripts (prevents collision & removes embedded engine.key) */
  const th = preset.extensions?.tavern_helper;
  if (th) {
    if (Array.isArray(th.scripts)) {
      const kept = [];
      for (const sc of th.scripts) {
        const name = String(sc?.name || '');
        const content = String(sc?.content || '');
        const isPrismaLegacy =
          /PRISMA\s+OS|PRISMA\s+LUMINARY\s+OS/i.test(name) ||
          /PRISMA\s+LUMINARY\s+OS|plm-dock|prisma-os/i.test(content.slice(0, 1500));
        if (isPrismaLegacy) {
          report.removedTavernScripts.push(name || sc?.id || 'PRISMA OS Legacy Script');
        } else {
          kept.push(sc);
        }
      }
      if (kept.length > 0) {
        th.scripts = kept;
      } else {
        delete preset.extensions.tavern_helper;
      }
    } else if (Array.isArray(th)) {
      const scriptsEntry = th.find((entry) => Array.isArray(entry) && entry[0] === 'scripts' && Array.isArray(entry[1]));
      if (scriptsEntry) {
        scriptsEntry[1] = scriptsEntry[1].filter((sc) => {
          const isPrismaLegacy = /PRISMA\s+OS|PRISMA\s+LUMINARY/i.test(String(sc?.name || ''));
          if (isPrismaLegacy) report.removedTavernScripts.push(String(sc?.name || sc?.id || 'PRISMA OS Legacy Script'));
          return !isPrismaLegacy;
        });
        if (scriptsEntry[1].length === 0) {
          delete preset.extensions.tavern_helper;
        }
      }
    }
  }

  /* 2. Clear `assistant_prefill` so Reverse Proxies never strip CoT or emit unclosed `<prisma_cot>` */
  if (typeof preset.assistant_prefill === 'string' && preset.assistant_prefill.trim()) {
    report.previousPrefill = preset.assistant_prefill;
    preset.assistant_prefill = '';
    report.clearedPrefill = true;
  }

  /* 3. Fix trailing `fn-core-jailbreak` role: "assistant" -> "system" (keeps 100% content verbatim) */
  const jb = preset.prompts.find((p) => p.identifier === 'fn-core-jailbreak');
  if (jb && jb.role === 'assistant') {
    jb.role = 'system';
    report.fixedJailbreakRole = true;
  }

  /* 4. Upgrade `pl-cot-start-lock` (FINAL OUTPUT CONTRACT) to Proxy-Safe Depth-0 `role: "user"` */
  const lock = preset.prompts.find((p) => p.identifier === 'pl-cot-start-lock');
  if (lock) {
    lock.role = 'user';
    lock.injection_position = 1;
    lock.injection_depth = 0;
    if (typeof lock.content === 'string') {
      let nextContent = lock.content.replace(/FINAL OUTPUT CONTRACT v18\.7/g, 'FINAL OUTPUT CONTRACT v18.8 · PRISMA OS v3.0');
      if (!/concise analytical notes/i.test(nextContent)) {
        nextContent = nextContent.replace(
          /(1\. The reply MUST begin with[\s\S]*?case-specific content\.)/,
          '$1 Keep thinking notes concise (bullet/fragment style — never draft narrative prose sentences inside <prisma_cot>).'
        );
      }
      lock.content = nextContent;
    }
    report.upgradedOutputContract = true;
  }

  /* 5. Sync `prompts[].enabled` with primary `prompt_order` (fixes Turbo Thinkers enabled mismatch) */
  const primaryOrder =
    (Array.isArray(preset.prompt_order) &&
      (preset.prompt_order.find((o) => o.character_id === 100001) || preset.prompt_order[0])) ||
    null;

  if (primaryOrder && Array.isArray(primaryOrder.order)) {
    const orderMap = new Map(primaryOrder.order.map((item) => [item.identifier, Boolean(item.enabled)]));
    for (const p of preset.prompts) {
      if (orderMap.has(p.identifier)) {
        const expected = orderMap.get(p.identifier);
        if (Boolean(p.enabled) !== expected) {
          p.enabled = expected;
          report.syncedEnabledFlags++;
        }
      }
    }
  }

  /* Count preserved Thinkers */
  const thinkerRe = /thinker/i;
  report.thinkersPreserved = preset.prompts.filter(
    (p) => thinkerRe.test(String(p.name || '')) && (String(p.content || '').length > 500)
  ).length;

  /* 6. Optional: pre-disable legacy card display Regexes if user wants pure Native Cards out of the box */
  if (disableCardRegexes && Array.isArray(preset.extensions?.regex_scripts)) {
    for (const rx of preset.extensions.regex_scripts) {
      const name = String(rx.scriptName || '');
      if (PROMPT_CLEAN_REGEX_RE.test(name)) continue;
      if (DISPLAY_CARD_REGEX_RE.test(name) && !rx.disabled) {
        rx.disabled = true;
        report.cardRegexesDisabled++;
      }
    }
  }

  /* 7. Deep secret sanitizer sweep across the entire preset JSON */
  sanitizeSecretsInPlace(preset, report);

  report.afterBytes = JSON.stringify(preset).length;
  report.savedBytes = Math.max(0, report.beforeBytes - report.afterBytes);

  return { upgraded: preset, report };
}

/**
 * Trigger a clean client-side JSON file download in the browser.
 */
export function downloadJsonFile(data, filename = 'PRISMA_LUMINARY_v18_8_Clean.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
