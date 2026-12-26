/**
 * PRISMA OS v3.0 — Tab 4: Tag Library & On-Demand Gadgets
 */

import { GADGET_PROMPTS, TAG_META } from '../../core/constants.js';
import { clockStr, esc } from '../../core/utils.js';
import {
  backfillLibrary,
  clearLibraryTag,
  getLibrarySnapshot,
  markLibrarySeen,
  triggerGadget,
} from '../../engines/dual-engine.js';
import { renderTagCardHTML } from '../../renderers/native-renderer.js';

let _selectedTag = 'ALL';

export function renderLibraryTab(container, ui) {
  const snap = getLibrarySnapshot();
  const activeTags = Object.keys(TAG_META).filter((t) => snap.counts[t] > 0);

  // Gather entries to display
  let entries = [];
  if (_selectedTag === 'ALL') {
    for (const t of activeTags) {
      entries.push(...(snap.lib[t] || []));
    }
    entries.sort((a, b) => (b.mid - a.mid) || (b.ts - a.ts));
  } else {
    entries = snap.lib[_selectedTag] || [];
  }

  const gadgetsHTML = Object.keys(GADGET_PROMPTS)
    .map((g) => `<button class="plm-btn sm" data-gadget="${g}">+ ขอ ${esc(TAG_META[g]?.name || g)}</button>`)
    .join('');

  const chipsHTML = [
    `<button class="plm-chip${_selectedTag === 'ALL' ? ' on' : ''}" data-filter="ALL">ทั้งหมด (${snap.total})</button>`,
    ...activeTags.map(
      (t) =>
        `<button class="plm-chip${_selectedTag === t ? ' on' : ''}" data-filter="${t}">${esc(TAG_META[t].name)} (${snap.counts[t]})</button>`
    ),
  ].join('');

  const cardsHTML = entries.length
    ? entries
        .slice(0, 30)
        .map(
          (item) => `
          <div class="plm-box" style="padding:10px 12px">
            <div class="plm-box-hd" style="margin-bottom:4px">
              <span class="plm-meta"><b>[${esc(item.tag)}]</b> · ข้อความ #${item.mid} · ${clockStr(item.ts)}</span>
              ${!item.seen ? `<span class="plm-tab-cnt">ใหม่</span>` : ''}
            </div>
            ${renderTagCardHTML(item.tag, item.body)}
          </div>`
        )
        .join('')
    : `<div class="plm-box"><p class="plm-meta">ยังไม่มีข้อมูลการ์ดที่เก็บไว้ในแชทนี้ — ลองกด "สแกนแชทย้อนหลัง" หรือเรียก Gadget ด้านบน</p></div>`;

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">คลังข้อมูล RP &amp; On-Demand Gadgets</div>
        <div class="plm-toolbar">
          <button class="plm-btn sm" data-act="backfill">สแกนแชทย้อนหลัง</button>
          ${snap.unread > 0 ? `<button class="plm-btn sm" data-act="seen">อ่านทั้งหมด (${snap.unread})</button>` : ''}
          ${snap.total > 0 ? `<button class="plm-btn sm danger" data-act="clear">ล้างคลัง</button>` : ''}
        </div>
      </div>
      <div class="plm-toolbar" style="margin-top:4px">${gadgetsHTML}</div>
    </div>

    <div class="plm-chips">${chipsHTML}</div>
    ${cardsHTML}
  `;

  container.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      _selectedTag = btn.getAttribute('data-filter') || 'ALL';
      markLibrarySeen(_selectedTag === 'ALL' ? null : _selectedTag);
      ui.refreshDockBadge();
      renderLibraryTab(container, ui);
    });
  });

  container.querySelector('[data-act="backfill"]')?.addEventListener('click', () => {
    const added = backfillLibrary();
    ui.refreshDockBadge();
    renderLibraryTab(container, ui);
    ui.snack(added ? `ดึงการ์ดย้อนหลังเข้าคลัง ${added} รายการ` : 'ข้อมูลในคลังเป็นปัจจุบันอยู่แล้ว', 'ok');
  });

  container.querySelector('[data-act="seen"]')?.addEventListener('click', () => {
    markLibrarySeen();
    ui.refreshDockBadge();
    renderLibraryTab(container, ui);
  });

  container.querySelector('[data-act="clear"]')?.addEventListener('click', () => {
    clearLibraryTag(_selectedTag === 'ALL' ? null : _selectedTag);
    _selectedTag = 'ALL';
    ui.refreshDockBadge();
    renderLibraryTab(container, ui);
    ui.snack('ล้างคลังเรียบร้อย');
  });

  container.querySelectorAll('[data-gadget]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tag = btn.getAttribute('data-gadget');
      btn.disabled = true;
      try {
        const res = await triggerGadget(tag);
        if (res.ok) {
          ui.snack(res.message || `สร้างการ์ด [${tag}] สำเร็จ`, 'ok');
          renderLibraryTab(container, ui);
        } else {
          ui.snack(res.reason || 'ไม่สามารถสร้าง Gadget ได้', 'err');
        }
      } catch (e) {
        ui.snack(e.message || 'เกิดข้อผิดพลาดขณะเรียก Gadget', 'err');
      } finally {
        btn.disabled = false;
      }
    });
  });
}
