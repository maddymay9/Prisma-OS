/**
 * PRISMA OS v3.0 — Tab 9: Theme Studio (10 Themes, Custom Accent, 4 Styles, Sliders)
 * & Magnetic Floating Dock Studio (Free Size/Opacity Sliders, Edge-Tuck, Shape, Look, Icons)
 */

import { OS_RELEASE_DATE, RECOMMENDED_PRESET_VERSION, detectPresetVersion } from '../../core/changelog-data.js';
import { DEFAULT_CONFIG, FONT_PRESETS, STYLES, THEMES, VERSION } from '../../core/constants.js';
import { getActivePreset, getConfig, saveConfig } from '../../core/st-bridge.js';
import { clone, deepMerge, esc } from '../../core/utils.js';
import { getLastScan, scanPreset } from '../../engines/preset-hub.js';
import { autoUpdateAndSwitchPreset, downloadJsonFile, upgradePrismaPreset } from '../../engines/preset-migrator.js';
import { DOCK_ICONS } from '../shell.js';

const QUICK_ACCENTS = [
  '#c9a7ff',
  '#8ab4ff',
  '#f47ea8',
  '#eb6d8d',
  '#dfa976',
  '#5ce1c6',
  '#97d98b',
  '#f6bd60',
];

export function renderSettingsTab(container, ui) {
  const cfg = getConfig();
  if (!cfg.appearance) cfg.appearance = clone(DEFAULT_CONFIG.appearance);
  const ap = cfg.appearance;
  const d = cfg.dock;
  const dmode = d.mode || 'floating';
  const sizePx = Number(d.sizePx ?? 42);
  const opacity = Number(d.opacity ?? 92);
  const radiusVal = ap.radiusPx ?? 13;
  const fontScale = Number(ap.fontScale ?? 100);
  const glassBlur = Number(ap.glassBlur ?? 24);
  const curFontId = ap.fontId || 'ibm';
  const curFontObj = FONT_PRESETS.find((f) => f.id === curFontId) || FONT_PRESETS[0];
  const presetVerInfo = detectPresetVersion(getLastScan()?.name || '');
  const curIconSvg = DOCK_ICONS[d.icon] || DOCK_ICONS.prism;

  container.innerHTML = `
    <div class="plm-preview-stage">
      <div style="flex:1;min-width:160px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span class="plm-ver-tag">LIVE PREVIEW</span>
          <strong style="font-size:13px">${esc(THEMES.find((t) => t.id === cfg.theme)?.name || cfg.theme)} · ${esc(cfg.style)}${ap.performanceLite ? ' · LITE' : ''}</strong>
        </div>
        <div class="plm-meta">ตัวอย่างปุ่มลอยและโทนสีจริง (ขนาด ${sizePx}px · ทึบ ${opacity}% · ${d.edgeTuck ? 'ดูดขอบจออัตโนมัติ' : 'ลอยอิสระ'})</div>
      </div>
      <div class="plm-preview-dock-demo" id="plm-dock-preview" data-shape="${esc(d.shape || 'squircle')}" data-look="${esc(d.look || 'solid')}">
        ${curIconSvg}
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">โหมดประหยัดทรัพยากร (Performance Lite)</div>
        <span class="plm-ver-tag">${ap.performanceLite ? 'เปิดอยู่ · ลื่นสุด' : 'โหมดปกติ'}</span>
      </div>
      <div class="plm-row">
        <div class="plm-row-tx">
          <b>ปิดเงา เอฟเฟกต์เบลอ และแอนิเมชันทั้งหมดใน 1 คลิก</b>
          <span>เหมาะสำหรับมือถือสเปกประหยัดหรือแชทยาวๆ ลดภาระ GPU บน SillyTavern ลงสูงสุดแต่ยังคงสีธีมและการ์ดอ่านง่ายครบทุกแบบ</span>
        </div>
        <div class="plm-sw${ap.performanceLite ? ' on' : ''}" id="plm-perf-lite"></div>
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">ปุ่มลอยอัจฉริยะ (Magnetic Dock &amp; ST Toolbar)</div>
        <span class="plm-meta">${d.side === 'left' ? 'ขอบซ้าย' : 'ขอบขวา'}</span>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="plm-row">
          <div class="plm-row-tx">
            <b>โหมดแสดงผลปุ่มเรียก PRISMA OS</b>
            <span>เลือกซ่อนปุ่มลอยไปไว้ในแถบ Extensions ของ ST อย่างเดียวได้</span>
          </div>
          <div class="plm-seg">
            <button class="${dmode === 'floating' ? 'on' : ''}" data-dmode="floating">ปุ่มลอย</button>
            <button class="${dmode === 'toolbar' ? 'on' : ''}" data-dmode="toolbar">แถบ ST</button>
            <button class="${dmode === 'both' ? 'on' : ''}" data-dmode="both">ทั้งคู่</button>
          </div>
        </div>

        ${
          dmode !== 'toolbar'
            ? `
              <div class="plm-slider-row">
                <div class="plm-slider-hd">
                  <b>ขนาดปุ่มลอย (ปรับเล็กสุดได้ถึง 10px)</b>
                  <span class="plm-slider-val" id="plm-lbl-dsize">${sizePx} px</span>
                </div>
                <input type="range" class="plm-range" id="plm-sl-dsize" min="10" max="64" step="1" value="${sizePx}" />
                <div class="plm-meta" style="font-size:11px">เมื่อย่อต่ำกว่า 24px ระบบจะซ่อนไอคอนเหลือจุดมินิพร้อมขยายพื้นที่แตะล่องหนให้กดง่ายบนมือถือ</div>
              </div>

              <div class="plm-slider-row">
                <div class="plm-slider-hd">
                  <b>ความทึบตอนไม่ได้แตะ (ปรับโปร่งใสได้สุดถึง 15%)</b>
                  <span class="plm-slider-val" id="plm-lbl-dop">${opacity}%</span>
                </div>
                <input type="range" class="plm-range" id="plm-sl-dop" min="15" max="100" step="1" value="${opacity}" />
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ดูดซ่อนเข้าขอบจออัตโนมัติ (Magnetic Edge-Tuck)</b>
                  <span>เมื่อวางมือ 2 วินาที ปุ่มจะหดแอบเข้าขอบจอครึ่งตัวไม่บังข้อความนิยาย ลากย้ายซ้าย-ขวาได้อิสระ</span>
                </div>
                <div class="plm-sw${d.edgeTuck ? ' on' : ''}" data-dsw="edgeTuck"></div>
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ล็อกตำแหน่งปุ่ม (กันนิ้วเผลอลาก)</b>
                  <span>ล็อกตำแหน่งปัจจุบันไว้ แตะเพื่อเปิดอย่างเดียว</span>
                </div>
                <div class="plm-sw${d.locked ? ' on' : ''}" data-dsw="locked"></div>
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ย้ายขอบจอทันที</b>
                  <span>เลือกสลับฝั่งซ้ายหรือขวาของหน้าจอได้ใน 1 แตะ</span>
                </div>
                <div class="plm-seg">
                  <button class="${d.side === 'left' ? 'on' : ''}" data-dside="left">ดูดขอบซ้าย</button>
                  <button class="${d.side !== 'left' ? 'on' : ''}" data-dside="right">ดูดขอบขวา</button>
                </div>
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>รูปทรงปุ่ม</b>
                  <span>สี่เหลี่ยมโค้ง / วงกลม / แคปซูลแนบขอบจอ</span>
                </div>
                <div class="plm-seg">
                  <button class="${(d.shape || 'squircle') === 'squircle' ? 'on' : ''}" data-dshape="squircle">โค้งมน</button>
                  <button class="${d.shape === 'circle' ? 'on' : ''}" data-dshape="circle">วงกลม</button>
                  <button class="${d.shape === 'pill' ? 'on' : ''}" data-dshape="pill">แคปซูล</button>
                </div>
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>พื้นผิวปุ่มลอย</b>
                  <span>ปรับความโปร่งบางตั้งแต่ทึบ กระจก วงแหวน จนถึงไร้กรอบ</span>
                </div>
                <div class="plm-seg">
                  <button class="${(d.look || 'solid') === 'solid' ? 'on' : ''}" data-dlook="solid">ทึบ</button>
                  <button class="${d.look === 'glass' ? 'on' : ''}" data-dlook="glass">กระจก</button>
                  <button class="${d.look === 'ring' ? 'on' : ''}" data-dlook="ring">วงแหวน</button>
                  <button class="${d.look === 'minimal' ? 'on' : ''}" data-dlook="minimal">ไร้กรอบ</button>
                </div>
              </div>

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ไอคอนบนปุ่มลอย</b>
                  <span>เลือกสัญลักษณ์ที่เข้ากับธีมนิยายของคุณ</span>
                </div>
                <div class="plm-icon-grid">
                  ${Object.entries(DOCK_ICONS)
                    .map(
                      ([id, svg]) =>
                        `<button type="button" class="plm-icon-opt${(d.icon || 'prism') === id ? ' on' : ''}" data-dicon="${id}" title="${id}">${svg}</button>`
                    )
                    .join('')}
                </div>
              </div>
            `
            : `<div class="plm-diag-item ok">ซ่อนปุ่มลอยแล้ว — เปิด PRISMA OS ได้จากปุ่ม <b>PRISMA OS</b> ในแถบส่วนขยาย (Extensions Menu) ของ SillyTavern</div>`
        }
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">สตูดิโอธีม (10 ธีมคัดสรร · ซิงก์กับการ์ด RP ในแชท)</div>
      </div>
      <div class="plm-themes">
        ${THEMES.map(
          (t) => `
          <button class="plm-th${cfg.theme === t.id ? ' on' : ''}" data-theme="${t.id}">
            <span class="plm-th-sw" style="background:linear-gradient(135deg,${t.sw} 55%,${t.acc} 55%)"></span>
            <span>${esc(t.name)}</span>
          </button>`
        ).join('')}
      </div>

      <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--plm-line)">
        <div class="plm-box-hd" style="margin-bottom:8px">
          <div class="plm-meta"><b style="color:var(--plm-text)">สีไฮไลต์กำหนดเอง (Custom Accent)</b></div>
          ${ap.customAccent ? `<button class="plm-btn sm" data-act="clear-accent">คืนสีเดิมของธีม</button>` : `<span class="plm-meta">ใช้สีประจำธีม</span>`}
        </div>
        <div class="plm-accents">
          ${QUICK_ACCENTS.map(
            (hex) =>
              `<button type="button" class="plm-acc-dot${ap.customAccent?.toLowerCase() === hex ? ' on' : ''}" style="background:${hex}" data-acc="${hex}" title="${hex}"></button>`
          ).join('')}
          <input type="color" class="plm-color-pick" id="plm-acc-picker" value="${esc(ap.customAccent || THEMES.find((t) => t.id === cfg.theme)?.acc || '#c9a7ff')}" title="เลือกสีไฮไลต์อิสระ" />
        </div>
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd"><div class="plm-box-title">สไตล์พื้นผิว &amp; ปรับแต่งละเอียด</div></div>
      <div class="plm-grid-2" style="margin-bottom:10px">
        ${STYLES.map(
          (s) => `
          <button class="plm-th${cfg.style === s.id ? ' on' : ''}" style="justify-content:space-between;padding:11px 12px" data-style="${s.id}">
            <div style="text-align:left;min-width:0">
              <div style="font-size:13px;font-weight:700">${esc(s.name)}</div>
              <div class="plm-meta" style="font-size:11px;margin-top:2px">${esc(s.desc)}</div>
            </div>
            <span class="plm-radio${cfg.style === s.id ? ' on' : ''}"></span>
          </button>`
        ).join('')}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="plm-slider-row">
          <div class="plm-slider-hd">
            <b>ความโค้งมนของการ์ดและปุ่ม</b>
            <span class="plm-slider-val" id="plm-lbl-rad">${ap.radiusPx == null ? 'ตามสไตล์' : `${radiusVal} px`}</span>
          </div>
          <input type="range" class="plm-range" id="plm-sl-rad" min="0" max="26" step="1" value="${radiusVal}" />
        </div>

        <div class="plm-slider-row">
          <div class="plm-slider-hd">
            <b>ขนาดตัวอักษร PRISMA OS</b>
            <span class="plm-slider-val" id="plm-lbl-fscale">${fontScale}%</span>
          </div>
          <input type="range" class="plm-range" id="plm-sl-fscale" min="85" max="115" step="1" value="${fontScale}" />
        </div>

        ${
          cfg.style === 'glass'
            ? `<div class="plm-slider-row">
                <div class="plm-slider-hd">
                  <b>ระดับความเบลอพื้นหลัง (Glass Blur)</b>
                  <span class="plm-slider-val" id="plm-lbl-blur">${glassBlur} px</span>
                </div>
                <input type="range" class="plm-range" id="plm-sl-blur" min="0" max="36" step="2" value="${glassBlur}" />
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">สตูดิโอฟอนต์ (Font Studio)</div>
        <span class="plm-ver-tag">${esc(curFontObj.name)}</span>
      </div>
      <div class="plm-font-sample">
        <b>ตัวอย่างฟอนต์ PRISMA OS · 12:45 น.</b>
        <span>“สายฝนโปรยบางเบาเหนือหลังคาไม้สักในค่ำคืนพระนคร”</span>
      </div>
      <div class="plm-font-grid">
        ${FONT_PRESETS.map(
          (f) => `
          <button type="button" class="plm-font-card${curFontId === f.id ? ' on' : ''}" data-font="${f.id}">
            <div class="plm-font-card-hd">
              <strong>${esc(f.name)}</strong>
              <span class="plm-radio${curFontId === f.id ? ' on' : ''}"></span>
            </div>
            <span>${esc(f.vibe)}</span>
          </button>`
        ).join('')}
      </div>
      <div style="margin-top:10px">
        <div class="plm-meta" style="margin-bottom:4px">ฟอนต์กำหนดเอง (พิมพ์ชื่อฟอนต์ที่มีในเครื่อง เช่น Mali, Mitr, Line Seed Sans TH)</div>
        <div style="display:flex;gap:6px">
          <input class="plm-in" style="flex:1" id="plm-custom-font" placeholder="เว้นว่างเพื่อใช้เซ็ตด้านบน" value="${esc(ap.customFont || '')}" />
          <button type="button" class="plm-btn sm acc" data-act="save-font">ใช้</button>
          ${ap.customFont ? `<button type="button" class="plm-btn sm" data-act="clear-font">ล้าง</button>` : ''}
        </div>
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">เวอร์ชัน &amp; ประวัติอัปเดต (Update Log)</div>
        <span class="plm-meta">${esc(OS_RELEASE_DATE)}</span>
      </div>
      <div class="plm-kv-grid" style="margin-bottom:10px">
        <div class="plm-stat">
          <div class="plm-stat-k">PRISMA OS (Extension)</div>
          <div class="plm-stat-v acc">v${esc(VERSION)}</div>
          <div class="plm-meta" style="font-size:10.5px;margin-top:2px">อัปเดตล่าสุด ${esc(OS_RELEASE_DATE)}</div>
        </div>
        <div class="plm-stat">
          <div class="plm-stat-k">Preset ที่เปิดใช้งานอยู่</div>
          <div class="plm-stat-v${presetVerInfo.isLatest ? ' acc' : ''}">${esc(presetVerInfo.ver)}</div>
          <div class="plm-meta" style="font-size:10.5px;margin-top:2px">แนะนำ ${esc(RECOMMENDED_PRESET_VERSION)}</div>
        </div>
      </div>
      <div class="plm-toolbar">
        <button type="button" class="plm-btn sm acc" data-act="open-log-os">ดูอัปเดต PRISMA OS</button>
        <button type="button" class="plm-btn sm" data-act="open-log-preset">ดูอัปเดต Preset</button>
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">อัปเกรด &amp; ทำความสะอาดไฟล์พรีเซ็ต (Preset Migrator → v18.8)</div>
        <span class="plm-ver-tag">ปลอด API Key</span>
      </div>
      <div class="plm-meta" style="margin-bottom:10px;line-height:1.5">
        ถอดสคริปต์ Tavern Helper เก่าที่ชนกันออก + ลบ API Key ที่แฝงอยู่ + เคลียร์ <code>assistant_prefill</code> + แก้ Role ที่ตีกับ Reverse Proxy + คง Thinker ทั้ง 12 ตัวและ Regex เดิมครบ 100%
      </div>
      <div class="plm-row" style="margin-bottom:10px">
        <div class="plm-row-tx">
          <b>ปิด Regex การ์ดเดิมไว้ล่วงหน้าในไฟล์ที่ส่งออก</b>
          <span>เปิดเฉพาะเมื่ออยากได้ไฟล์เบาสุดสำหรับโหมดการ์ดใหม่ PRISMA OS ล้วน (ถ้าปิดไว้ จะสลับโหมดใน Routing ได้ทั้งคู่)</span>
        </div>
        <div class="plm-sw" id="plm-mig-off-rx" data-on="0"></div>
      </div>
      <div class="plm-toolbar">
        <button type="button" class="plm-btn acc" data-act="mig-auto-switch">⚡ อัปเดตและสลับใช้ใน ST อัตโนมัติ</button>
        <button type="button" class="plm-btn" data-act="mig-official-switch">โหลดชุดทางการ v18.8 Clean เข้า ST</button>
        <button type="button" class="plm-btn" data-act="mig-active">ส่งออกไฟล์ .json</button>
        <button type="button" class="plm-btn" data-act="mig-file">เลือกไฟล์ .json มาอัปเกรด</button>
        <input type="file" id="plm-mig-file-in" accept=".json,application/json" style="display:none" />
      </div>
    </div>

    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">สำรอง &amp; กู้คืนการตั้งค่า (ปลอด API Key)</div>
        <span class="plm-ver-tag">v${VERSION}</span>
      </div>
      <div class="plm-toolbar">
        <button class="plm-btn" data-act="export">คัดลอก JSON</button>
        <button class="plm-btn" data-act="import">นำเข้า JSON</button>
        <button class="plm-btn danger" data-act="reset">รีเซ็ตค่าเริ่มต้น</button>
      </div>
    </div>
  `;

  /* ── Live Sliders (smooth real-time feedback without full re-render flicker!) ── */
  const slSize = container.querySelector('#plm-sl-dsize');
  const lblSize = container.querySelector('#plm-lbl-dsize');
  slSize?.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    d.sizePx = val;
    if (lblSize) lblSize.textContent = `${val} px`;
    ui.applyDockStyle();
  });
  slSize?.addEventListener('change', () => saveConfig());

  const slOp = container.querySelector('#plm-sl-dop');
  const lblOp = container.querySelector('#plm-lbl-dop');
  slOp?.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    d.opacity = val;
    if (lblOp) lblOp.textContent = `${val}%`;
    ui.applyDockStyle();
  });
  slOp?.addEventListener('change', () => saveConfig());

  const slRad = container.querySelector('#plm-sl-rad');
  const lblRad = container.querySelector('#plm-lbl-rad');
  slRad?.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    ap.radiusPx = val;
    if (lblRad) lblRad.textContent = `${val} px`;
    ui.applyTheme();
  });
  slRad?.addEventListener('change', () => saveConfig());

  const slFont = container.querySelector('#plm-sl-fscale');
  const lblFont = container.querySelector('#plm-lbl-fscale');
  slFont?.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    ap.fontScale = val;
    if (lblFont) lblFont.textContent = `${val}%`;
    ui.applyTheme();
  });
  slFont?.addEventListener('change', () => saveConfig());

  const slBlur = container.querySelector('#plm-sl-blur');
  const lblBlur = container.querySelector('#plm-lbl-blur');
  slBlur?.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    ap.glassBlur = val;
    if (lblBlur) lblBlur.textContent = `${val} px`;
    ui.applyTheme();
  });
  slBlur?.addEventListener('change', () => saveConfig());

  /* ── Performance Lite Toggle ── */
  container.querySelector('#plm-perf-lite')?.addEventListener('click', () => {
    ap.performanceLite = !ap.performanceLite;
    saveConfig();
    ui.applyTheme();
    renderSettingsTab(container, ui);
    ui.snack(
      ap.performanceLite
        ? 'เปิดโหมด Performance Lite แล้ว (ปิดเงา เบลอ และแอนิเมชันทั้งหมด)'
        : 'ปิดโหมด Performance Lite แล้ว (กลับสู่เอฟเฟกต์ปกติ)',
      'ok'
    );
  });

  /* ── Dock Toggles & Pickers ── */
  container.querySelectorAll('[data-dmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.mode = btn.getAttribute('data-dmode');
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-dsw]').forEach((el) => {
    el.addEventListener('click', () => {
      const k = el.getAttribute('data-dsw');
      d[k] = !d[k];
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-dside]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.side = btn.getAttribute('data-dside');
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-dshape]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.shape = btn.getAttribute('data-dshape');
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-dlook]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.look = btn.getAttribute('data-dlook');
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-dicon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.icon = btn.getAttribute('data-dicon');
      saveConfig();
      ui.applyDockStyle();
      renderSettingsTab(container, ui);
    });
  });

  /* ── Theme, Accent & Style Pickers ── */
  container.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cfg.theme = btn.getAttribute('data-theme');
      saveConfig();
      ui.applyTheme();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelectorAll('[data-acc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ap.customAccent = btn.getAttribute('data-acc') || '';
      saveConfig();
      ui.applyTheme();
      renderSettingsTab(container, ui);
    });
  });

  container.querySelector('#plm-acc-picker')?.addEventListener('input', (e) => {
    ap.customAccent = e.target.value;
    ui.applyTheme();
  });
  container.querySelector('#plm-acc-picker')?.addEventListener('change', () => {
    saveConfig();
    renderSettingsTab(container, ui);
  });

  container.querySelector('[data-act="clear-accent"]')?.addEventListener('click', () => {
    ap.customAccent = '';
    saveConfig();
    ui.applyTheme();
    renderSettingsTab(container, ui);
  });

  container.querySelectorAll('[data-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cfg.style = btn.getAttribute('data-style');
      ap.radiusPx = null; // Let chosen style's radius shine unless slider adjusted
      saveConfig();
      ui.applyTheme();
      renderSettingsTab(container, ui);
    });
  });

  /* ── Font Studio & Update Log Actions ── */
  container.querySelectorAll('[data-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ap.fontId = btn.getAttribute('data-font') || 'ibm';
      ap.customFont = '';
      saveConfig();
      ui.applyTheme();
      renderSettingsTab(container, ui);
      const picked = FONT_PRESETS.find((f) => f.id === ap.fontId);
      if (picked) ui.snack(`เปลี่ยนฟอนต์เป็น ${picked.name} แล้ว`, 'ok');
    });
  });

  container.querySelector('[data-act="save-font"]')?.addEventListener('click', () => {
    ap.customFont = container.querySelector('#plm-custom-font')?.value?.trim() || '';
    saveConfig();
    ui.applyTheme();
    renderSettingsTab(container, ui);
    ui.snack(ap.customFont ? `ใช้ฟอนต์กำหนดเอง "${ap.customFont}" แล้ว` : 'กลับไปใช้เซ็ตฟอนต์มาตรฐาน', 'ok');
  });

  container.querySelector('[data-act="clear-font"]')?.addEventListener('click', () => {
    ap.customFont = '';
    saveConfig();
    ui.applyTheme();
    renderSettingsTab(container, ui);
  });

  container.querySelector('[data-act="open-log-os"]')?.addEventListener('click', () => {
    ui.openUpdateLogModal?.('os');
  });

  container.querySelector('[data-act="open-log-preset"]')?.addEventListener('click', () => {
    ui.openUpdateLogModal?.('preset');
  });

  /* ── Preset Migrator & Cleaner ── */
  const migOffSw = container.querySelector('#plm-mig-off-rx');
  migOffSw?.addEventListener('click', () => {
    const next = migOffSw.getAttribute('data-on') !== '1';
    migOffSw.setAttribute('data-on', next ? '1' : '0');
    migOffSw.classList.toggle('on', next);
  });

  const runPresetUpgrade = (rawObj, baseName) => {
    const disableCardRegexes = migOffSw?.getAttribute('data-on') === '1';
    const { upgraded, report } = upgradePrismaPreset(rawObj, { disableCardRegexes });
    const cleanBase = String(baseName || 'PRISMA_LUMINARY')
      .replace(/\.json$/i, '')
      .replace(/_v18_7.*$/i, '')
      .replace(/\s+/g, '_');
    const outName = `${cleanBase}_v18_8_${disableCardRegexes ? 'NativeOnly' : 'Clean'}.json`;
    downloadJsonFile(upgraded, outName);

    const lines = [
      `• ถอดสคริปต์ Tavern Helper เก่า: <b>${report.removedTavernScripts.length}</b> รายการ (ลดขนาด ${(report.savedBytes / 1024).toFixed(1)} KB)`,
      `• สแกนและล้าง API Key ที่แฝงอยู่: <b>${report.secretsRedacted === 0 ? 'สะอาด 0 คีย์' : `ลบออก ${report.secretsRedacted} จุด`}</b>`,
      `• เคลียร์ assistant_prefill ที่ตีกับ Proxy: <b>${report.clearedPrefill ? 'ล้างแล้ว' : 'สะอาดอยู่แล้ว'}</b>`,
      `• แก้ fn-core-jailbreak (assistant → system): <b>${report.fixedJailbreakRole ? 'แก้แล้ว' : 'ปกติ'}</b>`,
      `• อัปเกรด Final Output Contract (Depth 0 User): <b>${report.upgradedOutputContract ? 'อัปเกรดแล้ว' : 'ไม่พบ'}</b>`,
      `• ซิงก์สถานะเปิด/ปิดกับ prompt_order: <b>${report.syncedEnabledFlags}</b> รายการ`,
      `• เก็บ Thinker ครบ <b>${report.thinkersPreserved}</b> ตัว และ Regex เดิมครบ <b>${report.totalRegexes}</b> รายการ${disableCardRegexes ? ` (ปิด Regex การ์ดล่วงหน้า ${report.cardRegexesDisabled} ตัว)` : ''}`,
    ];
    ui.openModal({
      title: `อัปเกรดพรีเซ็ตสำเร็จ (${outName})`,
      bodyHTML: `<div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.55">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`,
      confirmLabel: 'เรียบร้อย',
      hideCancel: true,
    });
    ui.snack(`ดาวน์โหลด ${outName} แล้ว`, 'ok');
  };

  container.querySelector('[data-act="mig-auto-switch"]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const disableCardRegexes = migOffSw?.getAttribute('data-on') === '1';
    btn.disabled = true;
    btn.textContent = 'กำลังอัปเดตและสลับใช้...';
    try {
      const res = await autoUpdateAndSwitchPreset({ mode: 'upgrade_active', disableCardRegexes });
      await scanPreset();
      ui.refreshHeader();
      renderSettingsTab(container, ui);
      ui.snack(`อัปเดตและสลับใช้ "${res.name}" ใน SillyTavern เรียบร้อยแล้ว!`, 'ok');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = '⚡ อัปเดตและสลับใช้ใน ST อัตโนมัติ';
      ui.snack(`อัปเดตอัตโนมัติไม่สำเร็จ: ${err.message}`, 'err');
    }
  });

  container.querySelector('[data-act="mig-official-switch"]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const disableCardRegexes = migOffSw?.getAttribute('data-on') === '1';
    btn.disabled = true;
    btn.textContent = 'กำลังโหลดเข้า ST...';
    try {
      const res = await autoUpdateAndSwitchPreset({
        mode: disableCardRegexes ? 'official_native' : 'official_clean',
      });
      await scanPreset();
      ui.refreshHeader();
      renderSettingsTab(container, ui);
      ui.snack(`ติดตั้งและสลับใช้ "${res.name}" เรียบร้อยแล้ว!`, 'ok');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'โหลดชุดทางการ v18.8 Clean เข้า ST';
      ui.snack(`ติดตั้งอัตโนมัติไม่สำเร็จ: ${err.message}`, 'err');
    }
  });

  container.querySelector('[data-act="mig-active"]')?.addEventListener('click', async () => {
    const active = await getActivePreset();
    if (!active?.data) {
      ui.snack('ไม่พบพรีเซ็ตที่เปิดใช้งานอยู่ใน SillyTavern', 'err');
      return;
    }
    try {
      runPresetUpgrade(active.data, active.name || 'PRISMA_LUMINARY');
    } catch (err) {
      ui.snack(`อัปเกรดไม่สำเร็จ: ${err.message}`, 'err');
    }
  });

  const fileInput = container.querySelector('#plm-mig-file-in');
  container.querySelector('[data-act="mig-file"]')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      runPresetUpgrade(parsed, file.name);
    } catch (err) {
      ui.snack(`อ่านไฟล์ไม่สำเร็จ: ${err.message}`, 'err');
    } finally {
      e.target.value = '';
    }
  });

  /* ── Backup & Reset ── */
  container.querySelector('[data-act="export"]')?.addEventListener('click', async () => {
    const safeCopy = clone(cfg);
    if (safeCopy.engine && 'key' in safeCopy.engine) delete safeCopy.engine.key;
    const json = JSON.stringify(safeCopy, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      ui.snack('คัดลอก JSON การตั้งค่าลงคลิปบอร์ดแล้ว (ปลอด API Key)', 'ok');
    } catch (_) {
      ui.openModal({
        title: 'JSON การตั้งค่า PRISMA OS',
        bodyHTML: `<textarea class="plm-ta mono" readonly>${esc(json)}</textarea>`,
        confirmLabel: 'ปิด',
        hideCancel: true,
      });
    }
  });

  container.querySelector('[data-act="import"]')?.addEventListener('click', () => {
    ui.openModal({
      title: 'นำเข้าการตั้งค่า PRISMA OS (JSON)',
      bodyHTML: `<textarea class="plm-ta mono" id="plm-imp-ta" placeholder="วาง JSON ที่คัดลอกไว้ที่นี่..."></textarea>`,
      confirmLabel: 'นำเข้าทันที',
      onConfirm: () => {
        try {
          const parsed = JSON.parse(document.getElementById('plm-imp-ta')?.value || '');
          const merged = deepMerge(clone(DEFAULT_CONFIG), parsed);
          Object.assign(cfg, merged);
          saveConfig();
          ui.applyTheme();
          ui.applyDockStyle();
          renderSettingsTab(container, ui);
          ui.snack('นำเข้าการตั้งค่าเรียบร้อย', 'ok');
          return true;
        } catch (_) {
          ui.snack('รูปแบบ JSON ไม่ถูกต้อง', 'err');
          return false;
        }
      },
    });
  });

  container.querySelector('[data-act="reset"]')?.addEventListener('click', () => {
    ui.openModal({
      title: 'รีเซ็ตการตั้งค่า PRISMA OS',
      bodyHTML: `<p class="plm-meta">ต้องการคืนค่าธีม ปุ่มลอย และเส้นทางแท็กทั้งหมดกลับเป็นค่าเริ่มต้นหรือไม่? (ข้อมูลแชทและพรีเซ็ตไม่ถูกลบ)</p>`,
      confirmLabel: 'ยืนยันรีเซ็ต',
      onConfirm: () => {
        Object.assign(cfg, clone(DEFAULT_CONFIG));
        saveConfig();
        ui.applyTheme();
        ui.applyDockStyle();
        renderSettingsTab(container, ui);
        ui.snack('คืนค่าเริ่มต้นเรียบร้อย', 'ok');
        return true;
      },
    });
  });
}
