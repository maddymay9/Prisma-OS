/**
 * PRISMA OS v3.0 — Tab 1: Preset Hub (Lazy-Collapsed Zero-Lag Virtual Sections)
 *
 * Performance Architecture:
 * - Sections start COLLAPSED by default (_expanded = new Set()) so opening a
 *   247-prompt preset like PRISMA_LUMINARY renders ~10 lightweight section headers
 *   (< 50 DOM nodes) in < 2ms instead of 1,800+ nodes & 247 listeners!
 * - Collapsed sections emit an empty body; items are rendered on demand when expanded
 *   or when searching.
 * - Uses ONE delegated click listener on the hub wrapper + debounced search that
 *   patches only the list container so mobile Android keyboards never lose focus.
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
const _expanded = new Set();
let _searchTimer = null;

function buildSectionBodyHTML(sec, visibleItems) {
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
  return bodyHTML;
}

function getVisibleItems(sec, q, onlyOn) {
  return sec.items.filter((entry) => {
    if (entry.kind !== 'item') return !q && !onlyOn;
    if (onlyOn && !entry.enabled) return false;
    if (q && !`${entry.name} ${entry.id} ${entry.preview}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function buildSectionsHTML(scan) {
  const q = _query.trim().toLowerCase();
  let sectionsHTML = '';

  for (const sec of scan.sections) {
    const visibleItems = getVisibleItems(sec, q, _onlyOn);
    if (!visibleItems.length) continue;

    // Auto-expand when user is actively searching; otherwise lazy-collapsed!
    const isExpanded = Boolean(q) || _expanded.has(sec.id);
    const bodyHTML = isExpanded ? buildSectionBodyHTML(sec, visibleItems) : '';

    sectionsHTML += `
      <section class="plm-sec${isExpanded ? '' : ' fold'}" data-sec="${esc(sec.id)}">
        <div class="plm-sec-hd" data-act="toggle-sec" data-sec="${esc(sec.id)}">
          <span class="plm-sec-chev">▾</span>
          <div class="plm-sec-title">${esc(sec.title)}</div>
          <div class="plm-sec-count"><b>${sec.onCount}</b> / ${sec.totalCount}</div>
        </div>
        <div class="plm-sec-body">${bodyHTML}</div>
      </section>`;
  }

  return sectionsHTML || `<div class="plm-box"><p class="plm-meta">ไม่พบรายการที่ตรงกับคำค้นหา</p></div>`;
}

export function renderHubTab(container, ui) {
  const scan = getLastScan();

  if (!scan || !scan.ok) {
    container.innerHTML = `
      <div class="plm-box">
        <div class="plm-box-title">กำลังเชื่อมต่อหรือยังไม่ได้สแกนพรีเซ็ต</div>
        <p class="plm-meta" style="margin:8px 0 12px">กรุณาเลือกพรีเซ็ต PRISMA LUMINARY ใน SillyTavern แล้วกดสแกนใหม่</p>
        <button type="button" class="plm-btn acc" data-act="rescan">สแกนพรีเซ็ตใหม่</button>
      </div>`;
    container.querySelector('[data-act="rescan"]')?.addEventListener('click', async () => {
      await scanPreset();
      ui.refreshHeader();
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

  const diagHTML = scan.diagnostics
    .map(
      (d, idx) => `
      <div class="plm-diag-item ${d.level === 'err' || d.level === 'warn' ? 'warn' : 'ok'}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong>${esc(d.title)}</strong>
          ${d.fix ? `<button type="button" class="plm-btn sm acc" data-fix="${idx}">${esc(d.fixLabel || 'แก้ไขอัตโนมัติ')}</button>` : ''}
        </div>
        <div class="plm-meta" style="margin-top:4px">${esc(d.detail)}</div>
      </div>`
    )
    .join('');

  const allExpanded = scan.sections.length > 0 && _expanded.size >= scan.sections.length;

  container.innerHTML = `
    <div class="plm-hub-root" style="display:flex;flex-direction:column;gap:12px;min-width:0">
      <div class="plm-sync ${syncStatus}">
        <div class="plm-sync-tx">
          <b>${esc(scan.name)} · เปิดอยู่ ${scan.enabledCount} / ${scan.total} รายการ</b>
          <span>${activeT ? `Thinker ปัจจุบัน: ${esc(activeT.label)} (หุ้มด้วย Runtime Layer ไม่แก้ต้นฉบับ)` : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต'}</span>
        </div>
        <div class="plm-toolbar">
          ${canUndoPlan() ? `<button type="button" class="plm-btn sm" data-act="undo">ย้อนกลับ</button>` : ''}
          <button type="button" class="plm-btn sm" data-act="rescan">ซิงก์</button>
        </div>
      </div>

      ${diagHTML}

      <div class="plm-toolbar">
        <input class="plm-in" style="flex:1;min-width:160px" placeholder="ค้นหาโมดูล, Thinker, สไตล์, UI..." value="${esc(_query)}" data-act="search" />
        <button type="button" class="plm-btn${_onlyOn ? ' acc' : ''}" data-act="only-on">${_onlyOn ? 'เฉพาะที่เปิด' : 'เฉพาะที่เปิด'}</button>
        <button type="button" class="plm-btn" data-act="fold-all">${allExpanded ? 'พับทั้งหมด' : 'กางทั้งหมด'}</button>
      </div>

      <div class="plm-hub-list" style="display:flex;flex-direction:column;gap:10px;min-width:0">
        ${buildSectionsHTML(scan)}
      </div>
    </div>
  `;

  const root = container.querySelector('.plm-hub-root');
  const listEl = container.querySelector('.plm-hub-list');
  const searchEl = container.querySelector('[data-act="search"]');

  // Debounced search updates ONLY .plm-hub-list so mobile keyboard stays open & responsive!
  searchEl?.addEventListener('input', (e) => {
    _query = e.target.value;
    clearTimeout(_searchTimer);
    _searchTimer = setTimeout(() => {
      const latest = getLastScan();
      if (latest?.ok && listEl && listEl.isConnected) {
        listEl.innerHTML = buildSectionsHTML(latest);
      }
    }, 120);
  });

  // Single delegated click listener for the entire Preset Hub (0 per-row listener overhead!)
  root?.addEventListener('click', async (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    // 1) Toggle prompt item row
    const itemRow = target.closest('.plm-item[data-pid]');
    if (itemRow) {
      const id = itemRow.getAttribute('data-pid');
      if (!id) return;
      const res = await togglePromptItem(id);
      if (res.ok) {
        ui.refreshHeader();
        renderHubTab(container, ui);
        if (res.autoOff?.length) {
          ui.snack(`สลับอัตโนมัติ (ปิดตัวซ้ำ ${res.autoOff.length} รายการ)`, 'ok');
        }
      }
      return;
    }

    // 2) Lazy-expand / collapse section header
    const secHd = target.closest('[data-act="toggle-sec"]');
    if (secHd) {
      const secId = secHd.getAttribute('data-sec');
      const secEl = secHd.closest('.plm-sec');
      if (!secId || !secEl) return;

      if (_expanded.has(secId)) {
        _expanded.delete(secId);
        secEl.classList.add('fold');
        const body = secEl.querySelector('.plm-sec-body');
        if (body) body.innerHTML = '';
      } else {
        _expanded.add(secId);
        const latest = getLastScan();
        const secData = latest?.sections?.find((s) => s.id === secId);
        const body = secEl.querySelector('.plm-sec-body');
        if (secData && body) {
          const visible = getVisibleItems(secData, _query.trim().toLowerCase(), _onlyOn);
          body.innerHTML = buildSectionBodyHTML(secData, visible);
        }
        secEl.classList.remove('fold');
      }
      return;
    }

    // 3) Diagnostic auto-fix button
    const fixBtn = target.closest('[data-fix]');
    if (fixBtn) {
      const idx = parseInt(fixBtn.getAttribute('data-fix') || '-1', 10);
      const latest = getLastScan();
      const d = latest?.diagnostics?.[idx];
      if (d?.fix) {
        await d.fix();
        ui.refreshHeader();
        renderHubTab(container, ui);
        ui.snack('แก้ไขความขัดแย้งเรียบร้อย', 'ok');
      }
      return;
    }

    // 4) Toolbar buttons
    const actBtn = target.closest('[data-act]');
    if (!actBtn) return;
    const act = actBtn.getAttribute('data-act');

    if (act === 'only-on') {
      _onlyOn = !_onlyOn;
      renderHubTab(container, ui);
    } else if (act === 'fold-all') {
      const latest = getLastScan();
      if (!latest?.ok) return;
      if (_expanded.size >= latest.sections.length) {
        _expanded.clear();
      } else {
        latest.sections.forEach((s) => _expanded.add(s.id));
      }
      renderHubTab(container, ui);
    } else if (act === 'rescan') {
      await scanPreset();
      ui.refreshHeader();
      renderHubTab(container, ui);
      ui.snack('ซิงก์โครงสร้างพรีเซ็ตล่าสุดแล้ว', 'ok');
    } else if (act === 'undo') {
      await undoLastMutation();
      ui.refreshHeader();
      renderHubTab(container, ui);
      ui.snack('ย้อนกลับการเปลี่ยนแปลงพรีเซ็ตแล้ว', 'ok');
    }
  });
}
