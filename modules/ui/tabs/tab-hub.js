/**
 * PRISMA OS v3.1 — Tab 1: Editorial Preset Hub
 *
 * Ultra-Clean & Zero-Lag Mobile Architecture:
 * - Lazy-collapsed sections (renders ~8 lightweight section headers in < 2ms).
 * - Collapsible 1-line Diagnostics bar (never eats half the mobile screen).
 * - Sleek hairline list rows with clean titles, unwrapped descriptions & compact token tags.
 * - Surgical in-place DOM patching on toggle (NO full tab re-render, NO scroll jump, ZERO GC churn!).
 */

import { esc } from '../../core/utils.js';
import {
  canUndoPlan,
  getLastScan,
  scanPreset,
  togglePromptItem,
  undoLastMutation,
} from '../../engines/preset-hub.js';
import { autoUpdateAndSwitchPreset } from '../../engines/preset-migrator.js';

let _query = '';
let _onlyOn = false;
let _diagOpen = false;
const _expanded = new Set();
let _searchTimer = null;

function formatTokBadge(entry) {
  if (entry.thinker) {
    const k = entry.estTok >= 1000 ? `${(entry.estTok / 1000).toFixed(1)}k tok` : `${entry.estTok} tok`;
    return `<span class="plm-tok-tag acc">${esc(entry.thinker.tier)}</span><span class="plm-tok-tag">${k}</span>`;
  }
  if (entry.estTok >= 150) {
    const k = entry.estTok >= 1000 ? `${(entry.estTok / 1000).toFixed(1)}k` : `${entry.estTok}`;
    return `<span class="plm-tok-tag">${k} tok</span>`;
  }
  return '';
}

function buildSectionBodyHTML(sec, visibleItems) {
  let bodyHTML = '';
  for (const entry of visibleItems) {
    if (entry.kind === 'subgroup') {
      bodyHTML += `<div class="plm-sub-hd"><span>${esc(entry.title)}</span></div>`;
    } else if (entry.kind === 'hint') {
      bodyHTML += `<div class="plm-hint-div"><span>${esc(entry.title)}</span></div>`;
    } else if (entry.kind === 'divider') {
      bodyHTML += `<div class="plm-list-sep"></div>`;
    } else {
      const ctl = entry.xg
        ? `<span class="plm-radio${entry.enabled ? ' on' : ''}" title="${esc(entry.xgLabel)}"></span>`
        : `<span class="plm-sw${entry.enabled ? ' on' : ''}"></span>`;

      const badges = formatTokBadge(entry);
      bodyHTML += `
        <div class="plm-item${entry.enabled ? ' on' : ''}${entry.isSub ? ' is-sub' : ''}" data-pid="${esc(entry.id)}">
          ${ctl}
          <div class="plm-item-tx">
            <div class="plm-item-top">
              <div class="plm-item-name">${esc(entry.name)}</div>
              ${badges ? `<div class="plm-item-tags">${badges}</div>` : ''}
            </div>
            ${entry.preview ? `<div class="plm-item-desc">${esc(entry.preview)}</div>` : ''}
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
    if (q && !`${entry.name} ${entry.rawName || ''} ${entry.id} ${entry.preview}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

function buildSectionsHTML(scan) {
  const q = _query.trim().toLowerCase();
  let sectionsHTML = '';

  for (const sec of scan.sections) {
    const visibleItems = getVisibleItems(sec, q, _onlyOn);
    if (!visibleItems.length) continue;

    const isExpanded = Boolean(q) || _expanded.has(sec.id);
    const bodyHTML = isExpanded ? buildSectionBodyHTML(sec, visibleItems) : '';

    sectionsHTML += `
      <section class="plm-sec${isExpanded ? '' : ' fold'}" data-sec="${esc(sec.id)}">
        <div class="plm-sec-hd" data-act="toggle-sec" data-sec="${esc(sec.id)}">
          <span class="plm-sec-chev">▾</span>
          <div class="plm-sec-title">${esc(sec.title)}</div>
          <div class="plm-sec-count" data-sec-cnt="${esc(sec.id)}"><b>${sec.onCount}</b> / ${sec.totalCount}</div>
        </div>
        <div class="plm-sec-body">${bodyHTML}</div>
      </section>`;
  }

  return sectionsHTML || `<div class="plm-box"><p class="plm-meta">ไม่พบรายการที่ตรงกับคำค้นหา</p></div>`;
}

function patchHubDomInPlace(container, scan, changedIds) {
  // Update summary line + header without touching scroll position!
  const activeT = scan.activeThinkers[0];
  const syncTitle = container.querySelector('.plm-sync-tx b');
  const syncSub = container.querySelector('.plm-sync-tx span');
  if (syncTitle) syncTitle.textContent = `${scan.name} · เปิดอยู่ ${scan.enabledCount} / ${scan.total}`;
  if (syncSub) {
    syncSub.textContent = activeT
      ? `Thinker: ${activeT.label}`
      : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต';
  }

  // Update only affected row classes & section badges
  for (const id of changedIds) {
    const item = scan.byId.get(id);
    if (!item) continue;
    const row = container.querySelector(`.plm-item[data-pid="${CSS.escape(id)}"]`);
    if (row) {
      row.classList.toggle('on', item.enabled);
      const ctl = row.querySelector('.plm-sw, .plm-radio');
      if (ctl) ctl.classList.toggle('on', item.enabled);
    }
    const sec = scan.sections.find((s) => s.id === item.sectionId);
    if (sec) {
      const cntEl = container.querySelector(`[data-sec-cnt="${CSS.escape(sec.id)}"]`);
      if (cntEl) cntEl.innerHTML = `<b>${sec.onCount}</b> / ${sec.totalCount}`;
    }
  }

  // Ensure Undo button appears if undo stack became available
  const undoBtn = container.querySelector('[data-act="undo"]');
  if (canUndoPlan() && !undoBtn) {
    const bar = container.querySelector('.plm-sync .plm-toolbar');
    if (bar) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'plm-btn sm';
      b.setAttribute('data-act', 'undo');
      b.textContent = 'ย้อนกลับ';
      bar.prepend(b);
    }
  }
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
  const hasErr = scan.diagnostics.some((d) => d.level === 'err');
  const hasWarn = scan.diagnostics.some((d) => d.level === 'warn');
  const syncStatus = hasErr ? 'err' : hasWarn ? 'warn' : 'ok';

  const diagCount = scan.diagnostics.length;
  const diagSectionHTML = diagCount
    ? `<div class="plm-diag-bar${_diagOpen ? ' open' : ''} ${hasErr || hasWarn ? 'warn' : 'ok'}">
        <button type="button" class="plm-diag-toggle" data-act="toggle-diag">
          <span>${hasErr || hasWarn ? '⚠' : '✓'}</span>
          <strong>คำแนะนำพรีเซ็ต (${diagCount} รายการ)</strong>
          <span class="plm-meta" style="margin-left:auto">${_diagOpen ? 'ซ่อน ▴' : 'ดูรายละเอียด ▾'}</span>
        </button>
        ${
          _diagOpen
            ? `<div class="plm-diag-list">
                ${scan.diagnostics
                  .map(
                    (d, idx) => `
                    <div class="plm-diag-row">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                        <strong>${esc(d.title)}</strong>
                        ${d.fix ? `<button type="button" class="plm-btn sm acc" data-fix="${idx}">${esc(d.fixLabel || 'แก้ไขอัตโนมัติ')}</button>` : ''}
                      </div>
                      <div class="plm-meta" style="margin-top:3px">${esc(d.detail)}</div>
                    </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>`
    : '';

  const allExpanded = scan.sections.length > 0 && _expanded.size >= scan.sections.length;
  const upd = scan.updateStatus;
  const updateBannerHTML = upd?.needsUpdate
    ? `<div class="plm-upd-banner">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
            <span class="plm-ver-tag">อัปเดตพรีเซ็ต</span>
            <strong style="font-size:13px">พบพรีเซ็ตรุ่นใหม่ ${esc(upd.targetVer)} (คุณใช้อยู่ ${esc(upd.currentVer)})</strong>
          </div>
          <button type="button" class="plm-btn sm" data-act="open-preset-log">ดูรายการอัปเดต</button>
        </div>
        <div class="plm-meta" style="font-size:11.5px;line-height:1.45">
          ${upd.reasons.map((r) => `• ${esc(r)}`).join('<br>')}
        </div>
        <div class="plm-toolbar">
          <button type="button" class="plm-btn sm acc" data-act="auto-upd-active">⚡ อัปเดตและสลับใช้อัตโนมัติ (เก็บสวิตช์เดิม)</button>
          <button type="button" class="plm-btn sm" data-act="auto-upd-official">โหลดชุดทางการ v18.8 Clean แล้วสลับใช้</button>
        </div>
      </div>`
    : '';

  container.innerHTML = `
    <div class="plm-hub-root" style="display:flex;flex-direction:column;gap:10px;min-width:0">
      ${updateBannerHTML}

      <div class="plm-sync ${syncStatus}">
        <div class="plm-sync-tx">
          <b>${esc(scan.name)} · เปิดอยู่ ${scan.enabledCount} / ${scan.total}</b>
          <span>${activeT ? `Thinker: ${esc(activeT.label)}` : 'ยังไม่ได้เปิด Thinker ในพรีเซ็ต'}</span>
        </div>
        <div class="plm-toolbar">
          ${canUndoPlan() ? `<button type="button" class="plm-btn sm" data-act="undo">ย้อนกลับ</button>` : ''}
          <button type="button" class="plm-btn sm" data-act="rescan">ซิงก์</button>
        </div>
      </div>

      ${diagSectionHTML}

      <div class="plm-toolbar">
        <input class="plm-in" style="flex:1;min-width:140px" placeholder="ค้นหาโมดูล, Thinker, สไตล์..." value="${esc(_query)}" data-act="search" />
        <button type="button" class="plm-btn sm${_onlyOn ? ' acc' : ''}" data-act="only-on">เฉพาะที่เปิด</button>
        <button type="button" class="plm-btn sm" data-act="fold-all">${allExpanded ? 'พับหมด' : 'กางหมด'}</button>
      </div>

      <div class="plm-hub-list" style="display:flex;flex-direction:column;gap:8px;min-width:0">
        ${buildSectionsHTML(scan)}
      </div>
    </div>
  `;

  const root = container.querySelector('.plm-hub-root');
  const listEl = container.querySelector('.plm-hub-list');
  const searchEl = container.querySelector('[data-act="search"]');

  // Debounced search patches ONLY .plm-hub-list so Android keyboard never drops focus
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

  // Single delegated click listener for the entire Preset Hub
  root?.addEventListener('click', async (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    // 1) Toggle prompt item row (Surgical in-place patch — ZERO full re-render!)
    const itemRow = target.closest('.plm-item[data-pid]');
    if (itemRow) {
      const id = itemRow.getAttribute('data-pid');
      if (!id) return;
      const res = await togglePromptItem(id);
      if (res.ok) {
        const latest = getLastScan();
        ui.refreshHeader();
        if (_onlyOn) {
          // If filtering only-enabled, re-render list cleanly
          if (listEl && latest?.ok) listEl.innerHTML = buildSectionsHTML(latest);
        } else if (latest?.ok) {
          patchHubDomInPlace(container, latest, [id, ...(res.autoOff || [])]);
        }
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

    // 4) Toolbar & Diag toggles
    const actBtn = target.closest('[data-act]');
    if (!actBtn) return;
    const act = actBtn.getAttribute('data-act');

    if (act === 'toggle-diag') {
      _diagOpen = !_diagOpen;
      renderHubTab(container, ui);
    } else if (act === 'only-on') {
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
    } else if (act === 'open-preset-log') {
      ui.openUpdateLogModal?.('preset');
    } else if (act === 'auto-upd-active' || act === 'auto-upd-official') {
      const mode = act === 'auto-upd-official' ? 'official_clean' : 'upgrade_active';
      const origText = actBtn.textContent;
      actBtn.setAttribute('disabled', 'true');
      actBtn.textContent = 'กำลังอัปเดตและสลับพรีเซ็ต...';
      try {
        const res = await autoUpdateAndSwitchPreset({ mode });
        await scanPreset();
        ui.refreshHeader();
        renderHubTab(container, ui);
        ui.snack(`อัปเดตและสลับเป็น "${res.name}" เรียบร้อยแล้ว!`, 'ok');
      } catch (err) {
        actBtn.removeAttribute('disabled');
        actBtn.textContent = origText;
        ui.snack(`อัปเดตอัตโนมัติไม่สำเร็จ: ${err.message}`, 'err');
      }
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
