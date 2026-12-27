/**
 * PRISMA OS v3.0 — Lazy-Mounted UI Shell, Magnetic Edge-Tuck Floating Dock,
 * SillyTavern Toolbar Shortcut, Dynamic Theme/Accent Engine & Logical 9-Tab Navigation
 */

import {
  OS_CHANGELOG,
  OS_RELEASE_DATE,
  PRESET_CHANGELOG,
  RECOMMENDED_PRESET_VERSION,
  detectPresetVersion,
} from '../core/changelog-data.js';
import { FONT_PRESETS, VERSION } from '../core/constants.js';
import { getConfig, saveConfig } from '../core/st-bridge.js';
import { bus, esc } from '../core/utils.js';
import { getContinuityState, rebuildContinuity } from '../engines/continuity.js';
import { analyzeStagnation } from '../engines/director.js';
import { backfillLibrary, getLibrarySnapshot } from '../engines/dual-engine.js';
import { getLastScan, scanPreset } from '../engines/preset-hub.js';
import { renderCognitionTab } from './tabs/tab-cognition.js';
import { renderContinuityTab } from './tabs/tab-continuity.js';
import { renderDirectorTab } from './tabs/tab-director.js';
import { renderEngineTab } from './tabs/tab-engine.js';
import { renderHubTab } from './tabs/tab-hub.js';
import { renderLibraryTab } from './tabs/tab-library.js';
import { renderRoutingTab } from './tabs/tab-routing.js';
import { renderSetsTab } from './tabs/tab-sets.js';
import { renderSettingsTab } from './tabs/tab-settings.js';

export const DOCK_ICONS = {
  prism: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 21 19 3 19"/><line x1="12" y1="3" x2="12" y2="19"/><line x1="7.5" y1="11" x2="16.5" y2="11"/></svg>`,
  star:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.6 6.8L21 12l-6.4 3.2L12 22l-2.6-6.8L3 12l6.4-3.2L12 2z"/></svg>`,
  moon:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.5 8.5 22 12 15.5 15.5 12 22 8.5 15.5 2 12 8.5 8.5 12 2"/><circle cx="12" cy="12" r="2"/></svg>`,
  orb:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-24 12 12)"/></svg>`,
};

const ICON = {
  hub:        `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>`,
  sets:       `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  routing:    `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.5 8.5L15.5 15.5"/><path d="M18 6h-5a3 3 0 0 0-3 3v6"/></svg>`,
  library:    `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  continuity: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
  cognition:  `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0-6 6c0 2.2 1.2 4.1 3 5.2V17h6v-2.8c1.8-1.1 3-3 3-5.2a6 6 0 0 0-6-6z"/><line x1="9" y1="21" x2="15" y2="21"/></svg>`,
  director:   `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  engine:     `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>`,
  settings:   `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
};

const TABS = [
  { id: 'hub',        label: 'Preset Hub',  icon: ICON.hub,        render: renderHubTab },
  { id: 'sets',       label: 'ชุดพรีเซ็ต',  icon: ICON.sets,       render: renderSetsTab },
  { id: 'routing',    label: 'Routing',     icon: ICON.routing,    render: renderRoutingTab },
  { id: 'library',    label: 'Library',     icon: ICON.library,    render: renderLibraryTab },
  { id: 'continuity', label: 'Continuity',  icon: ICON.continuity, render: renderContinuityTab },
  { id: 'cognition',  label: 'Cognition',   icon: ICON.cognition,  render: renderCognitionTab },
  { id: 'director',   label: 'Director',    icon: ICON.director,   render: renderDirectorTab },
  { id: 'engine',     label: 'Engine/API',  icon: ICON.engine,     render: renderEngineTab },
  { id: 'settings',   label: 'ธีม & ระบบ',  icon: ICON.settings,   render: renderSettingsTab },
];

const DOCK_POS_KEY = 'prisma_os_v3_dock_pos';

let _dockEl = null;
let _toolbarBtnEl = null;
let _islandEl = null;
let _rootEl = null;
let _activeTab = 'hub';
let _isOpen = false;
let _openedAtTs = 0;
let _lastContinuityChatKey = '';
let _islandTimer = null;
let _snackTimer = null;
let _tuckTimer = null;
let _menuRetryTimer = null;
let _unsubs = [];
let _initOpts = {};

function readSavedDockPos() {
  try {
    const raw = localStorage.getItem(DOCK_POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && (p.side === 'left' || p.side === 'right') && Number.isFinite(Number(p.yPct))) {
      return { side: p.side, yPct: Math.max(8, Math.min(88, Math.round(Number(p.yPct)))) };
    }
  } catch (_) {}
  return null;
}

function writeSavedDockPos(side, yPct) {
  try {
    localStorage.setItem(DOCK_POS_KEY, JSON.stringify({ side, yPct }));
  } catch (_) {}
}

const uiApi = {
  applyTheme,
  applyDockStyle,
  refreshHeader,
  refreshDockBadge,
  snack,
  openModal,
  openUpdateLogModal,
  openSheet,
  closeSheet,
  selectTab,
};

function getDockIconSvg(iconId) {
  return DOCK_ICONS[iconId] || DOCK_ICONS.prism;
}

/* ── Dynamic Font Loader (loads ONLY the selected font preset — zero wasted RAM) ── */
function applyFont(ap = {}) {
  const root = document.documentElement;
  const custom = String(ap.customFont || '').trim();
  const preset = FONT_PRESETS.find((f) => f.id === (ap.fontId || 'ibm')) || FONT_PRESETS[0];

  const linkId = 'plm-font-link';
  let linkEl = document.getElementById(linkId);

  if (custom) {
    const safeCustom = custom.replace(/["'<>]/g, '');
    root.style.setProperty('--plm-font-sans', `'${safeCustom}', ${preset.stack}`);
  } else {
    root.style.setProperty('--plm-font-sans', preset.stack);
  }

  // Only fetch Google Font stylesheet when NOT in Performance Lite / System Native mode
  const wantHref = !ap.performanceLite && preset.href ? preset.href : '';
  if (wantHref) {
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = linkId;
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    if (linkEl.getAttribute('href') !== wantHref) {
      linkEl.setAttribute('href', wantHref);
    }
  } else if (linkEl) {
    linkEl.remove();
  }
}

/* ── Live Theme, Font, Custom Accent, Radius, Font Scale & Glass Blur Engine ── */
export function applyTheme() {
  const cfg = getConfig();
  const root = document.documentElement;
  const ap = cfg.appearance || {};
  root.setAttribute('data-plm-theme', cfg.theme || 'obsidian');
  root.setAttribute('data-plm-style', cfg.style || 'editorial');
  root.setAttribute('data-plm-perf', ap.performanceLite ? 'lite' : 'full');

  applyFont(ap);

  // 1) Custom Accent Color Override (or cleanly revert to theme default)
  if (ap.customAccent && /^#[0-9a-f]{6}$/i.test(ap.customAccent)) {
    root.style.setProperty('--plm-acc', ap.customAccent);
    root.style.setProperty('--plm-acc-g', `color-mix(in srgb, ${ap.customAccent} 15%, transparent)`);
    root.style.setProperty('--plm-glow', `color-mix(in srgb, ${ap.customAccent} 22%, transparent)`);
  } else {
    root.style.removeProperty('--plm-acc');
    root.style.removeProperty('--plm-acc-g');
    root.style.removeProperty('--plm-glow');
  }

  // 2) Corner Radius Override (0..26px)
  if (ap.radiusPx !== null && ap.radiusPx !== undefined && !Number.isNaN(Number(ap.radiusPx))) {
    const r = Math.max(0, Math.min(26, Number(ap.radiusPx)));
    root.style.setProperty('--plm-r-card', `${r}px`);
    root.style.setProperty('--plm-r-ctl', `${Math.max(0, Math.round(r * 0.72))}px`);
    root.style.setProperty('--plm-r-sheet', `${Math.min(30, r + 6)}px`);
  } else {
    root.style.removeProperty('--plm-r-card');
    root.style.removeProperty('--plm-r-ctl');
    root.style.removeProperty('--plm-r-sheet');
  }

  // 3) Glass Blur (0..36px)
  const blur = Math.max(0, Math.min(36, Number(ap.glassBlur ?? 24)));
  root.style.setProperty('--plm-glass-blur', `${blur}px`);

  // 4) UI Font Scale (85..115%)
  const scale = Math.max(85, Math.min(115, Number(ap.fontScale ?? 100)));
  if (_rootEl) {
    _rootEl.style.fontSize = `${(scale / 100) * 16}px`;
  }
}

/* ── Magnetic Edge-Tuck Timer ── */
function scheduleDockTuck(delayMs = 2400) {
  clearTimeout(_tuckTimer);
  const d = getConfig().dock;
  if (!_dockEl) return;
  if (!d.edgeTuck || _isOpen || _dockEl.classList.contains('dragging')) {
    _dockEl.classList.remove('tucked');
    return;
  }
  _tuckTimer = setTimeout(() => {
    if (_dockEl && !_isOpen && !_dockEl.classList.contains('dragging') && getConfig().dock.edgeTuck) {
      _dockEl.classList.add('tucked');
    }
  }, delayMs);
}

export function applyDockStyle() {
  const d = getConfig().dock;
  // Recover persisted dock coordinates if ST settings defaulted before flush
  if (!d._posLoaded) {
    d._posLoaded = true;
    const saved = readSavedDockPos();
    if (saved) {
      d.side = saved.side;
      d.yPct = saved.yPct;
    }
  }
  const mode = d.mode || 'both'; // 'floating' | 'toolbar' | 'both'
  const sizePx = Math.max(10, Math.min(64, Number(d.sizePx ?? 42)));
  const opacity = Math.max(15, Math.min(100, Number(d.opacity ?? 92))) / 100;
  const side = d.side === 'left' ? 'left' : 'right';
  const yPct = Math.min(88, Math.max(8, Number(d.yPct ?? 46)));

  // Expose dock CSS vars globally so Settings live preview mirrors the real dock!
  document.documentElement.style.setProperty('--plm-dock-size', `${sizePx}px`);
  document.documentElement.style.setProperty('--plm-dock-op', String(opacity));

  if (_dockEl) {
    _dockEl.classList.toggle('plm-hidden', mode === 'toolbar');
    _dockEl.setAttribute('data-look', d.look || 'solid');
    _dockEl.setAttribute('data-shape', d.shape || 'squircle');
    _dockEl.setAttribute('data-side', side);
    _dockEl.setAttribute('data-micro', sizePx < 24 ? '2' : sizePx < 34 ? '1' : '0');
    _dockEl.style.top = `${yPct}%`;
    _dockEl.style.bottom = 'auto';

    if (side === 'left') {
      _dockEl.style.left = '10px';
      _dockEl.style.right = 'auto';
    } else {
      _dockEl.style.right = '10px';
      _dockEl.style.left = 'auto';
    }

    const iconWrap = _dockEl.querySelector('.plm-dock-ico');
    if (iconWrap) iconWrap.innerHTML = getDockIconSvg(d.icon);

    if (!d.edgeTuck) {
      clearTimeout(_tuckTimer);
      _dockEl.classList.remove('tucked');
    } else {
      scheduleDockTuck(2000);
    }
  }

  syncToolbarShortcut(mode === 'toolbar' || mode === 'both');
}

/* ── SillyTavern Extensions Menu / Toolbar Shortcut (SillyCore Pattern) ── */
function syncToolbarShortcut(shouldShow) {
  if (!shouldShow) {
    if (_toolbarBtnEl) {
      _toolbarBtnEl.remove();
      _toolbarBtnEl = null;
    }
    return;
  }

  const host =
    _initOpts.toolbarMount ||
    document.querySelector('#prisma-st-toolbar-slot') ||
    document.getElementById('extensionsMenu');

  if (!host) return;

  if (!_toolbarBtnEl || !_toolbarBtnEl.isConnected) {
    const existing = document.getElementById('plm-st-toolbar-btn');
    if (existing) existing.remove();
    _toolbarBtnEl = document.createElement('div');
    _toolbarBtnEl.id = 'plm-st-toolbar-btn';
    _toolbarBtnEl.setAttribute('role', 'button');
    _toolbarBtnEl.tabIndex = 0;
    _toolbarBtnEl.className = 'plm-st-menu-item list-group-item flex-container flexGap5 interactable';
    _toolbarBtnEl.innerHTML = `${DOCK_ICONS.prism}<span>PRISMA OS</span><span class="plm-st-menu-badge">v3</span>`;
    _toolbarBtnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSheet();
    });
    _toolbarBtnEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openSheet();
      }
    });
    host.appendChild(_toolbarBtnEl);
  }
}

export function refreshDockBadge(cotWarn = false) {
  const { unread } = getLibrarySnapshot();
  if (_dockEl) {
    const badge = _dockEl.querySelector('.plm-dock-badge');
    if (cotWarn) {
      _dockEl.classList.add('cot-warn');
      if (badge) badge.textContent = '!';
    } else {
      _dockEl.classList.remove('cot-warn');
      _dockEl.classList.toggle('has-unread', unread > 0);
      if (badge) badge.textContent = unread > 99 ? '99+' : String(unread || '');
    }
  }
  if (_toolbarBtnEl) {
    const b = _toolbarBtnEl.querySelector('.plm-st-menu-badge');
    if (b) b.textContent = cotWarn ? '!' : unread > 0 ? String(unread) : 'v3';
  }
}

export function refreshHeader() {
  if (!_rootEl) return;
  const sub = _rootEl.querySelector('.plm-head-sub');
  const scan = getLastScan();
  if (sub) {
    sub.textContent = scan?.ok
      ? `${scan.name} · ${scan.enabledCount}/${scan.total} เปิดอยู่${scan.activeThinkers[0] ? ` · ${scan.activeThinkers[0].label}` : ''}`
      : 'พร้อมเชื่อมต่อพรีเซ็ต PRISMA LUMINARY';
  }
}

export function snack(msg, kind = '') {
  if (!_rootEl) return;
  const el = _rootEl.querySelector('.plm-snack');
  if (!el) return;
  el.textContent = String(msg || '');
  el.className = `plm-snack show${kind ? ` ${kind}` : ''}`;
  clearTimeout(_snackTimer);
  _snackTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

export function showIsland({ title, details = [], kind = 'ok', autoHideMs = 4800, actionTab = null }) {
  const cfg = getConfig();
  if (cfg.cognition.islandToast === 'off') return;
  if (cfg.cognition.islandToast === 'dock_only') {
    refreshDockBadge(kind === 'warn');
    return;
  }
  if (!_islandEl) mountIsland();

  _islandEl.className = `show ${kind}`;
  _islandEl.innerHTML = `
    <div class="plm-isl-bar">
      <span>${kind === 'warn' ? '⚠' : '◈'}</span>
      <strong>${esc(title)}</strong>
      <span class="plm-meta">${details.length ? '▾' : '✕'}</span>
    </div>
    ${
      details.length
        ? `<div class="plm-isl-detail">
            <ul>${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
            <div class="plm-isl-actions">
              ${actionTab ? `<button class="plm-btn sm acc" data-isl-go="${actionTab}">เปิดดูรายละเอียด</button>` : ''}
              <button class="plm-btn sm" data-isl-close>ปิด</button>
            </div>
          </div>`
        : ''
    }`;

  _islandEl.querySelector('.plm-isl-bar')?.addEventListener('click', () => {
    if (details.length) _islandEl.classList.toggle('open');
    else _islandEl.classList.remove('show');
  });
  _islandEl.querySelector('[data-isl-close]')?.addEventListener('click', () => {
    _islandEl.classList.remove('show', 'open');
  });
  _islandEl.querySelector('[data-isl-go]')?.addEventListener('click', (e) => {
    const t = e.currentTarget.getAttribute('data-isl-go');
    _islandEl.classList.remove('show', 'open');
    openSheet(t || 'cognition');
  });

  clearTimeout(_islandTimer);
  if (autoHideMs > 0) {
    _islandTimer = setTimeout(() => {
      if (!_islandEl.classList.contains('open')) {
        _islandEl.classList.remove('show');
      }
    }, autoHideMs);
  }
}

export function openModal({ title, bodyHTML, confirmLabel = 'ตกลง', hideCancel = false, onConfirm = null }) {
  if (!_rootEl) return;
  const wrap = _rootEl.querySelector('.plm-modal-wrap');
  if (!wrap) return;

  wrap.innerHTML = `
    <div class="plm-modal" role="dialog" aria-modal="true">
      <div class="plm-box-hd" style="margin-bottom:12px">
        <div class="plm-box-title">${esc(title)}</div>
        <button class="plm-ibtn" style="width:30px;height:30px" data-mclose>✕</button>
      </div>
      <div class="plm-modal-body">${bodyHTML}</div>
      <div class="plm-toolbar" style="justify-content:flex-end;margin-top:14px">
        ${hideCancel ? '' : `<button class="plm-btn" data-mclose>ยกเลิก</button>`}
        <button class="plm-btn acc" data-mok>${esc(confirmLabel)}</button>
      </div>
    </div>`;

  const close = () => wrap.classList.remove('show');
  wrap.querySelectorAll('[data-mclose]').forEach((b) => b.addEventListener('click', close));
  wrap.querySelector('[data-mok]')?.addEventListener('click', async () => {
    if (onConfirm) {
      const res = await onConfirm();
      if (res === false) return;
    }
    close();
  });
  wrap.classList.add('show');
}

/* ── Separated Update Log Modal (PRISMA OS vs PRISMA LUMINARY Preset) ── */
export function openUpdateLogModal(initialTab = 'os') {
  ensureSheetMounted();
  const scan = getLastScan();
  const pVer = detectPresetVersion(scan?.name || '');
  let cur = initialTab === 'preset' ? 'preset' : 'os';

  const renderLogList = (entries) =>
    entries
      .map(
        (rel) => `
      <div class="plm-log-entry">
        <div class="plm-log-entry-hd">
          <strong>${esc(rel.version)}</strong>
          ${rel.tag ? `<span class="plm-ver-tag">${esc(rel.tag)}</span>` : ''}
          <span class="plm-meta" style="margin-left:auto">${esc(rel.date)}</span>
        </div>
        <div class="plm-log-title">${esc(rel.title)}</div>
        <ul class="plm-log-items">
          ${rel.items
            .map(
              (it) => `<li><span class="plm-log-badge ${esc(it.kind)}">${it.kind === 'new' ? 'ใหม่' : it.kind === 'fix' ? 'แก้' : 'ปรับ'}</span><span>${esc(it.text)}</span></li>`
            )
            .join('')}
        </ul>
      </div>`
      )
      .join('');

  const buildBody = () => `
    <div style="display:flex;flex-direction:column;gap:10px">
      <div class="plm-kv-grid">
        <div class="plm-stat">
          <div class="plm-stat-k">PRISMA OS (Extension)</div>
          <div class="plm-stat-v acc">v${esc(VERSION)}</div>
          <div class="plm-meta" style="font-size:10.5px;margin-top:2px">อัปเดต ${esc(OS_RELEASE_DATE)}</div>
        </div>
        <div class="plm-stat">
          <div class="plm-stat-k">Preset ที่ใช้งานอยู่</div>
          <div class="plm-stat-v${pVer.isLatest ? ' acc' : ''}">${esc(pVer.ver)}</div>
          <div class="plm-meta" style="font-size:10.5px;margin-top:2px">แนะนำ ${esc(RECOMMENDED_PRESET_VERSION)}</div>
        </div>
      </div>

      <div class="plm-seg" style="display:grid;grid-template-columns:1fr 1fr;width:100%">
        <button type="button" class="${cur === 'os' ? 'on' : ''}" data-log-tab="os">อัปเดต PRISMA OS</button>
        <button type="button" class="${cur === 'preset' ? 'on' : ''}" data-log-tab="preset">อัปเดต Preset</button>
      </div>

      <div class="plm-log-scroll">
        ${cur === 'os' ? renderLogList(OS_CHANGELOG) : renderLogList(PRESET_CHANGELOG)}
      </div>
    </div>`;

  openModal({
    title: 'ประวัติอัปเดต (Update Log)',
    bodyHTML: buildBody(),
    confirmLabel: 'ปิด',
    hideCancel: true,
  });

  const wrap = _rootEl?.querySelector('.plm-modal-wrap');
  const bindTabs = () => {
    wrap?.querySelectorAll('[data-log-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cur = btn.getAttribute('data-log-tab') || 'os';
        const mb = wrap.querySelector('.plm-modal-body');
        if (mb) mb.innerHTML = buildBody();
        bindTabs();
      });
    });
  };
  bindTabs();
}

/* ── Lazy Mount Main Sheet as Native Top-Layer <dialog> (SillyCore Pattern) ── */
function ensureSheetMounted() {
  if (_rootEl && _rootEl.isConnected) return;
  const stale = document.getElementById('plm-root');
  if (stale) stale.remove();

  _rootEl = document.createElement('dialog');
  _rootEl.id = 'plm-root';
  _rootEl.className = 'plm-dialog';
  _rootEl.innerHTML = `
    <div class="plm-sheet" role="document" aria-label="PRISMA OS">
      <header class="plm-head">
        <div class="plm-brand-mark">${DOCK_ICONS.prism}</div>
        <div class="plm-head-tx">
          <div class="plm-head-title">PRISMA OS <button type="button" class="plm-ver-tag plm-ver-btn" data-act="changelog" title="ดูประวัติอัปเดต OS & Preset">v${esc(VERSION)}</button></div>
          <div class="plm-head-sub">พร้อมเชื่อมต่อพรีเซ็ต PRISMA LUMINARY</div>
        </div>
        <button type="button" class="plm-ibtn" data-act="close" title="ปิดหน้าต่าง">✕</button>
      </header>
      <nav class="plm-tabs" role="tablist">
        ${TABS.map(
          (t) => `<button type="button" class="plm-tab" role="tab" data-tab="${t.id}">${t.icon}<span>${esc(t.label)}</span></button>`
        ).join('')}
      </nav>
      <main class="plm-body"></main>
      <div class="plm-modal-wrap"></div>
      <div class="plm-snack" role="status"></div>
    </div>`;

  // Backdrop click on <dialog> closes cleanly (guarded against synthetic click immediately after dock tap!)
  _rootEl.addEventListener('click', (e) => {
    if (Date.now() - _openedAtTs < 420) return;
    if (e.target === _rootEl) closeSheet();
  });
  // Native ESC key / cancel event keeps _isOpen synced & frees RAM
  _rootEl.addEventListener('close', () => {
    _isOpen = false;
    _rootEl?.classList.remove('open');
    const b = _rootEl?.querySelector('.plm-body');
    if (b) b.innerHTML = '';
    scheduleDockTuck(2000);
  });
  _rootEl.querySelector('[data-act="changelog"]')?.addEventListener('click', () => openUpdateLogModal('os'));
  _rootEl.querySelector('[data-act="close"]')?.addEventListener('click', closeSheet);
  _rootEl.querySelectorAll('.plm-tab[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => selectTab(btn.getAttribute('data-tab')));
  });

  document.body.appendChild(_rootEl);
  applyTheme();
}

export function selectTab(tabId) {
  ensureSheetMounted();
  const tab = TABS.find((t) => t.id === tabId) || TABS[0];
  _activeTab = tab.id;

  _rootEl.querySelectorAll('.plm-tab').forEach((b) => {
    const isOn = b.getAttribute('data-tab') === _activeTab;
    b.classList.toggle('on', isOn);
    if (isOn && typeof b.scrollIntoView === 'function') {
      try {
        b.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
      } catch (_) {}
    }
  });

  const body = _rootEl.querySelector('.plm-body');
  if (body) {
    body.scrollTop = 0;
    try {
      // Lazy-hydrate heavy tabs on demand instead of slowing down SillyTavern boot!
      if (_activeTab === 'library' && getLibrarySnapshot().total === 0) {
        backfillLibrary();
      } else if (_activeTab === 'director') {
        analyzeStagnation();
      } else if (_activeTab === 'continuity') {
        const curSt = getContinuityState();
        const chatSig = `${window?.SillyTavern?.getContext?.()?.chat?.length ?? ''}:${curSt?.lastDeltaMid ?? -1}`;
        if (!curSt || chatSig !== _lastContinuityChatKey) {
          _lastContinuityChatKey = chatSig;
          rebuildContinuity()
            .then(() => {
              if (_isOpen && _activeTab === 'continuity') renderContinuityTab(body, uiApi);
            })
            .catch(() => {});
        }
      }
      tab.render(body, uiApi);
    } catch (err) {
      console.error(`[PRISMA OS] tab "${_activeTab}" render error:`, err);
      body.innerHTML = `<div class="plm-box"><div class="plm-box-title">ไม่สามารถแสดงแท็บนี้ได้ชั่วคราว</div><p class="plm-meta">${esc(err?.message || String(err))}</p></div>`;
    }
  }
}

export function openSheet(tabId = null) {
  try {
    ensureSheetMounted();
    _isOpen = true;
    _openedAtTs = Date.now();
    clearTimeout(_tuckTimer);
    _dockEl?.classList.remove('tucked');
    _rootEl.classList.add('open');

    // Open in browser native Top Layer via <dialog>.showModal() (above ALL SillyTavern layers!)
    if (typeof _rootEl.showModal === 'function') {
      if (!_rootEl.open) {
        try {
          _rootEl.showModal();
        } catch (_) {
          _rootEl.setAttribute('open', '');
        }
      }
    } else {
      _rootEl.setAttribute('open', '');
    }

    refreshHeader();
    selectTab(tabId || _activeTab);

    // Non-blocking background preset scan if not scanned yet
    if (!getLastScan()?.ok) {
      Promise.resolve()
        .then(() => scanPreset())
        .then(() => {
          if (!_rootEl) return;
          refreshHeader();
          if (_isOpen && _activeTab === 'hub') selectTab('hub');
        })
        .catch((err) => console.warn('[PRISMA OS] background scan warning:', err));
    }
  } catch (err) {
    console.error('[PRISMA OS] openSheet error:', err);
  }
}

export function closeSheet() {
  if (!_rootEl) return;
  _isOpen = false;
  _rootEl.classList.remove('open');
  if (typeof _rootEl.close === 'function' && _rootEl.open) {
    try {
      _rootEl.close();
    } catch (_) {
      _rootEl.removeAttribute('open');
    }
  } else {
    _rootEl.removeAttribute('open');
  }
  // Free DOM nodes immediately on close so Termux/Android Chrome reclaims RAM!
  const b = _rootEl.querySelector('.plm-body');
  if (b) b.innerHTML = '';
  const mw = _rootEl.querySelector('.plm-modal-wrap');
  if (mw) {
    mw.classList.remove('show');
    mw.innerHTML = '';
  }
  scheduleDockTuck(2000);
}

/* ── Magnetic Free-Drag + Edge-Snap + Auto-Tuck Floating Dock ── */
function mountDock() {
  if (_dockEl && _dockEl.isConnected) return;
  // Deduplicate any stale/legacy #plm-dock nodes (e.g. old Tavern Helper remnant)
  document.querySelectorAll('#plm-dock').forEach((el) => el.remove());

  _dockEl = document.createElement('button');
  _dockEl.id = 'plm-dock';
  _dockEl.type = 'button';
  _dockEl.setAttribute('aria-label', 'เปิด PRISMA OS');
  _dockEl.title = 'เปิด PRISMA OS (ลากเพื่อย้ายขอบจอ)';
  _dockEl.innerHTML = `<span class="plm-dock-ico" style="display:flex;align-items:center;justify-content:center;pointer-events:none">${DOCK_ICONS.prism}</span><span class="plm-dock-badge" style="pointer-events:none"></span>`;

  let startX = 0, startY = 0, grabOffX = 0, grabOffY = 0;
  let lastDragX = 0, lastDragY = 0;
  let moved = false, pressing = false, activePointerId = null;
  let lastDragEndTs = 0;
  let lastTapOpenTs = 0;

  const isSheetActuallyOpen = () =>
    Boolean(_rootEl && _rootEl.isConnected && (_rootEl.open || _rootEl.hasAttribute('open')));

  const triggerOpen = () => {
    const now = Date.now();
    if (now - lastTapOpenTs < 350) return;
    lastTapOpenTs = now;
    // Defer to next frame so synthetic click from pointerup NEVER hits the newly mounted <dialog> backdrop!
    requestAnimationFrame(() => {
      if (isSheetActuallyOpen()) closeSheet();
      else openSheet();
    });
  };

  const commitDraggedPosition = () => {
    const rect = _dockEl.getBoundingClientRect();
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const cx = lastDragX > 0 ? lastDragX : rect.left + rect.width / 2;
    const cy = lastDragY > 0 ? lastDragY : rect.top + rect.height / 2;

    const side = cx < vw / 2 ? 'left' : 'right';
    const yPct = Math.round(Math.min(88, Math.max(8, (cy / vh) * 100)));

    const cfg = getConfig();
    cfg.dock.side = side;
    cfg.dock.yPct = yPct;
    writeSavedDockPos(side, yPct);
    saveConfig();
    applyDockStyle();
  };

  _dockEl.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    clearTimeout(_tuckTimer);
    pressing = true;
    moved = false;
    activePointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastDragX = 0;
    lastDragY = 0;

    const rect = _dockEl.getBoundingClientRect();
    grabOffX = e.clientX - rect.left;
    grabOffY = e.clientY - rect.top;
  });

  _dockEl.addEventListener('pointermove', (e) => {
    if (!pressing || e.pointerId !== activePointerId) return;
    if (getConfig().dock.locked) return;

    const threshold = e.pointerType === 'touch' ? 14 : 7;
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > threshold) {
      moved = true;
      _dockEl.classList.remove('tucked');
      _dockEl.classList.add('dragging');
      try { _dockEl.setPointerCapture?.(e.pointerId); } catch (_) {}
    }
    if (!moved) return;

    const w = _dockEl.offsetWidth || 42;
    const h = _dockEl.offsetHeight || 42;
    const nx = Math.max(4, Math.min(window.innerWidth - w - 4, e.clientX - grabOffX));
    const ny = Math.max(44, Math.min(window.innerHeight - h - 12, e.clientY - grabOffY));

    lastDragX = nx + w / 2;
    lastDragY = ny + h / 2;

    _dockEl.style.left = `${nx}px`;
    _dockEl.style.right = 'auto';
    _dockEl.style.top = `${ny}px`;
  });

  _dockEl.addEventListener('pointerup', (e) => {
    if (!pressing) return;
    pressing = false;
    activePointerId = null;
    _dockEl.classList.remove('dragging');
    try { _dockEl.releasePointerCapture?.(e.pointerId); } catch (_) {}

    if (moved) {
      lastDragEndTs = Date.now();
      commitDraggedPosition();
    } else {
      triggerOpen();
    }
  });

  _dockEl.addEventListener('pointercancel', () => {
    const wasMoved = moved;
    pressing = false;
    moved = false;
    activePointerId = null;
    _dockEl.classList.remove('dragging');
    if (wasMoved) {
      // Android Chrome fires pointercancel on edge drags — KEEP the dragged coordinates instead of snapping back!
      lastDragEndTs = Date.now();
      commitDraggedPosition();
    }
  });

  // Reliable native click fallback (covers keyboard / accessibility / browsers where pointerup wasn't paired)
  _dockEl.addEventListener('click', (e) => {
    if (Date.now() - lastDragEndTs < 420) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    triggerOpen();
  });

  document.body.appendChild(_dockEl);
  applyDockStyle();
}

function mountIsland() {
  if (_islandEl) return;
  _islandEl = document.createElement('div');
  _islandEl.id = 'plm-island';
  document.body.appendChild(_islandEl);
}

export function initShell(options = {}) {
  _initOpts = options || {};
  applyTheme();
  mountDock();
  mountIsland();
  refreshDockBadge();

  // 1-shot safety retry if SillyTavern mounts #extensionsMenu slightly after jQuery ready
  clearTimeout(_menuRetryTimer);
  _menuRetryTimer = setTimeout(() => {
    const mode = getConfig().dock?.mode || 'both';
    syncToolbarShortcut(mode === 'toolbar' || mode === 'both');
  }, 900);

  _unsubs.push(
    bus.on('snack', ({ msg, kind }) => snack(msg, kind)),
    bus.on('library-updated', () => refreshDockBadge()),
    bus.on('cognition-audit', (audit) => {
      if (!audit) return;
      const toastMode = getConfig().cognition?.islandToast || 'all';
      const turnLabel = audit.mid >= 0 ? `#${audit.mid}` : 'ล่าสุด';
      const isIssue = audit.status === 'warn' || audit.status === 'partial';

      refreshDockBadge(isIssue);

      if (toastMode === 'off' || toastMode === 'dock_only') return;
      if (toastMode === 'warn_only' && !isIssue && audit.status !== 'healed') return;

      const checkDetails = (audit.checks || []).map(
        (ch) => `${ch.ok ? '✓' : '✕'} ${ch.label}: ${ch.detail}`
      );
      const extraNotes = [...(audit.issues || []), ...(audit.lint || [])];
      const details = [...checkDetails, ...extraNotes.filter((n) => !checkDetails.some((c) => c.includes(n)))];

      if (audit.status === 'warn') {
        showIsland({
          title: `เทิร์น ${turnLabel} พบปัญหา · ${audit.summary || `${audit.issues.length} จุด`}`,
          details,
          kind: 'warn',
          autoHideMs: 6500,
          actionTab: 'cognition',
        });
      } else if (audit.status === 'partial') {
        showIsland({
          title: `เทิร์น ${turnLabel} ขาดบางส่วน · ${audit.summary || 'แตะดูรายการที่ขาด'}`,
          details,
          kind: 'warn',
          autoHideMs: 6000,
          actionTab: 'cognition',
        });
      } else if (audit.status === 'healed') {
        showIsland({
          title: `เทิร์น ${turnLabel} ซ่อมแท็กแล้วครบ · ${audit.summary || audit.thinker}`,
          details,
          kind: 'ok',
          autoHideMs: 4200,
          actionTab: 'cognition',
        });
      } else {
        // 'pass' / 'ok' / 'native' — show calm completion confirmation on every turn!
        showIsland({
          title: `✓ เทิร์น ${turnLabel} ครบถ้วน · ${audit.summary || audit.thinker}`,
          details,
          kind: 'ok',
          autoHideMs: 3800,
          actionTab: 'cognition',
        });
      }

      if (_isOpen && _activeTab === 'cognition') {
        selectTab('cognition');
      }
    }),
    bus.on('continuity-updated', () => {
      if (_isOpen && _activeTab === 'continuity') selectTab('continuity');
    })
  );

  return uiApi;
}

export function destroyShell() {
  clearTimeout(_islandTimer);
  clearTimeout(_snackTimer);
  clearTimeout(_tuckTimer);
  clearTimeout(_menuRetryTimer);
  _unsubs.forEach((fn) => fn());
  _unsubs = [];
  _dockEl?.remove();
  _toolbarBtnEl?.remove();
  _islandEl?.remove();
  _rootEl?.remove();
  _dockEl = _toolbarBtnEl = _islandEl = _rootEl = null;
  _isOpen = false;
}
