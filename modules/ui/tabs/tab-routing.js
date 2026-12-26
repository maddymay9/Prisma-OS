/**
 * PRISMA OS v3.0 — Tab 3: Card Render Mode (PRISMA OS Native vs Classic Preset Regex),
 * Auto-Migration Helper, Depth Prompt Slimmer & Tag Routing Matrix
 */

import { TAG_META } from '../../core/constants.js';
import { getConfig, saveConfig } from '../../core/st-bridge.js';
import { esc } from '../../core/utils.js';
import {
  disableLegacyPrismaRegexes,
  getTagRoute,
  restoreLegacyPrismaRegexes,
  scanLegacyPrismaRegexes,
  setCardRenderEngine,
  setRoutingPreset,
  setTagRoute,
} from '../../engines/dual-engine.js';
import { hydrateVisibleChat } from '../../renderers/native-renderer.js';

let _showMigList = false;

export function renderRoutingTab(container, ui) {
  const cfg = getConfig();
  const r = cfg.routing;
  const isNative = !!r.nativeRenderer;
  const tags = Object.keys(TAG_META);
  const mig = scanLegacyPrismaRegexes();

  const rowsHTML = tags
    .map((tag) => {
      const m = TAG_META[tag];
      const cur = getTagRoute(tag);
      return `
        <div class="plm-rt" data-tag="${tag}">
          <div style="min-width:0">
            <strong style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.name)}</strong>
            <div class="plm-meta" style="font-size:11px">[${tag}] · ${esc(m.cat)}</div>
          </div>
          <div class="plm-rt-col"><button class="plm-ck${cur === 'os' ? ' on' : ''}" data-rt="os" title="เก็บเข้า Library OS เท่านั้น (ซ่อนในแชท)">✓</button></div>
          <div class="plm-rt-col"><button class="plm-ck${cur === 'chat' ? ' on' : ''}" data-rt="chat" title="แสดงในการ์ดแชทเท่านั้น">✓</button></div>
          <div class="plm-rt-col"><button class="plm-ck${cur === 'both' ? ' on' : ''}" data-rt="both" title="แสดงในแชทและเก็บเข้า Library OS">✓</button></div>
        </div>`;
    })
    .join('');

  const conflictWarning = isNative && mig.enabledCount > 0;

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">โหมดแสดงผลการ์ด RP (เลือกได้อิสระ 1 แตะ)</div>
        <span class="plm-ver-tag">${isNative ? 'PRISMA OS NATIVE' : 'CLASSIC REGEX'}</span>
      </div>

      <div class="plm-mode-grid">
        <button type="button" class="plm-mode-card${isNative ? ' on' : ''}" data-rmode="native">
          <div class="plm-mode-card-hd">
            <span>✨ การ์ดแบบใหม่ (PRISMA OS)</span>
            <span class="plm-radio${isNative ? ' on' : ''}"></span>
          </div>
          <p>ปิด Regex การ์ดเดิมให้อัตโนมัติแล้วใช้ Native Cards ครบ 23 แบบไร้ iframe ซิงก์ตาม 10 ธีม ลื่นไหลบนมือถือ กดหยิบของ/โหวตโพลได้จริง</p>
        </button>

        <button type="button" class="plm-mode-card${!isNative ? ' on' : ''}" data-rmode="regex">
          <div class="plm-mode-card-hd">
            <span>📜 ใช้ Regex เดิมของพรีเซ็ต</span>
            <span class="plm-radio${!isNative ? ' on' : ''}"></span>
          </div>
          <p>คืนค่า Regex การ์ดเดิมของ SillyTavern ให้แสดงผลเหมือนต้นฉบับ 100% โดยยังคงใช้ Cognition, Continuity, Director และ Library ได้เต็มระบบ</p>
        </button>
      </div>

      <div class="plm-sync ${conflictWarning ? 'warn' : 'ok'}" style="margin-top:10px">
        <div class="plm-sync-tx">
          <b>${
            mig.total === 0
              ? 'ไม่พบสคริปต์ Regex การ์ด PRISMA เดิมใน SillyTavern'
              : isNative
              ? mig.enabledCount > 0
                ? `พบ Regex เดิมยังเปิดอยู่ ${mig.enabledCount}/${mig.total} ตัว — กดปุ่มปิดเพื่อกันการ์ดซ้อน`
                : `ปิด Regex การ์ดเดิมครบแล้ว (${mig.disabledCount}/${mig.total}) — ไร้การ์ดซ้อน`
              : `กำลังใช้ Regex เดิมของพรีเซ็ต (เปิดอยู่ ${mig.enabledCount}/${mig.total} ตัว)`
          }</b>
          <span>ระบบปิดเฉพาะชั่วคราว (ไม่ลบสคริปต์ Regex เดิมของคุณ) สลับไปมาระหว่าง 2 โหมดได้ทุกเมื่อ</span>
        </div>
        <div class="plm-toolbar">
          ${conflictWarning ? `<button class="plm-btn sm acc" data-act="mig-disable">ปิด Regex เดิม (${mig.enabledCount})</button>` : ''}
          ${!isNative && mig.canRestore ? `<button class="plm-btn sm acc" data-act="mig-restore">เปิดคืน Regex เดิม</button>` : ''}
          ${mig.total > 0 ? `<button class="plm-btn sm" data-act="toggle-mig">${_showMigList ? 'ซ่อนรายการ' : `ดู Regex (${mig.total})`}</button>` : ''}
        </div>
      </div>

      ${
        _showMigList && mig.scripts.length
          ? `<div class="plm-mig-list">
              ${mig.scripts
                .map(
                  (s) => `
                  <div class="plm-mig-row">
                    <div style="min-width:0;flex:1">
                      <b>${esc(s.name)}</b>
                      <span class="plm-meta" style="font-size:11px">${esc(s.scope)} · ${esc(s.tags.slice(0, 4).join(', '))}</span>
                    </div>
                    <span class="plm-pill-st ${s.disabled ? 'off' : 'on'}">${s.disabled ? 'ปิดแล้ว' : 'เปิดอยู่'}</span>
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }
    </div>

    <div class="plm-box">
      <div class="plm-box-hd"><div class="plm-box-title">Depth Prompt Slimmer (ประหยัดโทเคนแชทยาว)</div></div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="plm-row">
          <div class="plm-row-tx">
            <b>ตัดแท็ก UI เก่าและ CoT เก่าออกจากพรอมต์ก่อนส่ง AI</b>
            <span>ทำงานได้ทั้ง 2 โหมด (การ์ดในหน้าจอแชทยังอยู่ครบ แต่ช่วยลดโทเคนส่งออกได้มหาศาล)</span>
          </div>
          <div class="plm-sw${r.promptSlimmer ? ' on' : ''}" data-sw="promptSlimmer"></div>
        </div>

        ${
          r.promptSlimmer
            ? `<div class="plm-row">
                <div class="plm-row-tx">
                  <b>เก็บแท็กเต็มไว้ในพรอมต์กี่ตาล่าสุด</b>
                  <span>ข้อความเก่ากว่านี้จะถูกตัดแท็ก UI หนักๆ และบล็อก CoT ออกตอนส่ง API</span>
                </div>
                <div class="plm-seg">
                  ${[1, 2, 3, 5]
                    .map((n) => `<button class="${r.promptKeepDepth === n ? 'on' : ''}" data-keep="${n}">${n} ตา</button>`)
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">เส้นทางการแสดงผลแต่ละแท็ก</div>
        <div class="plm-seg">
          <button class="${r.preset === 'hybrid' ? 'on' : ''}" data-preset="hybrid">Hybrid</button>
          <button class="${r.preset === 'allos' ? 'on' : ''}" data-preset="allos">เข้า OS หมด</button>
          <button class="${r.preset === 'allchat' ? 'on' : ''}" data-preset="allchat">ในแชทหมด</button>
        </div>
      </div>

      <div class="plm-rt hd">
        <div>โมดูล / แท็ก</div>
        <div class="plm-rt-col">OS</div>
        <div class="plm-rt-col">แชท</div>
        <div class="plm-rt-col">คู่</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">${rowsHTML}</div>
    </div>
  `;

  // 1-Tap Render Mode Switcher (Native PRISMA OS vs Classic Preset Regex)
  container.querySelectorAll('[data-rmode]').forEach((card) => {
    card.addEventListener('click', () => {
      const mode = card.getAttribute('data-rmode');
      const res = setCardRenderEngine(mode);
      hydrateVisibleChat();
      renderRoutingTab(container, ui);
      if (mode === 'native') {
        ui.snack(
          res.regexChanged
            ? `สลับใช้การ์ด PRISMA OS แล้ว (ปิด Regex เดิมอัตโนมัติ ${res.regexChanged} ตัว)`
            : 'เปิดใช้การ์ดแบบใหม่ของ PRISMA OS แล้ว',
          'ok'
        );
      } else {
        ui.snack(
          res.regexChanged
            ? `สลับกลับไปใช้ Regex เดิมของพรีเซ็ตแล้ว (คืนค่า ${res.regexChanged} ตัว)`
            : 'สลับไปใช้ Regex เดิมของพรีเซ็ตแล้ว',
          'ok'
        );
      }
    });
  });

  container.querySelectorAll('[data-sw]').forEach((sw) => {
    sw.addEventListener('click', () => {
      const k = sw.getAttribute('data-sw');
      cfg.routing[k] = !cfg.routing[k];
      saveConfig();
      renderRoutingTab(container, ui);
    });
  });

  container.querySelectorAll('[data-keep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cfg.routing.promptKeepDepth = parseInt(btn.getAttribute('data-keep') || '2', 10);
      saveConfig();
      renderRoutingTab(container, ui);
    });
  });

  container.querySelector('[data-act="toggle-mig"]')?.addEventListener('click', () => {
    _showMigList = !_showMigList;
    renderRoutingTab(container, ui);
  });

  container.querySelector('[data-act="mig-disable"]')?.addEventListener('click', () => {
    const res = disableLegacyPrismaRegexes();
    renderRoutingTab(container, ui);
    ui.snack(res.changed ? `ปิด Regex การ์ดเดิม ${res.changed} ตัวแล้ว` : 'ไม่มี Regex เดิมที่เปิดอยู่', 'ok');
  });

  container.querySelector('[data-act="mig-restore"]')?.addEventListener('click', () => {
    const res = restoreLegacyPrismaRegexes();
    renderRoutingTab(container, ui);
    ui.snack(res.changed ? `คืนค่า Regex เดิม ${res.changed} ตัวแล้ว` : 'ไม่มีรายการที่ต้องคืนค่า', 'ok');
  });

  container.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setRoutingPreset(btn.getAttribute('data-preset'));
      hydrateVisibleChat();
      renderRoutingTab(container, ui);
      ui.snack('อัปเดตโปรไฟล์เส้นทางแท็กแล้ว', 'ok');
    });
  });

  container.querySelectorAll('.plm-rt[data-tag] [data-rt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.closest('.plm-rt')?.getAttribute('data-tag');
      const rt = btn.getAttribute('data-rt');
      if (!tag || !rt) return;
      setTagRoute(tag, rt);
      hydrateVisibleChat();
      renderRoutingTab(container, ui);
    });
  });
}
