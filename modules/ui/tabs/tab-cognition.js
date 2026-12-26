/**
 * PRISMA OS v3.0 — Tab 5: Smart Cognition v2 (Non-Destructive Thinker Runtime Layer)
 */

import { getChatMeta, getConfig, saveConfig } from '../../core/st-bridge.js';
import { esc } from '../../core/utils.js';
import { buildFreshTurnGuard, buildProxySafeContract, getActiveCotTag, getLastAudit } from '../../engines/cognition.js';
import { getActiveThinker } from '../../engines/preset-hub.js';
import { hydrateVisibleChat } from '../../renderers/native-renderer.js';

export function renderCognitionTab(container, ui) {
  const cfg = getConfig();
  const c = cfg.cognition;
  const thinker = getActiveThinker();
  const audit = getLastAudit();
  const stats = getChatMeta()?.thinkStats || { total: 0, visible: 0, native: 0, recovered: 0 };

  const swRow = (key, title, desc, val) => `
    <div class="plm-row">
      <div class="plm-row-tx">
        <b>${title}</b>
        <span>${desc}</span>
      </div>
      <div class="plm-sw${val ? ' on' : ''}" data-csw="${key}"></div>
    </div>`;

  const auditHTML = audit
    ? `
      <div class="plm-diag-item ${audit.status === 'warn' ? 'warn' : 'ok'}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong>ตรวจตาล่าสุด (#${audit.mid >= 0 ? audit.mid : '—'}): ${
            audit.status === 'ok'
              ? 'ผ่านครบถ้วน'
              : audit.status === 'healed'
              ? `ซ่อมแท็กอัตโนมัติ (${esc(audit.healedAction)})`
              : audit.status === 'native'
              ? 'ใช้ Native Reasoning'
              : `พบข้อสังเกต ${audit.issues.length} จุด`
          }</strong>
          <span class="plm-meta">${esc(audit.thinker)} · ${audit.cotChars.toLocaleString()} chars</span>
        </div>
        ${audit.issues.length ? `<div class="plm-meta" style="margin-top:4px;color:var(--plm-warn)">• ${audit.issues.map(esc).join('<br>• ')}</div>` : ''}
        ${audit.lint.length ? `<div class="plm-meta" style="margin-top:4px">Thai Lint: ${audit.lint.map(esc).join(' · ')}</div>` : ''}
      </div>`
    : `<div class="plm-meta">ยังไม่มีผลตรวจข้อความในรอบนี้ — จะทำงานอัตโนมัติเมื่อ AI ตอบกลับ</div>`;

  container.innerHTML = `
    <div class="plm-sync ${thinker ? 'ok' : 'warn'}">
      <div class="plm-sync-tx">
        <b>${thinker ? `Active Thinker: ${esc(thinker.label)}` : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต'}</b>
        <span>ระบบหุ้มด้วย Runtime Layer ตอนส่งออกเท่านั้น — ไม่แก้ไขพรอมต์ Thinker ทั้ง 12 ตัวในพรีเซ็ตต้นฉบับ</span>
      </div>
      <button class="plm-btn sm" data-act="preview-contract">ดูสัญญา Depth-0</button>
    </div>

    <div class="plm-kv-grid cols-4">
      <div class="plm-stat"><div class="plm-stat-k">ตรวจแล้ว</div><div class="plm-stat-v">${stats.total}</div></div>
      <div class="plm-stat"><div class="plm-stat-k">Visible CoT</div><div class="plm-stat-v acc">${stats.visible}</div></div>
      <div class="plm-stat"><div class="plm-stat-k">Native Think</div><div class="plm-stat-v acc2">${stats.native}</div></div>
      <div class="plm-stat"><div class="plm-stat-k">กู้แท็กสำเร็จ</div><div class="plm-stat-v">${stats.recovered}</div></div>
    </div>

    ${auditHTML}

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">Proxy-Safe Runtime &amp; Prose Freshness</div>
        <span class="plm-meta">แท็กใช้งาน: &lt;${esc(getActiveCotTag())}&gt;</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${swRow('on', 'เปิดใช้งาน Smart Cognition v2', 'ควบคุมการส่งสัญญา CoT กู้คืนแท็ก และตรวจสอบคุณภาพข้อความอัตโนมัติ', c.on)}
        ${swRow('proxySafe', 'Proxy-Safe Delivery (Depth-0 role:user + Mechanical Seal)', 'ระงับ assistant_prefill ที่พร็อกซีมักตัดทิ้ง และส่งสัญญาปิดท้ายหลัง chatHistory + jailbreak', c.proxySafe)}
        ${swRow('tagAlias', 'Transparent Tag Alias (<prisma_plan>)', 'เปิดเมื่อใช้ Reverse Proxy ที่แอบตัดหรือกลืนแท็ก <prisma_cot> / <think>', c.tagAlias)}
        ${swRow('conciseFragments', 'Concise Fragment Mode (กัน CoT ร่างนิยายจนสำนวนทื่อ)', 'สั่งให้คิดเป็นหัวข้อย่อกระชับเท่านั้น ห้ามแต่งย่อหน้าไทยใน CoT เพื่อให้บรรยายจริงสดและลื่นไหล', c.conciseFragments)}
        ${swRow('freshTurn', 'Measured <fresh_turn> Anti-Repetition Guard', 'สแกน 3 ตาล่าสุดด้วย JS (0 โทเคน API เพิ่ม) เตือนไม่ให้เปิดฉาก/ปิดท้าย/ใช้สำนวนซ้ำ', c.freshTurn)}
        ${swRow('silentHeal', 'Smart Tag Recovery v2 (ไม่กลืนเนื้อเรื่องไทย)', 'แก้บั๊ก close-eof เดิม — หากเจอแท็กเปิดลอยหน้าเนื้อเรื่องไทยจะลอกแท็กทิ้งอย่างปลอดภัยทันที', c.silentHeal)}
        ${swRow('thaiLint', 'Thai Prose Lint', 'ตรวจหา {{char}} หลุด, OOC อังกฤษ หรือสำนวนซ้ำหนาแน่นในเนื้อเรื่อง', c.thaiLint)}
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd"><div class="plm-box-title">ระดับ Watchdog &amp; การแจ้งเตือน</div></div>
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
              .map(([v, lbl]) => `<button class="${c.mode === v ? 'on' : ''}" data-mode="${v}">${lbl}</button>`)
              .join('')}
          </div>
        </div>

        <div class="plm-row">
          <div class="plm-row-tx">
            <b>แถบแจ้งเตือน Dynamic Island</b>
            <span>ตำแหน่งใต้แถบเมนู ST ไม่บังปุ่มแชท (เลือกซ่อนไว้ที่จุด Dock อย่างเดียวได้)</span>
          </div>
          <div class="plm-seg">
            ${[
              ['calm', 'นุ่มนวล'],
              ['dock_only', 'จุดที่ Dock'],
              ['off', 'ปิด'],
            ]
              .map(([v, lbl]) => `<button class="${c.islandToast === v ? 'on' : ''}" data-isl="${v}">${lbl}</button>`)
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
