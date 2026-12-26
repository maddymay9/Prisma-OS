/**
 * PRISMA OS v3.0 — Tab 7: Scene Director & One-Shot Quick-Steer
 */

import { getConfig, saveConfig } from '../../core/st-bridge.js';
import { esc } from '../../core/utils.js';
import {
  QUICK_BEATS,
  analyzeStagnation,
  armBeat,
  clearPendingBeat,
  getPendingBeat,
  getStagnationAnalysis,
} from '../../engines/director.js';

export function renderDirectorTab(container, ui) {
  const cfg = getConfig();
  const analysis = getStagnationAnalysis();
  const pending = getPendingBeat();

  const statusTone = analysis.level === 'stalled' ? 'err' : analysis.level === 'warming' ? 'warn' : 'ok';
  const statusLabel =
    analysis.level === 'stalled'
      ? `ฉากเริ่มนิ่ง (${analysis.score}/100) — แนะนำกดกระตุ้นฉากด้านล่าง`
      : analysis.level === 'warming'
      ? `เริ่มซ้ำเล็กน้อย (${analysis.score}/100)`
      : `จังหวะเรื่องสดใหม่ดี (${analysis.score}/100)`;

  container.innerHTML = `
    <div class="plm-sync ${statusTone}">
      <div class="plm-sync-tx">
        <b>Scene Momentum Monitor · ${statusLabel}</b>
        <span>${esc(analysis.reasons.join(' · '))}</span>
      </div>
      <button class="plm-btn sm" data-act="recheck">วิเคราะห์ใหม่</button>
    </div>

    ${
      pending
        ? `<div class="plm-box" style="border-color:var(--plm-acc);background:var(--plm-acc-g)">
            <div class="plm-box-hd">
              <div class="plm-box-title">${esc(pending.icon || '🎬')} ตั้งคำสั่ง One-Shot สำหรับตาถัดไปแล้ว: ${esc(pending.label)}</div>
              <button class="plm-btn sm danger" data-act="clear-beat">ยกเลิก</button>
            </div>
            <p class="plm-meta" style="color:var(--plm-text)">${esc(pending.directive)}</p>
            <p class="plm-meta" style="margin-top:6px">จะส่งผลเฉพาะการตอบครั้งถัดไป 1 ตา แล้วล้างออกอัตโนมัติหลัง AI ตอบจบ</p>
          </div>`
        : ''
    }

    <div class="plm-sub-hd"><span>One-Shot Quick-Steer (แตะเพื่อกำกับจังหวะตาถัดไป)</span><span class="plm-sub-rule">ล้างเองหลังครบ 1 ตา</span></div>
    <div class="plm-grid-2">
      ${QUICK_BEATS.map(
        (b) => `
        <div class="plm-set${pending?.id === b.id ? ' active' : ''}">
          <div class="plm-set-top">
            <div class="plm-set-ico">${b.icon}</div>
            <div style="flex:1;min-width:0">
              <div class="plm-set-name">${esc(b.label)}</div>
              <div class="plm-set-vibe">${esc(b.hint)}</div>
            </div>
          </div>
          <div class="plm-set-foot">
            <span class="plm-meta">One-Shot · Depth 0</span>
            <button class="plm-btn sm${pending?.id === b.id ? ' acc' : ''}" data-beat="${b.id}">
              ${pending?.id === b.id ? 'กำลังทำงานตานี้' : 'ใช้ตานี้'}
            </button>
          </div>
        </div>`
      ).join('')}
    </div>

    <div class="plm-box">
      <div class="plm-box-title" style="margin-bottom:8px">กำกับฉากแบบกำหนดเอง (Custom One-Shot Beat)</div>
      <textarea class="plm-ta" id="plm-custom-beat" placeholder="เช่น ฝนเริ่มซาแล้วมีรถลากวิ่งผ่านหน้าร้าน พร้อมคนรู้จักเก่าของหม่อมหลวงภวินทร์เดินเข้ามาทัก..."></textarea>
      <div class="plm-toolbar" style="margin-top:8px;justify-content:flex-end">
        <button class="plm-btn acc" data-act="arm-custom">ตั้งเป็นคำสั่งตาถัดไป</button>
      </div>
    </div>

    <div class="plm-row">
      <div class="plm-row-tx">
        <b>แสดงแถบ Quick-Steer เหนือช่องพิมพ์แชท</b>
        <span>แตะปุ่มเร่งฉาก/หักมุมได้ทันทีจากหน้าแชทโดยไม่ต้องเปิดหน้าต่าง PRISMA OS</span>
      </div>
      <div class="plm-sw${cfg.director.showQuickBar ? ' on' : ''}" data-act="toggle-bar"></div>
    </div>
  `;

  container.querySelector('[data-act="recheck"]')?.addEventListener('click', () => {
    analyzeStagnation();
    renderDirectorTab(container, ui);
    ui.snack('วิเคราะห์ความสดใหม่ของฉากแล้ว', 'ok');
  });

  container.querySelector('[data-act="clear-beat"]')?.addEventListener('click', () => {
    clearPendingBeat();
    ui.refreshSteerBar();
    renderDirectorTab(container, ui);
    ui.snack('ยกเลิกคำสั่งกำกับฉากแล้ว');
  });

  container.querySelectorAll('[data-beat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-beat');
      if (pending?.id === id) {
        clearPendingBeat();
        ui.snack('ยกเลิกคำสั่งกำกับฉากแล้ว');
      } else {
        const armed = armBeat(id);
        ui.snack(`ตั้งคำสั่ง "${armed.label}" สำหรับตาถัดไปแล้ว`, 'ok');
      }
      ui.refreshSteerBar();
      renderDirectorTab(container, ui);
    });
  });

  container.querySelector('[data-act="arm-custom"]')?.addEventListener('click', () => {
    const txt = container.querySelector('#plm-custom-beat')?.value?.trim();
    if (!txt) {
      ui.snack('กรุณาพิมพ์คำสั่งกำกับฉากก่อน', 'err');
      return;
    }
    armBeat(txt);
    ui.refreshSteerBar();
    renderDirectorTab(container, ui);
    ui.snack('ตั้งคำสั่งกำกับฉากเฉพาะตาถัดไปแล้ว', 'ok');
  });

  container.querySelector('[data-act="toggle-bar"]')?.addEventListener('click', () => {
    cfg.director.showQuickBar = !cfg.director.showQuickBar;
    saveConfig();
    ui.refreshSteerBar();
    renderDirectorTab(container, ui);
  });
}
