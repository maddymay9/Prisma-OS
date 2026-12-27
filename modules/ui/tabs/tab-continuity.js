/**
 * PRISMA OS v3.0 — Tab 6: Continuity v2 (3-Layer Auto-Anchor, Daily Outfit Decay & Pin, Era Guard)
 */

import { getConfig, saveConfig } from '../../core/st-bridge.js';
import { esc, fmtD, fmtT, partOfDay, relLabel } from '../../core/utils.js';
import {
  getContinuityState,
  inferStartDateWithAI,
  rebuildContinuity,
  renderContinuityPrompt,
  setManualEra,
  setManualStartDate,
  togglePinWear,
} from '../../engines/continuity.js';

export function renderContinuityTab(container, ui) {
  const cfg = getConfig();
  const co = cfg.continuity;
  const st = getContinuityState();

  const swRow = (key, title, desc, val) => `
    <div class="plm-row">
      <div class="plm-row-tx">
        <b>${title}</b>
        <span>${desc}</span>
      </div>
      <div class="plm-sw${val ? ' on' : ''}" data-cosw="${key}"></div>
    </div>`;

  const charsHTML = st?.chars?.length
    ? st.chars
        .map(
          (c) => `
        <div class="plm-cchar">
          <div class="plm-cchar-hd">
            <div>
              <div class="plm-cchar-name">${esc(c.name)}</div>
              <div class="plm-meta" style="font-size:11px">${c.present ? 'อยู่ในฉาก' : 'อยู่นอกฉาก'} · อัปเดต #${c.lastMid}</div>
            </div>
            <button class="plm-btn sm${c.isPinned ? ' acc' : ''}" data-pin="${esc(c.name)}" title="ล็อกชุดนี้ไม่ให้รีเซ็ตเมื่อขึ้นวันใหม่">
              ${c.isPinned ? '📌 ล็อกชุดอยู่' : '📌 ล็อกชุด'}
            </button>
          </div>
          <div class="plm-cchar-tbl">
            <div class="plm-cchar-k">ใส่อยู่</div>
            <div class="plm-cchar-v${c.wearDecayed ? ' decayed' : ''}">
              ${esc(c.displayWear || 'ไม่ระบุ')}
              ${c.prevWearRef ? `<div class="plm-meta" style="font-size:11px;font-style:normal;margin-top:2px">อ้างอิงวันก่อน: ${esc(c.prevWearRef)}</div>` : ''}
            </div>
            ${c.off ? `<div class="plm-cchar-k">ถอดแล้ว</div><div class="plm-cchar-v">${esc(c.off)}</div>` : ''}
            ${c.pose ? `<div class="plm-cchar-k">ท่าทาง</div><div class="plm-cchar-v">${esc(c.pose)}</div>` : ''}
            ${c.spot ? `<div class="plm-cchar-k">ตำแหน่ง</div><div class="plm-cchar-v">${esc(c.spot)}</div>` : ''}
            ${c.hold ? `<div class="plm-cchar-k">ถืออยู่</div><div class="plm-cchar-v">${esc(c.hold)}</div>` : ''}
            <div class="plm-cchar-k">สภาพกาย</div>
            <div class="plm-cchar-v">${esc(c.state || 'ปกติ')}</div>
          </div>
        </div>`
        )
        .join('')
    : `<div class="plm-box"><p class="plm-meta">ยังไม่มีข้อมูลตัวละครจากบล็อก ⚡S / ⚡L หรือแท็ก [WEAR] ในแชทนี้ (กด "สแกนใหม่" หากเพิ่งเพิ่มข้อความ)</p></div>`;

  const startIso = st?.start
    ? `${st.start.y}-${String(st.start.m).padStart(2, '0')}-${String(st.start.d).padStart(2, '0')}`
    : '';

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">ตอนนี้ในเรื่อง (Continuity v2.2)</div>
        <div class="plm-toolbar">
          <button class="plm-btn sm" data-act="preview-state">ดู PrismaState</button>
          <button class="plm-btn sm acc" data-act="rebuild">สแกนใหม่</button>
        </div>
      </div>

      <div class="plm-kv-grid cols-4" style="margin-bottom:10px">
        <div class="plm-stat">
          <div class="plm-stat-k">วันที่จริง</div>
          <div class="plm-stat-v" style="font-size:13.5px">${st?.now ? esc(fmtD(st.now, true, co.yearFmt)) : 'ไม่ระบุ'}</div>
        </div>
        <div class="plm-stat">
          <div class="plm-stat-k">เวลา</div>
          <div class="plm-stat-v acc">${st?.now ? esc(fmtT(st.now)) : '—'}${st?.now?.hh != null ? ` <span class="plm-meta">(${partOfDay(st.now.hh)})</span>` : ''}</div>
        </div>
        <div class="plm-stat">
          <div class="plm-stat-k">วันที่ของเรื่อง</div>
          <div class="plm-stat-v acc2">วันที่ ${st?.storyDay ?? 1}</div>
        </div>
        <div class="plm-stat">
          <div class="plm-stat-k">สถานที่</div>
          <div class="plm-stat-v" style="font-size:13.5px">${esc(st?.loc || '—')}</div>
        </div>
      </div>

      <div class="plm-meta">
        อ่าน ⚡S แล้ว <b>${st?.deltaCount ?? 0}</b> บล็อก
        ${st?.ledgerCount ? ` · ⚡L Ledger <b>${st.ledgerCount}</b> บล็อก` : ''}
        ${st?.lastDeltaMid >= 0 ? ` (ล่าสุด #${st.lastDeltaMid})` : ''}
        ${st?.timeSkips?.length ? ` · ตรวจพบ Time-Skip ในเนื้อเรื่อง ${st.timeSkips.length} จุด` : ''}
        ${st?.conflictsResolved ? ` · แก้ถือ/ถอดขัดกัน ${st.conflictsResolved} จุด` : ''}
        ${st?.decayedOutfitsCount ? ` · ปลดล็อกชุดวันใหม่ ${st.decayedOutfitsCount} คน` : ''}
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">จุดเริ่มเรื่อง &amp; ยุคสมัย (3-Layer Auto-Anchor)</div>
        <button class="plm-btn sm" data-act="ai-infer">✨ ให้ AI อ่านแชทสรุปวันเริ่ม</button>
      </div>

      <div class="plm-meta" style="margin-bottom:8px">
        แหล่งที่มาวันเริ่ม: <b>${esc(st?.startSource || 'ยังไม่ได้ระบุ')}</b>
        ${st?.start ? ` (${esc(fmtD(st.start, true, co.yearFmt))})` : ''}
        ${st?.aiReason ? `<div style="margin-top:3px;opacity:.85">เหตุผล: ${esc(st.aiReason)}</div>` : ''}
      </div>

      <div class="plm-toolbar" style="margin-bottom:8px">
        <input class="plm-in mono" style="flex:1;min-width:160px" id="plm-start-in" placeholder="YYYY-MM-DD หรือ 22 ก.ย. 2495" value="${esc(startIso)}" />
        <button class="plm-btn acc" data-act="save-start">บันทึกวันเริ่ม</button>
      </div>

      <div class="plm-toolbar">
        <input class="plm-in" style="flex:1;min-width:180px" id="plm-era-in" placeholder="Era Guard เช่น พระนคร ค.ศ. 1952 (พ.ศ. 2495) ห้ามใส่วัตถุยุคใหม่" value="${esc(st?.era || '')}" />
        <button class="plm-btn" data-act="save-era">บันทึกยุค</button>
      </div>
    </div>

    <div class="plm-sub-hd"><span>สภาพตัวละครในฉาก (${st?.chars?.length || 0})</span><span class="plm-sub-rule">แตะ 📌 เพื่อล็อกชุดข้ามวัน</span></div>
    ${charsHTML}

    ${
      st?.events?.length
        ? `<div class="plm-box">
            <div class="plm-box-title" style="margin-bottom:8px">เหตุการณ์สำคัญล่าสุด (${st.events.length})</div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${st.events
                .slice()
                .reverse()
                .map(
                  (ev) => `<div class="plm-meta"><b>[${esc(relLabel(ev.dt, st.now))}]</b> ${esc(ev.text)} <span style="opacity:.6">(#${ev.mid})</span></div>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }

    <div class="plm-box">
      <div class="plm-box-hd"><div class="plm-box-title">กลไกความต่อเนื่องอัจฉริยะ</div></div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${swRow('inject', 'ฉีด PrismaState เข้าพรอมต์อัตโนมัติ', 'ส่งสรุปเวลา สถานที่ ยุค และสภาพตัวละครเข้าทุกตาโดยอัตโนมัติ', co.inject)}
        ${swRow('dailyOutfitDecay', 'Daily Outfit Decay (ปลดล็อกชุดเมื่อขึ้นวันใหม่)', 'ชุดที่ไม่ได้กด 📌 ล็อกไว้จะเปลี่ยนเป็นอิสระเมื่อข้ามวัน ไม่บังคับใส่ชุดเดิมจากเมื่อวาน', co.dailyOutfitDecay)}
        ${swRow('slotConflictResolve', 'Slot Exclusivity Resolver (กันข้อมูลถือ/ถอดขัดกัน)', 'แก้กรณีไอเทมชิ้นเดียวกันโผล่ทั้ง "ถอดวางบนโต๊ะ" และ "ถืออยู่" พร้อมกัน', co.slotConflictResolve)}
        ${swRow('sceneTransientClear', 'Scene-Change Transient Clear', 'ล้างท่าทางและของที่ถือค้างจากฉากเก่าอัตโนมัติเมื่อย้ายสถานที่', co.sceneTransientClear)}
        ${swRow('eraGuard', 'Era Guard (กันหลุดยุคสมัย)', 'แนบคำเตือนยุคสมัย 1 บรรทัดเพื่อกัน AI เผลอใส่ของยุคปัจจุบันในนิยายพีเรียด', co.eraGuard)}

        <div class="plm-row">
          <div class="plm-row-tx">
            <b>รูปแบบปีศักราช</b>
            <span>รองรับทั้ง ค.ศ. และ พ.ศ. อัตโนมัติ (แปลง พ.ศ. 2495 ↔ ค.ศ. 1952 แม่นยำ)</span>
          </div>
          <div class="plm-seg">
            ${[
              ['auto', 'อัตโนมัติ'],
              ['ce', 'ค.ศ.'],
              ['be', 'พ.ศ.'],
            ]
              .map(([v, lbl]) => `<button class="${co.yearFmt === v ? 'on' : ''}" data-yfmt="${v}">${lbl}</button>`)
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-act="rebuild"]')?.addEventListener('click', async () => {
    await rebuildContinuity();
    renderContinuityTab(container, ui);
    ui.snack('อัปเดตไทม์ไลน์และสถานะตัวละครล่าสุดแล้ว', 'ok');
  });

  container.querySelector('[data-act="preview-state"]')?.addEventListener('click', () => {
    ui.openModal({
      title: 'พรีวิว PrismaState ที่ฉีดให้ AI',
      bodyHTML: `<pre class="plm-log" style="max-height:48vh;white-space:pre-wrap">${esc(renderContinuityPrompt() || 'ไม่มีข้อมูล')}</pre>`,
      confirmLabel: 'ปิดหน้าต่าง',
      hideCancel: true,
    });
  });

  container.querySelector('[data-act="save-start"]')?.addEventListener('click', async () => {
    const val = container.querySelector('#plm-start-in')?.value || '';
    const ok = await setManualStartDate(val);
    if (ok) {
      renderContinuityTab(container, ui);
      ui.snack('บันทึกวันเริ่มเรื่องเรียบร้อย', 'ok');
    } else {
      ui.snack('รูปแบบวันที่ไม่ถูกต้อง (เช่น 1952-09-20 หรือ 20 ก.ย. 2495)', 'err');
    }
  });

  container.querySelector('[data-act="save-era"]')?.addEventListener('click', async () => {
    const val = container.querySelector('#plm-era-in')?.value || '';
    await setManualEra(val);
    renderContinuityTab(container, ui);
    ui.snack('บันทึก Era Guard เรียบร้อย', 'ok');
  });

  container.querySelector('[data-act="ai-infer"]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'กำลังวิเคราะห์บริบท...';
    try {
      const res = await inferStartDateWithAI();
      renderContinuityTab(container, ui);
      ui.snack(`ตั้งวันเริ่มเรื่องเป็น ${res.startDate} (${res.reason || 'สำเร็จ'})`, 'ok');
    } catch (err) {
      ui.snack(err.message || 'ไม่สามารถวิเคราะห์วันเริ่มเรื่องได้', 'err');
      btn.disabled = false;
      btn.textContent = '✨ ให้ AI เดาวันเริ่มจากบริบท';
    }
  });

  container.querySelectorAll('[data-pin]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = btn.getAttribute('data-pin');
      const pinned = await togglePinWear(name);
      renderContinuityTab(container, ui);
      ui.snack(pinned ? `ล็อกชุดของ ${name} ข้ามวันแล้ว` : `ปลดล็อกชุดของ ${name} แล้ว`, 'ok');
    });
  });

  container.querySelectorAll('[data-cosw]').forEach((el) => {
    el.addEventListener('click', async () => {
      const k = el.getAttribute('data-cosw');
      co[k] = !co[k];
      saveConfig();
      await rebuildContinuity();
      renderContinuityTab(container, ui);
    });
  });

  container.querySelectorAll('[data-yfmt]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      co.yearFmt = btn.getAttribute('data-yfmt');
      saveConfig();
      await rebuildContinuity();
      renderContinuityTab(container, ui);
    });
  });
}
