/**
 * PRISMA OS v3.2 — Tab 6: Smart Cognition v2.2 & Full Per-Turn Audit Overview Report
 */

import { getChatMeta, getConfig, saveConfig } from '../../core/st-bridge.js';
import { clockStr, esc } from '../../core/utils.js';
import {
  buildFreshTurnGuard,
  buildProxySafeContract,
  getActiveCotTag,
  getAuditLog,
  getLastAudit,
  scanAllChatTurns,
} from '../../engines/cognition.js';
import { getActiveThinker } from '../../engines/preset-hub.js';
import { hydrateVisibleChat } from '../../renderers/native-renderer.js';

let _auditFilter = 'all';

function statusBadge(status) {
  if (status === 'pass' || status === 'ok' || status === 'native') {
    return `<span class="plm-chk-pill ok">✓ ครบถ้วน</span>`;
  }
  if (status === 'healed') {
    return `<span class="plm-chk-pill ok">✓ ซ่อมแท็กแล้ว</span>`;
  }
  if (status === 'partial') {
    return `<span class="plm-chk-pill miss">⚠ ขาดบางส่วน</span>`;
  }
  return `<span class="plm-chk-pill err">✕ พบปัญหา</span>`;
}

export function renderCognitionTab(container, ui) {
  const cfg = getConfig();
  const c = cfg.cognition;
  const thinker = getActiveThinker();
  const audit = getLastAudit();
  const log = getAuditLog();
  const stats = getChatMeta()?.thinkStats || { total: 0, visible: 0, native: 0, recovered: 0 };

  // Compute overview summary from per-turn log
  const cntPass = log.filter((a) => ['pass', 'ok', 'native', 'healed'].includes(a.status)).length;
  const cntPartial = log.filter((a) => a.status === 'partial').length;
  const cntWarn = log.filter((a) => a.status === 'warn').length;

  const filteredLog = log.filter((a) => {
    if (_auditFilter === 'pass') return ['pass', 'ok', 'native', 'healed'].includes(a.status);
    if (_auditFilter === 'partial') return a.status === 'partial';
    if (_auditFilter === 'warn') return a.status === 'warn';
    return true;
  });

  const swRow = (key, title, desc, val) => `
    <div class="plm-row">
      <div class="plm-row-tx">
        <b>${title}</b>
        <span>${desc}</span>
      </div>
      <div class="plm-sw${val ? ' on' : ''}" data-csw="${key}"></div>
    </div>`;

  const curToastMode = c.islandToast === 'calm' ? 'all' : (c.islandToast || 'all');

  const logRowsHTML = filteredLog.length
    ? filteredLog
        .map((a) => {
          const pills = (a.checks || [])
            .map(
              (ch) =>
                `<span class="plm-chk-pill ${ch.state === 'ok' ? 'ok' : ch.state === 'miss' ? 'miss' : ch.state === 'err' ? 'err' : ''}" title="${esc(ch.detail)}">${
                  ch.ok ? '✓' : ch.state === 'miss' ? '!' : '✕'
                } ${esc(ch.label)}</span>`
            )
            .join('');
          const notes = [
            ...(a.missing || []).map((m) => `ขาด: ${m}`),
            ...(a.issues || []),
            ...(a.lint || []).map((l) => `ภาษา: ${l}`),
          ];
          return `
            <div class="plm-audit-row ${esc(a.status)}">
              <div class="plm-audit-hd">
                <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                  <strong style="font-size:12.5px">เทิร์น #${a.mid >= 0 ? a.mid : '—'}</strong>
                  ${statusBadge(a.status)}
                </div>
                <span class="plm-meta" style="font-size:11px">${a.ts ? clockStr(a.ts) : ''} · ${a.proseChars ? `${a.proseChars} อักษร` : `${a.cotChars} CoT`}</span>
              </div>
              <div class="plm-audit-pills">${pills}</div>
              ${notes.length ? `<div class="plm-meta" style="font-size:11.5px;color:var(--plm-warn)">• ${notes.map(esc).join('<br>• ')}</div>` : ''}
              ${a.excerpt ? `<div class="plm-meta" style="font-size:11px;opacity:.72">“${esc(a.excerpt)}”</div>` : ''}
            </div>`;
        })
        .join('')
    : `<div class="plm-meta" style="padding:8px 2px">${
        log.length
          ? 'ไม่มีเทิร์นในหมวดตัวกรองนี้'
          : 'ยังไม่มีประวัติการตรวจเทิร์น — กดปุ่ม "สแกนทุกเทิร์นในแชท" เพื่อดูภาพรวมย้อนหลังได้ทันที'
      }</div>`;

  container.innerHTML = `
    <div class="plm-sync ${thinker ? 'ok' : 'warn'}">
      <div class="plm-sync-tx">
        <b>${thinker ? `Active Thinker: ${esc(thinker.label)}` : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต'}</b>
        <span>ตรวจครบ 4 แกนทุกเทิร์น (CoT · ⚡S · แท็กฉาก · ภาษาไทย) โดยไม่แตะพรอมต์ Thinker ทั้ง 12 ตัว</span>
      </div>
      <button type="button" class="plm-btn sm" data-act="preview-contract">ดูสัญญา Depth-0</button>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">รายงานภาพรวมแต่ละเทิร์น (Turn Audit Report)</div>
        <button type="button" class="plm-btn sm acc" data-act="scan-all">สแกนทุกเทิร์นในแชท</button>
      </div>

      <div class="plm-kv-grid cols-4" style="margin-bottom:10px">
        <div class="plm-stat"><div class="plm-stat-k">สแกนแล้ว</div><div class="plm-stat-v">${log.length}</div></div>
        <div class="plm-stat"><div class="plm-stat-k">ครบถ้วน ✓</div><div class="plm-stat-v acc">${cntPass}</div></div>
        <div class="plm-stat"><div class="plm-stat-k">ขาดบางส่วน</div><div class="plm-stat-v" style="color:var(--plm-warn)">${cntPartial}</div></div>
        <div class="plm-stat"><div class="plm-stat-k">พบปัญหา</div><div class="plm-stat-v" style="color:var(--plm-err)">${cntWarn}</div></div>
      </div>

      <div class="plm-chips" style="margin-bottom:10px">
        ${[
          ['all', `ทั้งหมด (${log.length})`],
          ['pass', `ครบถ้วน (${cntPass})`],
          ['partial', `ขาดบางส่วน (${cntPartial})`],
          ['warn', `พบปัญหา (${cntWarn})`],
        ]
          .map(([id, lbl]) => `<button type="button" class="plm-chip${_auditFilter === id ? ' on' : ''}" data-af="${id}">${lbl}</button>`)
          .join('')}
      </div>

      <div class="plm-audit-list">
        ${logRowsHTML}
      </div>

      ${
        audit
          ? `<div class="plm-meta" style="margin-top:8px;font-size:11px">สถิติสะสม: ตรวจแล้ว ${stats.total} · Visible CoT ${stats.visible} · Native ${stats.native} · กู้แท็ก ${stats.recovered}</div>`
          : ''
      }
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">Proxy-Safe Runtime &amp; Prose Freshness</div>
        <span class="plm-meta">แท็กใช้งาน: &lt;${esc(getActiveCotTag())}&gt;</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${swRow('on', 'เปิดใช้งาน Smart Cognition v2', 'ตรวจความครบทุกเทิร์น กู้คืนแท็ก CoT และแจ้งเตือนอัตโนมัติ', c.on)}
        ${swRow('proxySafe', 'Proxy-Safe Delivery (Depth-0 role:user + Mechanical Seal)', 'ระงับ assistant_prefill ที่พร็อกซีมักตัดทิ้ง และส่งสัญญาปิดท้ายหลัง chatHistory + jailbreak', c.proxySafe)}
        ${swRow('tagAlias', 'Transparent Tag Alias (<prisma_plan>)', 'เปิดเมื่อใช้ Reverse Proxy ที่แอบตัดหรือกลืนแท็ก <prisma_cot> / <think>', c.tagAlias)}
        ${swRow('conciseFragments', 'Concise Fragment Mode (กัน CoT ร่างนิยายจนสำนวนทื่อ)', 'สั่งให้คิดเป็นหัวข้อย่อกระชับเท่านั้น ห้ามแต่งย่อหน้าไทยใน CoT เพื่อให้บรรยายจริงสดและลื่นไหล', c.conciseFragments)}
        ${swRow('freshTurn', 'Measured <fresh_turn> Anti-Repetition Guard', 'สแกน 3 ตาล่าสุดด้วย JS (0 โทเคน API เพิ่ม) เตือนไม่ให้เปิดฉาก/ปิดท้าย/ใช้สำนวนซ้ำ', c.freshTurn)}
        ${swRow('silentHeal', 'Smart Tag Recovery v2 (ไม่กลืนเนื้อเรื่องไทย)', 'แก้บั๊ก close-eof เดิม — หากเจอแท็กเปิดลอยหน้าเนื้อเรื่องไทยจะลอกแท็กทิ้งอย่างปลอดภัยทันที', c.silentHeal)}
        ${swRow('thaiLint', 'Thai Prose Lint', 'ตรวจหา {{char}} หลุด, OOC อังกฤษ หรือสำนวนซ้ำหนาแน่นในเนื้อเรื่อง', c.thaiLint)}
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd"><div class="plm-box-title">ระดับ Watchdog &amp; การแจ้งเตือนทุกเทิร์น</div></div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="plm-row">
          <div class="plm-row-tx">
            <b>โหมดตรวจ CoT (Tier-Aware)</b>
            <span>Smart ยืดหยุ่นตามพร็อกซี/Native Think · Strict ตรวจครบทุกเฟส · Observe เก็บสถิติเงียบๆ</span>
          </div>
          <div class="plm-seg">
            ${[
              ['smart', 'Smart'],
              ['strict', 'Strict'],
              ['observe', 'Observe'],
            ]
              .map(([v, lbl]) => `<button type="button" class="${c.mode === v ? 'on' : ''}" data-mode="${v}">${lbl}</button>`)
              .join('')}
          </div>
        </div>

        <div class="plm-row">
          <div class="plm-row-tx">
            <b>แถบแจ้งเตือนผลตรวจแต่ละเทิร์น (Dynamic Island)</b>
            <span>แจ้งทุกเทิร์นจะแสดงป้ายสรุป ✓ ครบถ้วน / ⚠ ขาดอะไร แตะดูรายงานได้ทันที</span>
          </div>
          <div class="plm-seg">
            ${[
              ['all', 'ทุกเทิร์น'],
              ['warn_only', 'เมื่อขาด/ผิด'],
              ['dock_only', 'จุดที่ Dock'],
              ['off', 'ปิด'],
            ]
              .map(([v, lbl]) => `<button type="button" class="${curToastMode === v ? 'on' : ''}" data-isl="${v}">${lbl}</button>`)
              .join('')}
          </div>
        </div>

        <div class="plm-row">
          <div class="plm-row-tx">
            <b>ลิ้นชัก Prisma Mind (พับเก็บ CoT ในแชท)</b>
            <span>พับบล็อกคิดเก็บเป็นกล่องสวยงาม ไม่รกหน้าอ่านนิยาย</span>
          </div>
          <div class="plm-sw${c.drawer.enabled ? ' on' : ''}" data-dsw="enabled"></div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-act="scan-all"]')?.addEventListener('click', () => {
    const scanned = scanAllChatTurns();
    renderCognitionTab(container, ui);
    ui.snack(`สแกนประวัติแชทครบ ${scanned.length} เทิร์นเรียบร้อย`, 'ok');
  });

  container.querySelectorAll('[data-af]').forEach((btn) => {
    btn.addEventListener('click', () => {
      _auditFilter = btn.getAttribute('data-af') || 'all';
      renderCognitionTab(container, ui);
    });
  });

  container.querySelectorAll('[data-csw]').forEach((el) => {
    el.addEventListener('click', () => {
      const k = el.getAttribute('data-csw');
      c[k] = !c[k];
      saveConfig();
      renderCognitionTab(container, ui);
    });
  });

  container.querySelector('[data-dsw="enabled"]')?.addEventListener('click', () => {
    c.drawer.enabled = !c.drawer.enabled;
    saveConfig();
    hydrateVisibleChat();
    renderCognitionTab(container, ui);
  });

  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.mode = btn.getAttribute('data-mode');
      saveConfig();
      renderCognitionTab(container, ui);
    });
  });

  container.querySelectorAll('[data-isl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.islandToast = btn.getAttribute('data-isl');
      saveConfig();
      renderCognitionTab(container, ui);
    });
  });

  container.querySelector('[data-act="preview-contract"]')?.addEventListener('click', () => {
    const contract = buildProxySafeContract(thinker);
    const ft = c.freshTurn ? buildFreshTurnGuard() : '';
    ui.openModal({
      title: 'พรีวิว Depth-0 Runtime Contract (ส่งท้ายแชทเป็น role: user)',
      bodyHTML: `<pre class="plm-log" style="max-height:46vh;white-space:pre-wrap">${esc([ft, contract].filter(Boolean).join('\n\n'))}</pre>`,
      confirmLabel: 'ปิดหน้าต่าง',
      hideCancel: true,
    });
  });
}
