/**
 * PRISMA OS v3.1 — Tab 8: 3-Mode Engine (Mode A · Mode H Hybrid · Mode B Background)
 * Dedicated OS Lane with SillyTavern Connection Profiles OR Custom API Backend
 * (API URL Presets, Local-Only API Key, Live Sync Models & 1-Tap Test Connection).
 */

import {
  getConfig,
  getConnectionProfiles,
  getLocalApiKey,
  saveConfig,
  setLocalApiKey,
} from '../../core/st-bridge.js';
import { esc } from '../../core/utils.js';
import { syncBackendModels, testDedicatedConnection } from '../../engines/dual-engine.js';

const ENDPOINT_PRESETS = [
  { id: 'openai',     label: 'OpenAI',     url: 'https://api.openai.com/v1' },
  { id: 'gemini',     label: 'Gemini',     url: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { id: 'openrouter', label: 'OpenRouter', url: 'https://openrouter.ai/api/v1' },
  { id: 'deepseek',   label: 'DeepSeek',   url: 'https://api.deepseek.com/v1' },
];

let _testStatus = null; // { ok, text }
let _busy = '';         // '' | 'sync' | 'test'
let _showKey = false;

export function renderEngineTab(container, ui) {
  const cfg = getConfig();
  const eng = cfg.engine;
  if (!eng.hybrid) eng.hybrid = { gadgets: true, continuity: true, tools: true };

  const profiles = getConnectionProfiles();
  const savedKey = getLocalApiKey();
  const prov = eng.provider === 'openai' || eng.provider === 'gemini' || eng.provider === 'claude' ? 'custom' : (eng.provider || 'st_raw');
  const isCustom = prov === 'custom';
  const showLaneConfig = eng.mode === 'H' || eng.mode === 'B';
  const cachedModels = Array.isArray(eng.cachedModels) ? eng.cachedModels : [];

  const modeBadge =
    eng.mode === 'A'
      ? '0 API เพิ่ม'
      : eng.mode === 'H'
      ? 'Hybrid · เลนพิเศษเมื่อกดเอง'
      : 'Background อัตโนมัติ';

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">โหมดการทำงาน (3-Mode Engine)</div>
        <span class="plm-ver-tag">${modeBadge}</span>
      </div>

      <div class="plm-mode-stack">
        <button type="button" class="plm-mode-card${eng.mode === 'A' ? ' on' : ''}" data-emode="A">
          <div class="plm-mode-card-hd">
            <span>Mode A · Tag Sync (ประหยัดสุด)</span>
            <span class="plm-radio${eng.mode === 'A' ? ' on' : ''}"></span>
          </div>
          <p>ดึงแท็ก UI และบล็อก ⚡S จากคำตอบหลักทั้งหมด 0 API เพิ่ม (กดเรียก Gadget จะวางคำสั่งลงช่องแชทให้)</p>
        </button>

        <button type="button" class="plm-mode-card${eng.mode === 'H' ? ' on' : ''}" data-emode="H">
          <div class="plm-mode-card-hd">
            <span>Mode H · Hybrid เลนพิเศษ <span class="plm-ver-tag" style="margin-left:4px">แนะนำ</span></span>
            <span class="plm-radio${eng.mode === 'H' ? ' on' : ''}"></span>
          </div>
          <p>โรลเพลย์ปกติใช้ Mode A (0 API เพิ่ม) แต่เมื่อกดเรียก Gadget, สแกนวันเริ่มต้นเรื่อง หรือคำสั่งผ่าน OS เอง จะวิ่งเลนพิเศษที่ตั้งไว้ทันที</p>
        </button>

        <button type="button" class="plm-mode-card${eng.mode === 'B' ? ' on' : ''}" data-emode="B">
          <div class="plm-mode-card-hd">
            <span>Mode B · Full Background API</span>
            <span class="plm-radio${eng.mode === 'B' ? ' on' : ''}"></span>
          </div>
          <p>ใช้เลนพิเศษทั้งงานกดเรียกเองและรันเบื้องหลังอัตโนมัติตามรอบเทิร์น</p>
        </button>
      </div>
    </div>

    ${
      eng.mode === 'H'
        ? `<div class="plm-box">
            <div class="plm-box-hd">
              <div class="plm-box-title">งานที่ส่งเข้าเลนพิเศษ (Hybrid Lane Rules)</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>กดเรียก Gadget ด้วยตัวเอง</b>
                  <span>กระเป๋าไอเทม [BAG_UI], สแกนชุด [WEAR], ผังความสัมพันธ์, สรุปเนื้อเรื่อง</span>
                </div>
                <div class="plm-sw${eng.hybrid.gadgets !== false ? ' on' : ''}" data-hsw="gadgets"></div>
              </div>
              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>AI สแกนวันเริ่มต้นเรื่อง &amp; ยุคสมัย (Continuity)</b>
                  <span>ให้เลนพิเศษช่วยอ่าน Lorebook + การ์ดตัวละครเพื่อปักหมุดไทม์ไลน์แม่นยำ</span>
                </div>
                <div class="plm-sw${eng.hybrid.continuity !== false ? ' on' : ''}" data-hsw="continuity"></div>
              </div>
              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>เครื่องมือวิเคราะห์อื่นๆ ใน OS</b>
                  <span>ใช้เลนพิเศษแทนโมเดลหลักสำหรับงานวิเคราะห์เสริม</span>
                </div>
                <div class="plm-sw${eng.hybrid.tools !== false ? ' on' : ''}" data-hsw="tools"></div>
              </div>
            </div>
          </div>`
        : ''
    }

    ${
      showLaneConfig
        ? `<div class="plm-box">
            <div class="plm-box-hd">
              <div class="plm-box-title">ช่องทางเชื่อมต่อเลนพิเศษ (OS Dedicated Lane)</div>
            </div>

            <div class="plm-mode-grid" style="margin-bottom:12px">
              <button type="button" class="plm-mode-card${!isCustom ? ' on' : ''}" data-lane="st">
                <div class="plm-mode-card-hd">
                  <span>SillyTavern Profile</span>
                  <span class="plm-radio${!isCustom ? ' on' : ''}"></span>
                </div>
                <p>เลือกใช้ Connection Profile ที่เซฟไว้ใน ST โดยตรง ไม่ต้องกรอกคีย์ซ้ำ</p>
              </button>

              <button type="button" class="plm-mode-card${isCustom ? ' on' : ''}" data-lane="custom">
                <div class="plm-mode-card-hd">
                  <span>Custom API Backend</span>
                  <span class="plm-radio${isCustom ? ' on' : ''}"></span>
                </div>
                <p>กรอก URL + API Key แยกอิสระ กด Sync Model และเชื่อมต่อทดสอบได้ทันที</p>
              </button>
            </div>

            ${
              !isCustom
                ? `<div style="display:flex;flex-direction:column;gap:10px">
                    <div>
                      <div class="plm-meta" style="margin-bottom:4px">เลือกโปรไฟล์การเชื่อมต่อของ SillyTavern</div>
                      <select class="plm-sel" id="plm-eng-prof">
                        <option value="__st_raw__"${prov === 'st_raw' || !eng.profileName ? ' selected' : ''}>ใช้การเชื่อมต่อปัจจุบันของ ST (generateRaw)</option>
                        ${profiles
                          .map(
                            (p) =>
                              `<option value="${esc(p.id)}"${prov === 'st_profile' && (eng.profileName === p.id || eng.profileName === p.name) ? ' selected' : ''}>${esc(p.name)}${p.model ? ` · ${esc(p.model)}` : ''}</option>`
                          )
                          .join('')}
                      </select>
                      ${
                        !profiles.length
                          ? `<div class="plm-meta" style="margin-top:5px">ยังไม่พบ Connection Profile ใน ST (สร้างได้ในเมนูปลั๊กไฟของ ST → Connection Profile หรือใช้การเชื่อมต่อปัจจุบันได้ทันที)</div>`
                          : ''
                      }
                    </div>
                    <div class="plm-toolbar">
                      <button type="button" class="plm-btn sm" data-act="refresh-prof">รีเฟรชรายการโปรไฟล์</button>
                      <button type="button" class="plm-btn sm acc" data-act="test-conn" ${_busy ? 'disabled' : ''}>${_busy === 'test' ? 'กำลังทดสอบ...' : '⚡ ทดสอบการเชื่อมต่อ'}</button>
                    </div>
                  </div>`
                : `<div style="display:flex;flex-direction:column;gap:10px">
                    <div>
                      <div class="plm-meta" style="margin-bottom:5px">เลือกปลายทางด่วน (Quick Presets)</div>
                      <div class="plm-chips">
                        ${ENDPOINT_PRESETS.map(
                          (ep) => `<button type="button" class="plm-chip${eng.endpoint === ep.url ? ' on' : ''}" data-ep-preset="${esc(ep.url)}">${esc(ep.label)}</button>`
                        ).join('')}
                      </div>
                    </div>

                    <div>
                      <div class="plm-meta" style="margin-bottom:4px">API Backend URL (รองรับ OpenAI-Compatible /v1)</div>
                      <input class="plm-in mono" id="plm-eng-ep" placeholder="https://api.openai.com/v1" value="${esc(eng.endpoint || '')}" />
                    </div>

                    <div>
                      <div class="plm-meta" style="margin-bottom:4px">API Key (เก็บใน localStorage เครื่องนี้เท่านั้น · ไม่ปนลงพรีเซ็ต)</div>
                      <div style="display:flex;gap:6px">
                        <input class="plm-in mono" style="flex:1" type="${_showKey ? 'text' : 'password'}" id="plm-eng-key" placeholder="sk-... / AIza..." value="${esc(savedKey)}" />
                        <button type="button" class="plm-btn sm" data-act="toggle-key">${_showKey ? 'ซ่อน' : 'แสดง'}</button>
                      </div>
                    </div>

                    <div>
                      <div class="plm-box-hd" style="margin-bottom:4px">
                        <span class="plm-meta">Model ID ${cachedModels.length ? `(ซิงก์แล้ว ${cachedModels.length} โมเดล)` : ''}</span>
                        <button type="button" class="plm-btn sm" data-act="sync-models" ${_busy ? 'disabled' : ''}>${_busy === 'sync' ? 'กำลังซิงก์...' : '🔄 Sync Model'}</button>
                      </div>
                      ${
                        cachedModels.length
                          ? `<select class="plm-sel" id="plm-eng-mod-sel" style="margin-bottom:6px">
                              <option value="">-- เลือกจากโมเดลที่ซิงก์มา --</option>
                              ${cachedModels.map((m) => `<option value="${esc(m)}"${eng.model === m ? ' selected' : ''}>${esc(m)}</option>`).join('')}
                            </select>`
                          : ''
                      }
                      <input class="plm-in mono" id="plm-eng-mod" placeholder="gemini-2.5-flash / gpt-4o-mini / deepseek-chat" value="${esc(eng.model || '')}" />
                    </div>

                    <div class="plm-toolbar" style="justify-content:space-between">
                      <button type="button" class="plm-btn sm" data-act="test-conn" ${_busy ? 'disabled' : ''}>${_busy === 'test' ? 'กำลังทดสอบ...' : '⚡ ทดสอบการเชื่อมต่อ'}</button>
                      <button type="button" class="plm-btn sm acc" data-act="save-api">บันทึกและเชื่อมต่อ</button>
                    </div>
                  </div>`
            }

            ${
              _testStatus
                ? `<div class="plm-diag-item ${_testStatus.ok ? 'ok' : 'warn'}" style="margin-top:10px">
                    <strong>${_testStatus.ok ? '✓ เชื่อมต่อสำเร็จ' : '⚠ เชื่อมต่อไม่สำเร็จ'}</strong>
                    <div class="plm-meta" style="margin-top:3px">${esc(_testStatus.text)}</div>
                  </div>`
                : ''
            }
          </div>`
        : ''
    }

    ${
      eng.mode === 'B'
        ? `<div class="plm-box">
            <div class="plm-box-title" style="margin-bottom:10px">การควบคุมรอบรันอัตโนมัติ (Mode B)</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ความถี่รันอัตโนมัติ (Cadence)</b>
                  <span>รันเบื้องหลังทุกกี่ตาเพื่อประหยัดโควต้า</span>
                </div>
                <div class="plm-seg">
                  ${[1, 2, 3, 5]
                    .map((n) => `<button type="button" class="${eng.cadence === n ? 'on' : ''}" data-cad="${n}">ทุก ${n} ตา</button>`)
                    .join('')}
                </div>
              </div>
              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>Event-Driven Auto-Guard</b>
                  <span>ข้ามการเรียก API หากตานั้นไม่มีการเปลี่ยนฉากหรือเหตุการณ์สำคัญ</span>
                </div>
                <div class="plm-sw${eng.autoGuard ? ' on' : ''}" data-act="toggle-guard"></div>
              </div>
            </div>
          </div>`
        : ''
    }

    <div class="plm-diag-item ok">
      <strong>ความปลอดภัยของ API Key</strong>
      <div class="plm-meta" style="margin-top:4px">PRISMA OS แยก API Key เก็บไว้เฉพาะในเครื่อง (localStorage) ไม่บันทึกลงไฟล์พรีเซ็ตหรือไฟล์สำรอง JSON 100%</div>
    </div>
  `;

  const saveDraftFields = () => {
    if (!isCustom) return;
    const ep = container.querySelector('#plm-eng-ep')?.value?.trim();
    const mod = container.querySelector('#plm-eng-mod')?.value?.trim();
    const key = container.querySelector('#plm-eng-key')?.value;
    if (ep !== undefined) eng.endpoint = ep;
    if (mod !== undefined) eng.model = mod;
    if (key !== undefined) setLocalApiKey(key);
    saveConfig();
  };

  container.querySelectorAll('[data-emode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      eng.mode = btn.getAttribute('data-emode');
      _testStatus = null;
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelectorAll('[data-hsw]').forEach((el) => {
    el.addEventListener('click', () => {
      const k = el.getAttribute('data-hsw');
      eng.hybrid[k] = eng.hybrid[k] === false ? true : false;
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelectorAll('[data-lane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lane = btn.getAttribute('data-lane');
      eng.provider = lane === 'custom' ? 'custom' : (eng.profileName ? 'st_profile' : 'st_raw');
      _testStatus = null;
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelector('#plm-eng-prof')?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === '__st_raw__') {
      eng.provider = 'st_raw';
      eng.profileName = '';
    } else {
      eng.provider = 'st_profile';
      eng.profileName = val;
    }
    _testStatus = null;
    saveConfig();
  });

  container.querySelector('[data-act="refresh-prof"]')?.addEventListener('click', () => {
    renderEngineTab(container, ui);
    ui.snack(`พบ Connection Profile ใน ST ${getConnectionProfiles().length} รายการ`, 'ok');
  });

  container.querySelectorAll('[data-ep-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveDraftFields();
      eng.endpoint = btn.getAttribute('data-ep-preset') || '';
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelector('#plm-eng-mod-sel')?.addEventListener('change', (e) => {
    if (e.target.value) {
      eng.model = e.target.value;
      const inp = container.querySelector('#plm-eng-mod');
      if (inp) inp.value = e.target.value;
      saveConfig();
    }
  });

  container.querySelector('[data-act="toggle-key"]')?.addEventListener('click', () => {
    saveDraftFields();
    _showKey = !_showKey;
    renderEngineTab(container, ui);
  });

  container.querySelector('[data-act="sync-models"]')?.addEventListener('click', async () => {
    saveDraftFields();
    _busy = 'sync';
    _testStatus = null;
    renderEngineTab(container, ui);
    try {
      const res = await syncBackendModels(eng.endpoint, getLocalApiKey());
      _testStatus = { ok: true, text: `ซิงก์สำเร็จ พบ ${res.count} โมเดลจาก ${eng.endpoint}` };
      ui.snack(`ซิงก์รายชื่อโมเดลสำเร็จ (${res.count} โมเดล)`, 'ok');
    } catch (err) {
      _testStatus = { ok: false, text: err?.message || String(err) };
      ui.snack(`ซิงก์โมเดลไม่สำเร็จ: ${err?.message || err}`, 'err');
    } finally {
      _busy = '';
      renderEngineTab(container, ui);
    }
  });

  container.querySelector('[data-act="save-api"]')?.addEventListener('click', () => {
    saveDraftFields();
    ui.snack('บันทึกการตั้งค่า Custom API เรียบร้อย (คีย์เก็บเฉพาะในเครื่อง)', 'ok');
  });

  container.querySelector('[data-act="test-conn"]')?.addEventListener('click', async () => {
    saveDraftFields();
    _busy = 'test';
    _testStatus = null;
    renderEngineTab(container, ui);
    try {
      const res = await testDedicatedConnection();
      _testStatus = {
        ok: true,
        text: `เชื่อมต่อ "${res.target}" สำเร็จ (${res.ms} ms) · ตอบกลับ: ${res.reply}`,
      };
      ui.snack(`เชื่อมต่อสำเร็จ (${res.ms} ms)`, 'ok');
    } catch (err) {
      _testStatus = { ok: false, text: err?.message || String(err) };
      ui.snack(`ทดสอบไม่ผ่าน: ${err?.message || err}`, 'err');
    } finally {
      _busy = '';
      renderEngineTab(container, ui);
    }
  });

  container.querySelectorAll('[data-cad]').forEach((btn) => {
    btn.addEventListener('click', () => {
      eng.cadence = parseInt(btn.getAttribute('data-cad') || '1', 10);
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelector('[data-act="toggle-guard"]')?.addEventListener('click', () => {
    eng.autoGuard = !eng.autoGuard;
    saveConfig();
    renderEngineTab(container, ui);
  });
}
