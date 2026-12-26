/**
 * PRISMA OS v3.0 — Official SillyTavern Zero-Build Pure ES Modules Extension Entry Point
 *
 * Loaded directly by SillyTavern via manifest.json ("js": "index.js", "css": "style.css").
 * Also exports bootPrismaOS() / teardownPrismaOS() for interactive sandbox testing.
 */

import { VERSION } from './modules/core/constants.js';
import { getChat, getSTEvents, isSandbox, loadConfig } from './modules/core/st-bridge.js';
import { debounce } from './modules/core/utils.js';
import { handlePromptReady, processReceivedMessage } from './modules/engines/cognition.js';
import { rebuildContinuity } from './modules/engines/continuity.js';
import { analyzeStagnation, onDirectorMessageReceived } from './modules/engines/director.js';
import { backfillLibrary, onTurnReceivedForEngine, slimOutgoingPrompt } from './modules/engines/dual-engine.js';
import { scanPreset } from './modules/engines/preset-hub.js';
import { ensureCardDelegation, hydrateMessageElement, hydrateVisibleChat } from './modules/renderers/native-renderer.js';
import { destroyShell, initShell } from './modules/ui/shell.js';

let _booted = false;
let _ui = null;
let _eventBindings = [];

function bindSTEvent(eventSource, eventName, handler) {
  if (!eventSource || !eventName || typeof eventSource.on !== 'function') return;
  eventSource.on(eventName, handler);
  _eventBindings.push({ eventSource, eventName, handler });
}

export async function bootPrismaOS(options = {}) {
  if (_booted) return _ui;
  _booted = true;

  loadConfig();
  ensureCardDelegation();
  _ui = initShell(options);

  const { eventSource, eventTypes } = getSTEvents();

  // 1) Outgoing LLM Payload Hook: Depth Prompt Slimmer + Proxy-Safe Depth-0 Seal + <fresh_turn>
  const onPrompt = (eventData) => {
    try {
      slimOutgoingPrompt(eventData);
      handlePromptReady(eventData);
    } catch (e) {
      console.error('[PRISMA OS] prompt hook error:', e);
    }
  };

  // 2) Incoming AI Message Hook: Smart Tag Recovery v2 -> Cognition Audit -> Library -> Continuity -> Director
  const onMessageReceived = async (mid) => {
    try {
      const idx = typeof mid === 'number' ? mid : Math.max(0, getChat().length - 1);
      await processReceivedMessage(idx);
      onTurnReceivedForEngine(idx);
      await rebuildContinuity();
      onDirectorMessageReceived();

      // Re-hydrate message DOM in ST if present
      const el = document.querySelector(`#chat .mes[mesid="${idx}"]`);
      if (el) hydrateMessageElement(el, idx);
    } catch (e) {
      console.error('[PRISMA OS] message_received error:', e);
    }
  };

  // 3) Re-hydrate card DOM on render / swipe / edit (RAF-batched so bulk chat load never freezes ST!)
  const _pendingRenderMids = new Set();
  let _renderFlushRaf = 0;
  const onMessageRendered = (mid) => {
    if (typeof mid !== 'number') return;
    _pendingRenderMids.add(mid);
    if (!_renderFlushRaf) {
      _renderFlushRaf = requestAnimationFrame(() => {
        _renderFlushRaf = 0;
        const batch = [..._pendingRenderMids];
        _pendingRenderMids.clear();
        for (const id of batch) {
          const el = document.querySelector(`#chat .mes[mesid="${id}"]`);
          if (el) hydrateMessageElement(el, id);
        }
      });
    }
  };

  const debouncedRebuild = debounce(async () => {
    await rebuildContinuity();
    analyzeStagnation();
  }, 280);

  const onChatChanged = debounce(async () => {
    await scanPreset();
    backfillLibrary();
    await rebuildContinuity();
    analyzeStagnation();
    hydrateVisibleChat();
    _ui?.refreshHeader();
    _ui?.refreshDockBadge();
    _ui?.refreshSteerBar(options.steerMount || null);
  }, 260);

  const onPresetChanged = debounce(async () => {
    await scanPreset();
    _ui?.refreshHeader();
  }, 240);

  if (eventSource && eventTypes) {
    bindSTEvent(eventSource, eventTypes.CHAT_COMPLETION_PROMPT_READY || 'chat_completion_prompt_ready', onPrompt);
    bindSTEvent(eventSource, eventTypes.MESSAGE_RECEIVED || 'message_received', onMessageReceived);
    bindSTEvent(eventSource, eventTypes.CHARACTER_MESSAGE_RENDERED || 'character_message_rendered', onMessageRendered);
    bindSTEvent(eventSource, eventTypes.MESSAGE_SWIPED || 'message_swiped', (mid) => {
      onMessageRendered(mid);
      debouncedRebuild();
    });
    bindSTEvent(eventSource, eventTypes.MESSAGE_EDITED || 'message_edited', (mid) => {
      onMessageRendered(mid);
      debouncedRebuild();
    });
    bindSTEvent(eventSource, eventTypes.MESSAGE_DELETED || 'message_deleted', debouncedRebuild);
    bindSTEvent(eventSource, eventTypes.CHAT_CHANGED || 'chat_id_changed', onChatChanged);
    bindSTEvent(eventSource, eventTypes.OAI_PRESET_CHANGED_AFTER || 'oai_preset_changed_after', onPresetChanged);
  }

  // Defer initial sync slightly so SillyTavern finishes painting first (zero startup lag!)
  const scheduleInitialSync = () => {
    const run = async () => {
      try {
        await scanPreset();
        backfillLibrary();
        await rebuildContinuity();
        analyzeStagnation();
        hydrateVisibleChat();
        _ui?.refreshHeader();
        _ui?.refreshDockBadge();
      } catch (e) {
        console.warn('[PRISMA OS] initial sync warning:', e);
      }
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => run(), { timeout: 600 });
    } else {
      setTimeout(run, 160);
    }
  };
  scheduleInitialSync();

  if (typeof window !== 'undefined') {
    window.PrismaOS = {
      version: VERSION,
      open: (tab) => _ui?.openSheet(tab),
      close: () => _ui?.closeSheet(),
      scan: () => scanPreset(),
      rebuildContinuity: () => rebuildContinuity(),
      onPromptReady: onPrompt,
      onMessageReceived,
    };
  }

  console.info(`[PRISMA OS v${VERSION}] Booted (${isSandbox() ? 'Sandbox' : 'SillyTavern Native'})`);
  return _ui;
}

export function teardownPrismaOS() {
  for (const { eventSource, eventName, handler } of _eventBindings) {
    try {
      if (typeof eventSource.removeListener === 'function') {
        eventSource.removeListener(eventName, handler);
      } else if (typeof eventSource.off === 'function') {
        eventSource.off(eventName, handler);
      }
    } catch (_) {}
  }
  _eventBindings = [];
  destroyShell();
  _booted = false;
  _ui = null;
}

// Auto-boot ONLY when loaded inside real SillyTavern (not when imported by Vite sandbox)
if (typeof window !== 'undefined' && window.SillyTavern && typeof window.SillyTavern.getContext === 'function') {
  const ctx = window.SillyTavern.getContext();
  if (ctx?.eventSource && ctx?.eventTypes?.APP_READY) {
    ctx.eventSource.once(ctx.eventTypes.APP_READY, () => bootPrismaOS());
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootPrismaOS());
  } else {
    bootPrismaOS();
  }
}
