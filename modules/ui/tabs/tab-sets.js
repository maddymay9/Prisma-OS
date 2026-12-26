/**
 * PRISMA OS v3.0 — Tab 2: Preset Sets (14 Built-in Sets + Custom Capture + Diff Plan Preview)
 */

import { esc } from '../../core/utils.js';
import {
  buildSetPlan,
  canUndoPlan,
  captureCurrentAsCustomSet,
  commitSetPlan,
  deleteCustomSet,
  getAllSets,
  getLastScan,
  undoLastMutation,
} from '../../engines/preset-hub.js';

export function renderSetsTab(container, ui) {
  const sets = getAllSets();
  const fullSets = sets.filter((s) => s.kind === 'full');
  const partialSets = sets.filter((s) => s.kind === 'partial');
  const customSets = sets.filter((s) => s.kind === 'custom');

  const renderCard = (s) => `
    <div class="plm-set" data-set="${esc(s.id)}">
      <div class="plm-set-top">
        <div class="plm-set-ico">${esc(s.icon || '✨')}</div>
        <div style="flex:1;min-width:0">
          <div class="plm-set-name">${esc(s.name)}</div>
          <div class="plm-set-vibe">${esc(s.vibe || '')}</div>
        </div>
      </div>
      <div class="plm-set-foot">
        <span class="plm-meta">${s.on?.length || 0} โมดูล · ${s.kind === 'full' ? 'ชุดเต็ม' : s.kind === 'custom' ? 'ชุดของฉัน' : 'ชุดเสริม'}</span>
        <div class="plm-toolbar">
          ${s.kind === 'custom' ? `<button class="plm-btn sm danger" data-del="${esc(s.id)}">ลบ</button>` : ''}
          <button class="plm-btn sm acc" data-apply="${esc(s.id)}">ดูแผน &amp; ใช้ชุดนี้</button>
        </div>
      </div>
    </div>`;

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">จัดชุดพรีเซ็ตอย่างปลอดภัย (Atomic Set Planner)</div>
        <div class="plm-toolbar">
          ${canUndoPlan() ? `<button class="plm-btn sm" data-act="undo">ย้อนชุดก่อนหน้า</button>` : ''}
          <button class="plm-btn sm acc" data-act="capture">+ บันทึกชุดจากค่าตอนนี้</button>
        </div>
      </div>
      <p class="plm-meta">ระบบจะตรวจเช็กความต่าง (เปิดเพิ่ม / ปิดออก) และแสดงพรีวิวก่อนสลับจริง พร้อมปุ่มย้อนกลับได้เสมอ</p>
    </div>

    <div class="plm-sub-hd"><span>ชุดเต็ม (Full Bundles · ${fullSets.length})</span><span class="plm-sub-rule">ตั้งค่าใหม่ทั้งพรีเซ็ต</span></div>
    <div class="plm-grid-2">${fullSets.map(renderCard).join('')}</div>

    <div class="plm-sub-hd"><span>ชุดเสริมเฉพาะทาง (Partial Boosters · ${partialSets.length})</span><span class="plm-sub-rule">สลับเฉพาะกลุ่มที่เกี่ยวข้อง</span></div>
    <div class="plm-grid-2">${partialSets.map(renderCard).join('')}</div>

    ${
      customSets.length
        ? `<div class="plm-sub-hd"><span>ชุดที่ฉันบันทึกไว้ (${customSets.length})</span></div>
           <div class="plm-grid-2">${customSets.map(renderCard).join('')}</div>`
        : ''
    }
  `;

  container.querySelector('[data-act="undo"]')?.addEventListener('click', async () => {
    await undoLastMutation();
    ui.refreshHeader();
    renderSetsTab(container, ui);
    ui.snack('ย้อนกลับชุดพรีเซ็ตก่อนหน้าแล้ว', 'ok');
  });

  container.querySelector('[data-act="capture"]')?.addEventListener('click', () => {
    ui.openModal({
      title: 'บันทึกค่าที่เปิดอยู่ตอนนี้เป็นชุดใหม่',
      bodyHTML: `
        <div style="display:flex;flex-direction:column;gap:10px">
          <input class="plm-in" id="plm-cset-name" placeholder="ชื่อชุด เช่น แนวจักรๆ วงศ์ๆ ละมุน" />
          <input class="plm-in" id="plm-cset-vibe" placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)" />
        </div>`,
      confirmLabel: 'บันทึกชุดนี้',
      onConfirm: () => {
        const name = document.getElementById('plm-cset-name')?.value?.trim();
        const vibe = document.getElementById('plm-cset-vibe')?.value?.trim();
        if (!name) return false;
        captureCurrentAsCustomSet(name, '✦', vibe);
        renderSetsTab(container, ui);
        ui.snack(`บันทึกชุด "${name}" เรียบร้อย`, 'ok');
        return true;
      },
    });
  });

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-del');
      deleteCustomSet(id);
      renderSetsTab(container, ui);
      ui.snack('ลบชุดที่บันทึกไว้แล้ว');
    });
  });

  container.querySelectorAll('[data-apply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-apply');
      const setDef = sets.find((s) => s.id === id);
      if (!setDef) return;
      const plan = buildSetPlan(setDef);
      const scan = getLastScan();

      const labelOf = (pid) => scan?.byId?.get(pid)?.name || pid;
      ui.openModal({
        title: `${setDef.icon || ''} ยืนยันใช้ชุด "${setDef.name}"`,
        bodyHTML: `
          <p class="plm-meta" style="margin-bottom:10px">${esc(setDef.vibe || '')}</p>
          <div class="plm-kv-grid" style="margin-bottom:10px">
            <div class="plm-stat"><div class="plm-stat-k">จะเปิดเพิ่ม</div><div class="plm-stat-v acc">+${plan.on.length}</div></div>
            <div class="plm-stat"><div class="plm-stat-k">จะปิดออก</div><div class="plm-stat-v">-${plan.off.length}</div></div>
          </div>
          ${
            plan.on.length
              ? `<div class="plm-meta"><b>เปิดเพิ่ม:</b> ${esc(plan.on.slice(0, 8).map(labelOf).join(', '))}${plan.on.length > 8 ? ` และอีก ${plan.on.length - 8}` : ''}</div>`
              : `<div class="plm-meta">รายการทั้งหมดในชุดนี้เปิดอยู่แล้ว</div>`
          }
          ${plan.missing.length ? `<div class="plm-meta" style="margin-top:6px">ข้าม ${plan.missing.length} รายการที่ไม่พบในพรีเซ็ตนี้</div>` : ''}
        `,
        confirmLabel: 'สลับชุดทันที',
        onConfirm: async () => {
          await commitSetPlan(plan);
          ui.refreshHeader();
          renderSetsTab(container, ui);
          ui.snack(`ใช้ชุด "${setDef.name}" แล้ว (+${plan.on.length} / -${plan.off.length})`, 'ok');
          return true;
        },
      });
    });
  });
}
