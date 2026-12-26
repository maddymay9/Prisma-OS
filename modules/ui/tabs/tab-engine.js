/**
 * PRISMA OS v3.0 — Tab 8: Dual Engine / Background API (Mobile-Safe Tactile Mode Cards)
 */

import {
  getConfig,
  getConnectionProfiles,
  getLocalApiKey,
  saveConfig,
  setLocalApiKey,
} from '../../core/st-bridge.js';
import { esc } from '../../core/utils.js';

export function renderEngineTab(container, ui) {
  const cfg = getConfig();
  const eng = cfg.engine;
  const profiles = getConnectionProfiles();
  const savedKey = getLocalApiKey();
  const isCustom = ['openai', 'gemini', 'claude'].includes(eng.provider);

  container.innerHTML = `
    <div class="plm-box">
      <div class="plm-box-hd">
        <div class="plm-box-title">โหมดการทำงาน (Dual Engine Architecture)</div>
        <span class="plm-ver-tag">${eng.mode === 'A' ? '0 API เพิ่ม' : 'Background API'}</span>
      </div>

      <div class="plm-mode-grid">
        <button type="button" class="plm-mode-card${eng.mode === 'A' ? ' on' : ''}" data-emode="A">
          <div class="plm-mode-card-hd">
            <span>Mode A · Tag Sync</span>
            <span class="plm-radio${eng.mode === 'A' ? ' on' : ''}"></span>
          </div>
          <p>ดึงแท็ก UI และบล็อก ⚡S จากคำตอบหลักโดยตรง ไม่เรียก API เพิ่ม ประหยัดและเสถียรที่สุด</p>
        </button>

        <button type="button" class="plm-mode-card${eng.mode === 'B' ? ' on' : ''}" data-emode="B">
          <div class="plm-mode-card-hd">
            <span>Mode B · Background API</span>
            <span class="plm-radio${eng.mode === 'B' ? ' on' : ''}"></span>
          </div>
          <p>เรียกโมเดลเบื้องหลังแยกต่างหากสำหรับสร้าง Gadget (กระเป๋า / ความสัมพันธ์ / สแกนชุด)</p>
        </button>
      </div>
    </div>

    ${
      eng.mode === 'B'
        ? `<div class="plm-box">
            <div class="plm-box-title" style="margin-bottom:10px">ตั้งค่า Background API</div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <div>
                <div class="plm-meta" style="margin-bottom:4px">ผู้ให้บริการ (Provider)</div>
                <select class="plm-sel" id="plm-eng-prov">
                  <option value="st_raw"${eng.provider === 'st_raw' ? ' selected' : ''}>SillyTavern Current Connection (generateRaw · แนะนำ)</option>
                  <option value="st_profile"${eng.provider === 'st_profile' ? ' selected' : ''}>SillyTavern Connection Profile</option>
                  <option value="openai"${eng.provider === 'openai' ? ' selected' : ''}>OpenAI-Compatible Endpoint (Custom)</option>
                </select>
              </div>

              ${
                eng.provider === 'st_profile'
                  ? `<div>
                      <div class="plm-meta" style="margin-bottom:4px">Connection Profile</div>
                      <select class="plm-sel" id="plm-eng-prof">
                        <option value="">-- เลือกโปรไฟล์ --</option>
                        ${profiles.map((p) => `<option value="${esc(p)}"${eng.profileName === p ? ' selected' : ''}>${esc(p)}</option>`).join('')}
                      </select>
                    </div>`
                  : ''
              }

              ${
                isCustom
                  ? `<div>
                      <div class="plm-meta" style="margin-bottom:4px">Endpoint URL</div>
                      <input class="plm-in mono" id="plm-eng-ep" placeholder="https://api.example.com/v1/chat/completions" value="${esc(eng.endpoint || '')}" />
                    </div>
                    <div>
                      <div class="plm-meta" style="margin-bottom:4px">Model ID</div>
                      <input class="plm-in mono" id="plm-eng-mod" placeholder="gemini-2.5-flash / gpt-4o-mini" value="${esc(eng.model || '')}" />
                    </div>
                    <div>
                      <div class="plm-meta" style="margin-bottom:4px">API Key (เก็บเฉพาะในเครื่อง localStorage · ไม่ถูกบันทึกลงพรีเซ็ตหรือ Export)</div>
                      <input class="plm-in mono" type="password" id="plm-eng-key" placeholder="sk-..." value="${esc(savedKey)}" />
                    </div>`
                  : ''
              }

              <div class="plm-row">
                <div class="plm-row-tx">
                  <b>ความถี่รันอัตโนมัติ (Cadence Throttle)</b>
                  <span>รันเบื้องหลังทุกกี่ตาเพื่อประหยัดโควต้า</span>
                </div>
                <div class="plm-seg">
                  ${[1, 2, 3, 5]
                    .map((n) => `<button class="${eng.cadence === n ? 'on' : ''}" data-cad="${n}">ทุก ${n} ตา</button>`)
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

              ${isCustom ? `<div class="plm-toolbar" style="justify-content:flex-end"><button class="plm-btn acc" data-act="save-api">บันทึกการตั้งค่า API</button></div>` : ''}
            </div>
          </div>`
        : ''
    }

    <div class="plm-diag-item ok">
      <strong>ความปลอดภัยของ API Key</strong>
      <div class="plm-meta" style="margin-top:4px">PRISMA OS v3.0 แยก API Key ออกจากไฟล์พรีเซ็ตและไฟล์สำรองข้อมูล 100% เพื่อป้องกันคีย์หลุดเวลาแชร์พรีเซ็ตให้ผู้อื่น</div>
    </div>
  `;

  container.querySelectorAll('[data-emode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      eng.mode = btn.getAttribute('data-emode');
      saveConfig();
      renderEngineTab(container, ui);
    });
  });

  container.querySelector('#plm-eng-prov')?.addEventListener('change', (e) => {
    eng.provider = e.target.value;
    saveConfig();
    renderEngineTab(container, ui);
  });

  container.querySelector('#plm-eng-prof')?.addEventListener('change', (e) => {
    eng.profileName = e.target.value;
    saveConfig();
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

  container.querySelector('[data-act="save-api"]')?.addEventListener('click', () => {
    eng.endpoint = container.querySelector('#plm-eng-ep')?.value?.trim() || '';
    eng.model = container.querySelector('#plm-eng-mod')?.value?.trim() || '';
    const k = container.querySelector('#plm-eng-key')?.value || '';
    setLocalApiKey(k);
    saveConfig();
    ui.snack('บันทึกการตั้งค่า API เรียบร้อย (คีย์ถูกเก็บในเครื่องเท่านั้น)', 'ok');
  });
}
