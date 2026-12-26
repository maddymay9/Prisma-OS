/**
 * PRISMA OS v3.0 — Tab 1: Preset Hub (Hierarchical ╭ Sections · ୨୧ Subgroups · ┄ Hints)
 */

import { esc } from '../../core/utils.js';
import {
  canUndoPlan,
  getLastScan,
  scanPreset,
  togglePromptItem,
  undoLastMutation,
} from '../../engines/preset-hub.js';

let _query = '';
let _onlyOn = false;
const _folded = new Set();

export function renderHubTab(container, ui) {
  const scan = getLastScan();

  if (!scan || !scan.ok) {
    container.innerHTML = `
      <div class="plm-box">
        <div class="plm-box-title">ไม่พบพรีเซ็ตที่ใช้งานอยู่</div>
        <p class="plm-meta" style="margin:8px 0 12px">กรุณาเลือกพรีเซ็ต PRISMA LUMINARY ใน SillyTavern แล้วกดสแกนใหม่</p>
        <button class="plm-btn acc" data-act="rescan">สแกนพรีเซ็ตใหม่</button>
      </div>`;
    container.querySelector('[data-act="rescan"]')?.addEventListener('click', async () => {
      await scanPreset();
      renderHubTab(container, ui);
    });
    return;
  }

  const activeT = scan.activeThinkers[0];
  const syncStatus = scan.diagnostics.some((d) => d.level === 'err')
    ? 'err'
    : scan.diagnostics.some((d) => d.level === 'warn')
    ? 'warn'
    : 'ok';

  const q = _query.trim().toLowerCase();

  let sectionsHTML = '';
  for (const sec of scan.sections) {
    const visibleItems = sec.items.filter((entry) => {
      if (entry.kind !== 'item') return !q && !_onlyOn;
      if (_onlyOn && !entry.enabled) return false;
      if (q && !`${entry.name} ${entry.id} ${entry.preview}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!visibleItems.length) continue;

    const isFold = _folded.has(sec.id) && !q;
    let bodyHTML = '';

    for (const entry of visibleItems) {
      if (entry.kind === 'subgroup') {
        bodyHTML += `<div class="plm-sub-hd"><span>୨୧ ${esc(entry.title)}</span></div>`;
      } else if (entry.kind === 'hint') {
        bodyHTML += `<div class="plm-hint-div"><span>${esc(entry.title)}</span></div>`;
      } else if (entry.kind === 'divider') {
        bodyHTML += `<div class="plm-hint-div"></div>`;
      } else {
        const ctl = entry.xg
          ? `<span class="plm-radio${entry.enabled ? ' on' : ''}" title="${esc(entry.xgLabel)}"></span>`
          : `<span class="plm-sw${entry.enabled ? ' on' : ''}"></span>`;

        bodyHTML += `
          <div class="plm-item${entry.enabled ? ' on' : ''}${entry.isSub ? ' is-sub' : ''}" data-pid="${esc(entry.id)}">
            ${ctl}
            <div class="plm-item-tx">
              <div class="plm-item-name">${esc(entry.name)}</div>
              ${entry.preview ? `<div class="plm-item-desc">${esc(entry.preview)}</div>` : ''}
              <div class="plm-item-meta">${entry.thinker ? `${entry.thinker.tier} · ${entry.thinker.archetype}` : entry.xg ? entry.xgLabel : entry.id} · ${entry.chars.toLocaleString()} chars</div>
            </div>
          </div>`;
      }
    }

    sectionsHTML += `
      <section class="plm-sec${isFold ? ' fold' : ''}" data-sec="${esc(sec.id)}">
        <div class="plm-sec-hd">
          <span class="plm-sec-chev">▾</span>
          <div class="plm-sec-title">${esc(sec.title)}</div>
          <div class="plm-sec-count"><b>${sec.onCount}</b> / ${sec.totalCount}</div>
        </div>
        <div class="plm-sec-body">${bodyHTML}</div>
      </section>`;
  }

  const diagHTML = scan.diagnostics
    .map(
      (d, idx) => `
      <div class="plm-diag-item ${d.level === 'err' || d.level === 'warn' ? 'warn' : 'ok'}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong>${esc(d.title)}</strong>
          ${d.fix ? `<button class="plm-btn sm acc" data-fix="${idx}">${esc(d.fixLabel || 'แก้ไขอัตโนมัติ')}</button>` : ''}
        </div>
        <div class="plm-meta" style="margin-top:4px">${esc(d.detail)}</div>
      </div>`
    )
    .join('');

  container.innerHTML = `
    <div class="plm-sync ${syncStatus}">
      <div class="plm-sync-tx">
        <b>${esc(scan.name)} · เปิดอยู่ ${scan.enabledCount} / ${scan.total} รายการ</b>
        <span>${activeT ? `Thinker ปัจจุบัน: ${esc(activeT.label)} (หุ้มด้วย Runtime Layer ไม่แก้ต้นฉบับ)` : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต'}</span>
      </div>
      <div class="plm-toolbar">
        ${canUndoPlan() ? `<button class="plm-btn sm" data-act="undo">ย้อนกลับ</button>` : ''}
        <button class="plm-btn sm" data-act="rescan">ซิงก์</button>
      </div>
    </div>

    ${diagHTML}

    <div class="plm-toolbar">
      <input class="plm-in" style="flex:1;min-width:180px" placeholder="ค้นหาโมดูล, Thinker, สไตล์, UI..." value="${esc(_query)}" data-act="search" />
      <button class="plm-btn${_onlyOn ? ' acc' : ''}" data-act="only-on">${_onlyOn ? 'กำลังแสดงเฉพาะที่เปิด' : 'เฉพาะที่เปิด'}</button>
      <button class="plm-btn" data-act="fold-all">${_folded.size ? 'กางทั้งหมด' : 'พับทั้งหมด'}</button>
    </div>

    ${sectionsHTML || `<div class="plm-box"><p class="plm-meta">ไม่พบรายการที่ตรงกับคำค้นหา</p></div>`}
  `;

  // Bindings
  const searchEl = container.querySelector('[data-act="search"]');
  searchEl?.addEventListener('input', (e) => {
    _query = e.target.value;
    renderHubTab(container, ui);
    const nextIn = container.querySelector('[data-act="search"]');
    if (nextIn) {
      nextIn.focus();
      nextIn.setSelectionRange(_query.length, _query.length);
    }
  });

  container.querySelector('[data-act="only-on"]')?.addEventListener('click', () => {
    _onlyOn = !_onlyOn;
    renderHubTab(container, ui);
  });

  container.querySelector('[data-act="fold-all"]')?.addEventListener('click', () => {
    if (_folded.size) _folded.clear();
    else scan.sections.forEach((s) => _folded.add(s.id));
    renderHubTab(container, ui);
  });

  container.querySelector('[data-act="rescan"]')?.addEventListener('click', async () => {
    await scanPreset();
    ui.refreshHeader();
    renderHubTab(container, ui);
    ui.snack('ซิงก์โครงสร้างพรีเซ็ตล่าสุดแล้ว', 'ok');
  });

  container.querySelector('[data-act="undo"]')?.addEventListener('click', async () => {
    await undoLastMutation();
    ui.refreshHeader();
    renderHubTab(container, ui);
    ui.snack('ย้อนกลับการเปลี่ยนแปลงพรีเซ็ตแล้ว', 'ok');
  });

  container.querySelectorAll('[data-fix]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = parseInt(btn.getAttribute('data-fix') || '-1', 10);
      const d = scan.diagnostics[idx];
      if (d?.fix) {
        await d.fix();
        ui.refreshHeader();
        renderHubTab(container, ui);
        ui.snack('แก้ไขความขัดแย้งเรียบร้อย', 'ok');
      }
    });
  });

  container.querySelectorAll('.plm-sec-hd').forEach((hd) => {
    hd.addEventListener('click', () => {
      const secId = hd.parentElement?.getAttribute('data-sec');
      if (!secId) return;
      if (_folded.has(secId)) _folded.delete(secId);
      else _folded.add(secId);
      hd.parentElement.classList.toggle('fold');
    });
  });

  container.querySelectorAll('.plm-item[data-pid]').forEach((row) => {
    row.addEventListener('click', async () => {
      const id = row.getAttribute('data-pid');
      const res = await togglePromptItem(id);
      if (res.ok) {
        ui.refreshHeader();
        renderHubTab(container, ui);
        if (res.autoOff?.length) {
          ui.snack(`สลับอัตโนมัติ (ปิดตัวซ้ำ ${res.autoOff.length} รายการ)`, 'ok');
        }
      }
    });
  });
}
