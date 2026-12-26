/**
 * PRISMA OS v3.0 — Bespoke Native Card Renderer & Prisma Mind CoT Drawer
 *
 * Replaces 30+ heavy regex <style> duplications & <iframe> cards with ONE shared
 * stylesheet while preserving each card's unmistakable, rich visual personality!
 * Interactive widgets (BAG_UI click-to-insert, LIVE interactive polls, collapsible
 * Prisma Mind drawer) run via lightweight event delegation.
 */

import { TAG_META } from '../core/constants.js';
import { getChat, getConfig, insertToChatInput } from '../core/st-bridge.js';
import { bus, esc, hashStr } from '../core/utils.js';
import { getTagRoute } from '../engines/dual-engine.js';
import { parseFeedRows, parseMessageTokens, splitPipes } from './parser.js';

const _pollVotes = new Map();
let _delegated = false;

export function ensureCardDelegation() {
  if (_delegated || typeof document === 'undefined') return;
  _delegated = true;

  document.addEventListener('click', (e) => {
    // 1) Interactive BAG_UI item click -> insert action into ST chat input
    const bagBtn = e.target.closest?.('.plm-bag-item[data-action]');
    if (bagBtn) {
      e.preventDefault();
      const act = bagBtn.getAttribute('data-action');
      if (act) {
        insertToChatInput(act, false);
        bus.emit('snack', { msg: `วางคำสั่งใช้ "${bagBtn.getAttribute('data-item') || 'ไอเทม'}" ลงช่องแชทแล้ว`, kind: 'ok' });
      }
      return;
    }

    // 2) Interactive LIVE Poll option voting
    const optBtn = e.target.closest?.('.plm-poll-opt[data-poll]');
    if (optBtn) {
      e.preventDefault();
      const pollId = optBtn.getAttribute('data-poll');
      const optIdx = parseInt(optBtn.getAttribute('data-opt') || '0', 10);
      _pollVotes.set(pollId, optIdx);
      const wrap = optBtn.closest('.plm-poll');
      if (wrap) {
        const opts = [...wrap.querySelectorAll('.plm-poll-opt')];
        opts.forEach((b, i) => {
          b.classList.toggle('voted', i === optIdx);
          const bar = b.querySelector('.plm-poll-bar');
          const pctEl = b.querySelector('.plm-poll-pct');
          const base = parseInt(b.getAttribute('data-base') || '25', 10);
          const nextPct = i === optIdx ? Math.min(96, base + 14) : Math.max(4, base - 5);
          if (bar) bar.style.width = `${nextPct}%`;
          if (pctEl) pctEl.textContent = `${nextPct}%`;
        });
      }
    }
  });
}

/* ── 1. Prisma Mind (Collapsible CoT Drawer) ── */
export function renderCotDrawerHTML(cotText, tag = 'prisma_cot') {
  const cfg = getConfig();
  if (!cfg.cognition.drawer?.enabled) return '';

  const label = cfg.cognition.drawer.label || 'Prisma Mind';
  const maxh = Number(cfg.cognition.drawer.maxh || 52);
  const openAttr = cfg.cognition.drawer.defaultOpen ? ' open' : '';
  const tagNote = tag === 'prisma_plan' ? 'ALIAS' : tag === 'think' ? 'NATIVE' : 'CoT';

  const formatted = esc(cotText).replace(
    /^(\s*(?:PHASE\s*\d+[^\n]*|STAGE\s*\d+[^\n]*|FINAL\s*GUARDRAILS[^\n]*))/gim,
    '<span class="plm-mind-phase">$1</span>'
  );

  return `
    <details class="plm-mind"${openAttr} style="--plm-cot-maxh:${maxh}vh">
      <summary>
        <span class="plm-mind-ico">◈</span>
        <span>${esc(label)}</span>
        <span class="plm-mind-meta">${tagNote} · ${cotText.length.toLocaleString()} chars</span>
      </summary>
      <div class="plm-mind-body">${formatted}</div>
    </details>
  `;
}

/* ── 2. Bespoke Card Builders for All 23 Prisma Luminary Tags ── */
export function renderTagCardHTML(tag, body) {
  const f = splitPipes(body);
  const meta = TAG_META[tag] || { name: tag, cat: 'UI' };

  switch (tag) {
    case 'LOC':
    case 'LOCS': {
      const place = f[0] || 'ไม่ระบุสถานที่';
      const sub = f[1] || '';
      const time = f[2] || '';
      const weather = f[3] || '';
      const cast = f[4] || '';
      const castItems = cast ? cast.split(/[,、]/).map((s) => s.trim()).filter(Boolean) : [];
      return `
        <div class="plm-card-wrap">
          <div class="plm-loc-card">
            <div class="plm-loc-top">
              <div>
                <div class="plm-loc-pin">◈ LOCATION</div>
                <div class="plm-loc-place">${esc(place)}</div>
                ${sub ? `<div class="plm-loc-sub">${esc(sub)}</div>` : ''}
              </div>
              ${time ? `<div class="plm-loc-time">${esc(time)}</div>` : ''}
            </div>
            ${
              weather || f[5]
                ? `<div class="plm-loc-grid">
                    ${weather ? `<div class="plm-loc-cell"><small>บรรยากาศ / สภาพอากาศ</small><span>${esc(weather)}</span></div>` : ''}
                    ${f[5] ? `<div class="plm-loc-cell"><small>หมายเหตุฉาก</small><span>${esc(f[5])}</span></div>` : ''}
                  </div>`
                : ''
            }
            ${
              castItems.length
                ? `<div class="plm-loc-cast"><span>ในฉาก:</span>${castItems.map((n) => `<span class="plm-cast-tag">${esc(n)}</span>`).join('')}</div>`
                : ''
            }
          </div>
        </div>`;
    }

    case 'MOVE': {
      const from = f[0] || '';
      const to = f[1] || f[0] || '';
      const time = f[2] || '';
      return `
        <div class="plm-card-wrap">
          <div class="plm-move-strip">
            <span>${from && f[1] ? `${esc(from)} ──▸ ` : '▸ '}<strong>${esc(to)}</strong></span>
            ${time ? `<span class="plm-loc-time">${esc(time)}</span>` : ''}
          </div>
        </div>`;
    }

    case 'MIND_W': {
      const who = f[0] || 'ความคิดในใจ';
      const thought = f.slice(1).join(' | ') || body;
      return `
        <div class="plm-card-wrap">
          <div class="plm-thought-card">
            <div class="plm-thought-hd">
              <span class="plm-thought-who">✦ ${esc(who)}</span>
              <span class="plm-thought-pill">กระซิบในใจ</span>
            </div>
            <div class="plm-thought-body plm-whisper-quote">“${esc(thought)}”</div>
          </div>
        </div>`;
    }

    case 'MIND_M': {
      const who = f[0] || 'หน้ากากหลุด';
      const surface = f[1] || 'สิ่งที่แสดงออก';
      const truth = f.slice(2).join(' | ') || 'สิ่งที่คิดจริง';
      return `
        <div class="plm-card-wrap">
          <div class="plm-thought-card">
            <div class="plm-thought-hd">
              <span class="plm-thought-who">◈ ${esc(who)}</span>
              <span class="plm-thought-pill">หน้ากาก vs ความจริง</span>
            </div>
            <div class="plm-mask-grid">
              <div class="plm-mask-col"><small>ท่าทีภายนอก</small>${esc(surface)}</div>
              <div class="plm-mask-col truth"><small>✦ ความคิดแท้จริง</small>${esc(truth)}</div>
            </div>
          </div>
        </div>`;
    }

    case 'MIND_F': {
      const who = f[0] || 'โยงเหตุผล';
      const steps = f.slice(1).filter(Boolean);
      return `
        <div class="plm-card-wrap">
          <div class="plm-thought-card">
            <div class="plm-thought-hd">
              <span class="plm-thought-who">◈ ${esc(who)}</span>
              <span class="plm-thought-pill">โยงเหตุผล</span>
            </div>
            ${steps.map((s, i) => `<div class="plm-voice-row"><b>STEP ${i + 1}</b>${esc(s)}</div>`).join('')}
          </div>
        </div>`;
    }

    case 'MIND_C': {
      const who = f[0] || 'คณะกรรมการในใจ';
      const voices = f.slice(1).filter(Boolean);
      return `
        <div class="plm-card-wrap">
          <div class="plm-thought-card">
            <div class="plm-thought-hd">
              <span class="plm-thought-who">◈ ${esc(who)}</span>
              <span class="plm-thought-pill">คณะกรรมการในใจ</span>
            </div>
            ${voices
              .map((v) => {
                const idx = v.indexOf(':');
                const role = idx > 0 ? v.slice(0, idx).trim() : 'เสียงในใจ';
                const line = idx > 0 ? v.slice(idx + 1).trim() : v;
                return `<div class="plm-voice-row"><b>${esc(role)}</b>${esc(line)}</div>`;
              })
              .join('')}
          </div>
        </div>`;
    }

    case 'MIND_T': {
      const who = f[0] || 'พิมพ์แล้วลบ';
      const deleted = f[1] || '';
      const sent = f[2] || '';
      return `
        <div class="plm-card-wrap">
          <div class="plm-thought-card">
            <div class="plm-thought-hd">
              <span class="plm-thought-who">✎ ${esc(who)}</span>
              <span class="plm-thought-pill">พิมพ์แล้วลบ</span>
            </div>
            <div class="plm-draft-box">
              ${deleted ? `<div class="plm-draft-del">${esc(deleted)}</div>` : ''}
              ${sent ? `<div class="plm-draft-sent">${esc(sent)}</div>` : ''}
            </div>
          </div>
        </div>`;
    }

    case 'NEWS': {
      const outlet = f[0] || 'ข่าวโลก';
      const dateLine = f.length > 2 ? f[1] : '';
      const rest = f.length > 2 ? f.slice(2).join('\n') : (f[1] || body);
      const lines = rest.split('\n').filter(Boolean);
      const headline = lines[0] || outlet;
      const story = lines.slice(1).join('<br>');
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card plm-news-card">
            <div class="plm-media-hd">
              <span style="display:inline-flex;align-items:center;gap:8px"><span class="plm-news-badge">NEWS</span><span>${esc(outlet)}</span></span>
              ${dateLine ? `<span class="plm-meta">${esc(dateLine)}</span>` : ''}
            </div>
            <div class="plm-media-body">
              <div class="plm-news-hl">${esc(headline)}</div>
              ${story ? `<div>${esc(lines.slice(1).join('\n')).replace(/\n/g, '<br>')}</div>` : ''}
            </div>
          </div>
        </div>`;
    }

    case 'BANK': {
      const bank = f[0] || 'สลิปโอนเงิน';
      const amount = f[1] || '0.00 บาท';
      const from = f[2] || '';
      const to = f[3] || '';
      const note = f[4] || '';
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card plm-bank-card">
            <div class="plm-media-hd">
              <span style="display:inline-flex;align-items:center;gap:8px"><span class="plm-bank-check">✓</span><span>${esc(bank)}</span></span>
              <span class="plm-meta">ทำรายการสำเร็จ</span>
            </div>
            <div class="plm-media-body">
              <div class="plm-meta">จำนวนเงินที่โอน</div>
              <div class="plm-bank-amt">${esc(amount)}</div>
              <hr class="plm-bank-sep" />
              ${from ? `<div style="margin-bottom:4px"><span class="plm-meta">จากบัญชี:</span> <b>${esc(from)}</b></div>` : ''}
              ${to ? `<div><span class="plm-meta">ไปยังบัญชี:</span> <b>${esc(to)}</b></div>` : ''}
            </div>
            ${note ? `<div class="plm-media-foot"><span>บันทึกช่วยจำ: ${esc(note)}</span><span>e-Slip Verified</span></div>` : ''}
          </div>
        </div>`;
    }

    case 'SOCIAL': {
      const author = f[0] || 'ผู้ใช้';
      const handle = f.length > 2 ? f[1] : '@prisma';
      const post = f.length > 2 ? f.slice(2).join('\n') : (f[1] || body);
      const initial = (author.trim()[0] || 'P').toUpperCase();
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card">
            <div class="plm-social-hd">
              <span class="plm-ava">${esc(initial)}</span>
              <div style="min-width:0;flex:1">
                <div style="font-size:13px;font-weight:700">${esc(author)}</div>
                <div class="plm-meta" style="font-size:11px">${esc(handle)}</div>
              </div>
              <span class="plm-meta">SOCIAL</span>
            </div>
            <div class="plm-media-body">${esc(post).replace(/\n/g, '<br>')}</div>
            <div class="plm-media-foot">
              <div class="plm-social-stats"><span>♥ ถูกใจ</span><span>↻ แชร์ต่อ</span><span>💬 ตอบกลับ</span></div>
            </div>
          </div>
        </div>`;
    }

    case 'EDIT':
    case 'CUT': {
      const title = f[0] || (tag === 'CUT' ? 'CUTAWAY SCENE' : 'DIRECTOR CUT');
      const content = f.slice(1).join('\n') || body;
      return `
        <div class="plm-card-wrap">
          <div class="plm-film-card">
            <div class="plm-film-bar">
              <span>${tag === 'CUT' ? 'CUTAWAY' : 'FILM EDIT'} · ${esc(title)}</span>
            </div>
            <div class="plm-media-body">${esc(content).replace(/\n/g, '<br>')}</div>
          </div>
        </div>`;
    }

    case 'BAG_UI': {
      const owner = f[0] || 'กระเป๋าไอเทม';
      const items = f.slice(1).filter(Boolean);
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card">
            <div class="plm-media-hd"><span>🎒 กระเป๋า · ${esc(owner)}</span><span class="plm-meta">แตะไอเทมเพื่อหยิบใช้</span></div>
            <div class="plm-media-body">
              <div class="plm-bag-grid">
                ${items
                  .map((it) => {
                    const [name, desc] = it.split(':').map((s) => s.trim());
                    const action = `*หยิบ "${name}" ออกมาใช้งาน*`;
                    return `<button type="button" class="plm-bag-item" data-item="${esc(name)}" data-action="${esc(action)}">
                      <b>${esc(name)}</b>
                      ${desc ? `<span>${esc(desc)}</span>` : ''}
                      <em>แตะเพื่อใส่ช่องแชท →</em>
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>`;
    }

    case 'LIVE':
    case 'GC':
    case 'WP':
    case 'PT': {
      const title = f[0] || meta.name;
      const sub = f.length > 2 ? f[1] : '';
      const feedRaw = f.length > 2 ? f.slice(2).join('\n') : (f[1] || '');
      const { rows, poll } = parseFeedRows(feedRaw);
      const pollId = `poll-${hashStr(title + feedRaw)}`;
      const voted = _pollVotes.get(pollId);

      const cardCls = tag === 'PT' ? ' plm-pt-card' : tag === 'WP' ? ' plm-wp-card' : '';
      const headLeft =
        tag === 'LIVE'
          ? `<span style="display:inline-flex;align-items:center;gap:8px"><span class="plm-live-badge">● LIVE</span><span>${esc(title)}</span></span>`
          : tag === 'PT'
          ? `<span>💬 กระทู้ Pantip · ${esc(title)}</span>`
          : tag === 'WP'
          ? `<span>📖 Wattpad · ${esc(title)}</span>`
          : `<span>💬 แชทกลุ่ม · ${esc(title)}</span>`;

      const pollHTML = poll
        ? `<div class="plm-poll">
            ${poll.question ? `<div class="plm-poll-q">โพลสด: ${esc(poll.question)}</div>` : ''}
            ${poll.options
              .map((opt, idx) => {
                const basePct = opt.pct ?? Math.round(100 / Math.max(1, poll.options.length));
                const isV = voted === idx;
                const shownPct = voted == null ? basePct : isV ? Math.min(96, basePct + 14) : Math.max(4, basePct - 5);
                return `<button type="button" class="plm-poll-opt${isV ? ' voted' : ''}" data-poll="${pollId}" data-opt="${idx}" data-base="${basePct}">
                  <div class="plm-poll-bar" style="width:${shownPct}%"></div>
                  <span>${esc(opt.label)}</span>
                  <span class="plm-poll-pct">${shownPct}%</span>
                </button>`;
              })
              .join('')}
          </div>`
        : '';

      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card${cardCls}">
            <div class="plm-media-hd">${headLeft}<span class="plm-meta">${esc(sub || meta.name)}</span></div>
            <div class="plm-media-body">
              <div class="plm-feed-list">
                ${rows
                  .map(
                    (r, i) => `<div class="plm-feed-msg${r.type === 'superchat' ? ' superchat' : r.type === 'deleted' ? ' deleted' : ''}">
                      ${tag === 'PT' ? `<div class="plm-meta" style="font-size:10.5px;margin-bottom:2px">ความคิดเห็นที่ ${i + 1}</div>` : ''}
                      ${r.author ? `<b>${esc(r.author)}</b>` : ''}${esc(r.text)}
                    </div>`
                  )
                  .join('')}
              </div>
              ${pollHTML}
            </div>
          </div>
        </div>`;
    }

    case 'REL_WEB':
    case 'REL_CARD': {
      const title = f[0] || meta.name;
      const entries = f.slice(1).filter(Boolean);
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card">
            <div class="plm-media-hd"><span>♡ ${esc(title)}</span><span class="plm-meta">${esc(meta.name)}</span></div>
            <div class="plm-media-body">
              ${entries
                .map((ent) => {
                  const pctM = /(\d{1,3})%/.exec(ent);
                  const pct = pctM ? Math.min(100, parseInt(pctM[1], 10)) : 65;
                  const clean = ent.replace(/\s*\(?\d{1,3}%\)?/, '').trim();
                  const [label, status] = clean.split(':').map((s) => s.trim());
                  return `<div class="plm-rel-row">
                    <div class="plm-rel-top"><span>${esc(label)}</span><span class="plm-meta">${esc(status || `${pct}%`)}</span></div>
                    <div class="plm-rel-bar"><div class="plm-rel-fill" style="width:${pct}%"></div></div>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        </div>`;
    }

    case 'WEAR': {
      const who = f[0] || 'ตัวละคร';
      const details = f.slice(1).filter(Boolean);
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card">
            <div class="plm-media-hd"><span>✦ LOOKBOOK · ${esc(who)}</span><span class="plm-meta">เครื่องแต่งกาย</span></div>
            <div class="plm-media-body">
              ${details.map((d) => `<div class="plm-voice-row">${esc(d)}</div>`).join('')}
            </div>
          </div>
        </div>`;
    }

    default: {
      // REV, RECAP
      const head = f[0] || meta.name;
      const sub = f.length > 2 ? f[1] : '';
      const content = f.length > 2 ? f.slice(2).join('\n') : (f[1] || body);
      return `
        <div class="plm-card-wrap">
          <div class="plm-media-card">
            <div class="plm-media-hd"><span>${tag === 'REV' ? '★ ' : '◈ '}${esc(head)}</span><span class="plm-meta">${esc(meta.name)}</span></div>
            <div class="plm-media-body">${esc(content).replace(/\n/g, '<br>')}</div>
            ${sub ? `<div class="plm-media-foot"><span>${esc(sub)}</span></div>` : ''}
          </div>
        </div>`;
    }
  }
}

/**
 * Render an entire message string (prose + Prisma Mind CoT drawer + routed Native Cards)
 * cleanly to HTML for sandbox or native ST DOM hydration.
 */
export function renderFullMessageHTML(rawText) {
  const cfg = getConfig();
  const parsed = parseMessageTokens(rawText);
  const chunks = [];

  for (const seg of parsed.segments) {
    if (seg.type === 'cot') {
      chunks.push(renderCotDrawerHTML(seg.content, seg.tag));
    } else if (seg.type === 'tag') {
      const route = getTagRoute(seg.tag);
      if (route === 'os') continue;
      if (cfg.routing.nativeRenderer) {
        chunks.push(renderTagCardHTML(seg.tag, seg.body));
      } else {
        chunks.push(`<p>${esc(seg.raw)}</p>`);
      }
    } else {
      const paragraphs = seg.text
        .trim()
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
        .join('');
      chunks.push(paragraphs);
    }
  }

  return chunks.join('\n');
}

/**
 * Hydrate an existing SillyTavern message DOM element (`.mes[mesid="..."] .mes_text`).
 * When nativeRenderer is OFF (Legacy Regex mode), leaves SillyTavern's own Regex HTML untouched!
 * Uses a fast substring pre-check + signature cache so unchanged messages cost ~0ms.
 */
export function hydrateMessageElement(mesEl, mid) {
  const cfg = getConfig();
  // In Legacy Regex Mode, do NOT overwrite SillyTavern's Regex-rendered DOM!
  if (!cfg.routing.nativeRenderer) return false;

  const chat = getChat();
  const msg = chat[mid];
  if (!msg || msg.is_system || !msg.mes) return false;

  const raw = String(msg.mes);
  // Ultra-fast skip for pure prose messages containing no Prisma tags or CoT blocks
  if (!raw.includes('[') && !raw.includes('<prisma_') && !raw.includes('<think')) return false;

  const textEl = mesEl.querySelector?.('.mes_text') || mesEl;
  if (!textEl) return false;

  const sig = `${raw.length}:${raw.slice(0, 64)}:${raw.slice(-64)}`;
  if (textEl.dataset.prismaSig === sig && textEl.dataset.prismaHydrated === '1') return false;

  const parsed = parseMessageTokens(raw);
  if (!parsed.cotBlocks.length && !parsed.tags.length) {
    textEl.dataset.prismaSig = sig;
    return false;
  }

  ensureCardDelegation();
  textEl.innerHTML = renderFullMessageHTML(raw);
  textEl.dataset.prismaHydrated = '1';
  textEl.dataset.prismaSig = sig;
  return true;
}

let _hydrateRafId = 0;

export function hydrateVisibleChat() {
  if (typeof document === 'undefined') return;
  const cfg = getConfig();
  if (!cfg.routing.nativeRenderer) return;

  if (_hydrateRafId) {
    cancelAnimationFrame(_hydrateRafId);
    _hydrateRafId = 0;
  }

  const nodes = Array.from(document.querySelectorAll('#chat .mes[mesid]'));
  if (!nodes.length) return;

  // Hydrate newest messages first in small non-blocking chunks (6 per frame) so ST never freezes!
  nodes.reverse();
  let cursor = 0;
  const CHUNK = 6;

  const pump = () => {
    const end = Math.min(cursor + CHUNK, nodes.length);
    for (; cursor < end; cursor++) {
      const node = nodes[cursor];
      if (!node.isConnected) continue;
      const mid = parseInt(node.getAttribute('mesid') || '-1', 10);
      if (mid >= 0) hydrateMessageElement(node, mid);
    }
    if (cursor < nodes.length) {
      _hydrateRafId = requestAnimationFrame(pump);
    } else {
      _hydrateRafId = 0;
    }
  };

  pump();
}
