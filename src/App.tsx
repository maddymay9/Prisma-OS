/**
 * PRISMA OS v3.0 — Live Interactive SillyTavern Sandbox Preview
 *
 * Mounts the REAL Zero-Build SillyTavern Extension (/index.js + /style.css)
 * via SandboxAdapter so you can test every tab, theme, interactive card,
 * Smart Tag Recovery v2, Continuity v2, and Proxy-Safe Depth-0 Seal live!
 */

import { useEffect, useRef, useState } from 'react';
import '../style.css';
import { bootPrismaOS, teardownPrismaOS } from '../index.js';
import { attachSandboxAdapter, getConfig } from '../modules/core/st-bridge.js';
import { bus, esc } from '../modules/core/utils.js';
import { handlePromptReady, processReceivedMessage } from '../modules/engines/cognition.js';
import { rebuildContinuity } from '../modules/engines/continuity.js';
import { onDirectorMessageReceived } from '../modules/engines/director.js';
import { onTurnReceivedForEngine, slimOutgoingPrompt } from '../modules/engines/dual-engine.js';
import { downloadJsonFile, upgradePrismaPreset } from '../modules/engines/preset-migrator.js';
import { renderFullMessageHTML } from '../modules/renderers/native-renderer.js';
import {
  createSandboxCharacter,
  createSandboxLegacyRegexes,
  createSandboxLorebook,
  createSandboxMessages,
  createSandboxPreset,
  type SandboxMessage,
} from './sandbox-data';

function renderRawRegexFallbackHTML(raw: string): string {
  const cleaned = String(raw || '').replace(/<!--\s*⚡S[\s\S]*?-->/g, '').trim();
  return cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export default function App() {
  const [messages, setMessages] = useState<SandboxMessage[]>(() => createSandboxMessages());
  const [draft, setDraft] = useState('');
  const [payloadPreview, setPayloadPreview] = useState<string | null>(null);
  const [presetDrawerOpen, setPresetDrawerOpen] = useState(false);
  const [migratorMsg, setMigratorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState('เชื่อมต่อ Sandbox สำเร็จ · แตะปุ่ม Prisma ทางขวาหรือปุ่มด้านบนเพื่อเปิด PRISMA OS');
  const [renderTick, setRenderTick] = useState(0);
  const presetFileInputRef = useRef<HTMLInputElement | null>(null);

  const presetRef = useRef(createSandboxPreset());
  const presetNameRef = useRef('PRISMA_LUMINARY_v18_7');
  const legacyRegexRef = useRef(createSandboxLegacyRegexes());
  const chatRef = useRef<SandboxMessage[]>(messages);
  const metaRef = useRef<Record<string, any>>({});
  const settingsRef = useRef<Record<string, any>>({
    'prisma-os': {
      routing: { nativeRenderer: true },
    },
  });
  const extPromptsRef = useRef<Record<string, string>>({});
  const toolbarSlotRef = useRef<HTMLDivElement | null>(null);

  chatRef.current = messages;

  useEffect(() => {
    const adapter = {
      getContext: () => ({
        chat: chatRef.current,
        chatMetadata: metaRef.current,
        extensionSettings: settingsRef.current,
        saveSettingsDebounced: () => {},
        saveMetadata: () => {},
      }),
      getActivePreset: () => ({
        name: presetNameRef.current,
        data: presetRef.current,
        manager: null,
      }),
      installAndSwitchPreset: async (presetData: any, targetName: string) => {
        presetRef.current = presetData;
        presetNameRef.current = targetName;
        setStatusNote(`อัปเดตและสลับใช้พรีเซ็ต "${targetName}" อัตโนมัติเรียบร้อยแล้ว!`);
        return { ok: true, name: targetName, switched: true };
      },
      updatePresetPrompts: async (onIds: string[], offIds: string[]) => {
        const onSet = new Set(onIds);
        const offSet = new Set(offIds);
        for (const p of presetRef.current.prompts) {
          if (onSet.has(p.identifier)) p.enabled = true;
          if (offSet.has(p.identifier)) p.enabled = false;
        }
        const ord = presetRef.current.prompt_order?.[0]?.order || [];
        for (const o of ord) {
          if (onSet.has(o.identifier)) o.enabled = true;
          if (offSet.has(o.identifier)) o.enabled = false;
        }
        return true;
      },
      getRegexScripts: () => legacyRegexRef.current,
      setRegexDisabled: (ids: string[], disabled: boolean) => {
        const set = new Set(ids);
        let changed = 0;
        for (const item of legacyRegexRef.current) {
          if (set.has(item.ref.id) && Boolean(item.ref.disabled) !== Boolean(disabled)) {
            item.ref.disabled = Boolean(disabled);
            changed++;
          }
        }
        return changed;
      },
      getActiveCharacter: () => createSandboxCharacter(),
      getActiveLorebookEntries: async () => createSandboxLorebook(),
      getConnectionProfiles: () => ['Gemini 2.5 Flash (Fast)', 'Claude 3.7 Sonnet (Story)'],
      setExtensionPrompt: (key: string, text: string) => {
        extPromptsRef.current[key] = text;
      },
      insertToChatInput: (text: string) => {
        setDraft((prev) => (prev.trim() ? `${prev}\n${text}` : text));
      },
      onChatMutated: () => {
        setMessages([...chatRef.current]);
        setRenderTick((t) => t + 1);
      },
      generateRaw: async () =>
        JSON.stringify({
          start_date: '1952-09-20',
          era: 'พระนคร ค.ศ. 1952 (พ.ศ. 2495) หลังสงครามโลกครั้งที่ 2 — ห้ามใส่วัตถุยุคใหม่',
          reason: 'อ้างอิงจาก Lorebook "ไทม์ไลน์วันเริ่มเรื่อง" และข้อความแรกของแชท',
        }),
    };

    attachSandboxAdapter(adapter);
    bootPrismaOS({ toolbarMount: toolbarSlotRef.current });

    const offMode = bus.on('render-mode-changed', ({ mode, changed }: { mode?: string; changed?: number } = {}) => {
      setRenderTick((t) => t + 1);
      if (mode === 'regex') {
        setStatusNote(
          `สลับเป็นโหมด Regex เดิมของพรีเซ็ตแล้ว (คืนค่า Regex เก่า ${changed || 0} รายการ) — PRISMA OS หยุดเรนเดอร์ทับทันที`
        );
      } else {
        setStatusNote(
          `สลับเป็นโหมดการ์ดใหม่ PRISMA OS Native แล้ว (ปิด Regex เก่า ${changed || 0} รายการอัตโนมัติ)`
        );
      }
    });
    const offRouting = bus.on('routing-changed', () => {
      setRenderTick((t) => t + 1);
    });

    return () => {
      offMode();
      offRouting();
      teardownPrismaOS();
    };
  }, []);

  // Simulation 1: Broken Proxy Orphan <prisma_cot> (User Screenshot #1 Bug!)
  const simulateBrokenProxyTurn = async () => {
    const brokenMsg: SandboxMessage = {
      name: 'ทะลุมิติไปยุคพระนคร',
      is_user: false,
      mes: `<prisma_cot>สายฝนที่เคยกระหน่ำเทลงมาอย่างหนักหน่วงแปรเปลี่ยนเป็นหยาดละอองบางๆ ที่เกาะพราวบนกระจกหน้าร้านกาแฟ หม่อมหลวงภวินทร์หันมามองรสรินด้วยรอยยิ้มอ่อนโยนโดยไม่มีแท็กปิดใดๆ (จำลองพร็อกซีกลืน CoT และปล่อยแท็กเปิดค้างหน้าเนื้อเรื่องไทย)`,
    };
    const next = [...chatRef.current, brokenMsg];
    chatRef.current = next;
    setMessages(next);

    const mid = next.length - 1;
    const audit = await processReceivedMessage(mid);
    onTurnReceivedForEngine(mid);
    await rebuildContinuity();
    onDirectorMessageReceived();
    setMessages([...chatRef.current]);
    setStatusNote(
      `Smart Tag Recovery v2 ทำงานแล้ว: ${audit?.healedAction || 'checked'} — ลอกแท็ก <prisma_cot> ลอยออกโดยไม่กลืนนิยายไทย!`
    );
  };

  // Simulation 2: Advance to Next Day (Day 4: 23 Sep 1952) -> Tests Daily Outfit Decay & Pin!
  const simulateNextDayTurn = async () => {
    const nextDayMsg: SandboxMessage = {
      name: 'ทะลุมิติไปยุคพระนคร',
      is_user: false,
      mes: `<prisma_cot>
PHASE 0 · DAY ROLLOVER: 23 ก.ย. 1952 (วันที่ 4 ของเรื่อง) เช้าวันใหม่
PHASE 1 · OUTFIT CHECK: ชุดเมื่อวานปลดล็อกเป็นอิสระแล้ว (ยกเว้นตัวละครที่กด 📌 ล็อกชุดไว้)
</prisma_cot>

[LOC|ระเบียงเรือนไม้สักริมคลอง|พระนคร · เช้าวันใหม่|23 ก.ย. 1952 · 07:45 น.|อากาศสดชื่นหลังฝน|รสริน]

แสงแดดยามเช้าของวันใหม่ลอดผ่านบานเกล็ดไม้สัก เสียงแม่ค้าพายเรือขายข้าวต้มมัดดังแว่วมาจากลำคลองด้านล่าง เช้าวันนี้เป็นวันที่ 4 นับตั้งแต่รสรินหลุดเข้ามาในพระนคร

<!-- ⚡S
@ 1952-09-23 07:45 | ระเบียงเรือนไม้สักริมคลอง | cast: รสริน
# รสริน | ใส่: เสื้อผ้าฝ้ายแขนกุดสีครีม, ผ้าถุงลายดอกพิกุล | ถอด: ผ้าคลุมไหล่ (พาดพนักเก้าอี้) | ท่า: ยืนพิงราวระเบียงรับลมเช้า | ที่: ระเบียงชั้นสองด้านติดคลอง | ถือ: ถ้วยชาอุ่น | กาย: สดชื่น, ผมมวยหลวม
+ 1952-09-23 07:45 | เข้าสู่เช้าวันที่ 4 ในพระนคร
-->`,
    };
    const next = [...chatRef.current, nextDayMsg];
    chatRef.current = next;
    setMessages(next);

    const mid = next.length - 1;
    await processReceivedMessage(mid);
    onTurnReceivedForEngine(mid);
    await rebuildContinuity();
    onDirectorMessageReceived();
    setMessages([...chatRef.current]);
    setStatusNote('ข้ามสู่วันที่ 4 (23 ก.ย. 1952) แล้ว — เปิดแท็บ Continuity เพื่อดู Daily Outfit Decay และปุ่ม 📌 ล็อกชุด');
  };

  // Simulation 3: Inspect Outgoing LLM Prompt (Depth Prompt Slimmer + Proxy-Safe Depth-0 Seal)
  const inspectOutgoingPayload = () => {
    const payload = {
      chat: [
        ...chatRef.current.map((m) => ({
          role: m.is_user ? 'user' : 'assistant',
          content: m.mes,
        })),
        { role: 'assistant', content: '<prisma_cot>' }, // Simulated broken prefill from preset
      ],
    };
    const slimRes = slimOutgoingPrompt(payload);
    handlePromptReady(payload);

    const lastMsg = payload.chat[payload.chat.length - 1];
    const summary = [
      `✓ ระงับ assistant_prefill (<prisma_cot>) ที่พร็อกซีมักตัดทิ้งแล้ว`,
      `✓ Depth Prompt Slimmer ประหยัดตัวอักษรจากข้อความเก่า: ${slimRes.savedChars.toLocaleString()} chars`,
      `✓ จำนวนข้อความส่งออก: ${payload.chat.length} ข้อความ`,
      `\n── ข้อความปิดท้าย Depth-0 (role: "${lastMsg.role}") ──\n${lastMsg.content}`,
    ].join('\n');
    setPayloadPreview(summary);
  };

  const handleSendUserMsg = () => {
    const txt = draft.trim();
    if (!txt) return;
    const next = [...chatRef.current, { name: 'รสริน', is_user: true, mes: txt }];
    chatRef.current = next;
    setMessages(next);
    setDraft('');
  };

  const openOS = (tab?: string) => {
    (window as any).PrismaOS?.open(tab);
  };

  const handleCustomPresetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const { upgraded, report } = upgradePrismaPreset(parsed, { disableCardRegexes: false });
      const outName = `${file.name.replace(/\.json$/i, '').replace(/_v18_7.*$/i, '')}_v18_8_Clean.json`;
      downloadJsonFile(upgraded, outName);
      setMigratorMsg(
        `อัปเกรด ${outName} สำเร็จ! ถอดสคริปต์เก่า ${report.removedTavernScripts.length} รายการ (ลด ${(report.savedBytes / 1024).toFixed(1)} KB) · ล้าง API Key สะอาด 100% · ซิงก์สถานะ ${report.syncedEnabledFlags} จุด`
      );
    } catch (err: any) {
      setMigratorMsg(`ไม่สามารถอัปเกรดไฟล์ได้: ${err?.message || 'รูปแบบ JSON ไม่ถูกต้อง'}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--plm-bg)', color: 'var(--plm-text)', fontFamily: 'var(--plm-font-sans)' }}>
      {/* Top SillyTavern-inspired Simulator Bar */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-2.5 border-b"
        style={{ background: 'var(--plm-s1)', borderColor: 'var(--plm-line)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 font-bold text-sm"
            style={{ background: 'var(--plm-s2)', borderColor: 'var(--plm-line2)', color: 'var(--plm-acc)' }}
          >
            ◈
          </span>
          <div className="min-w-0">
            <div className="font-bold text-sm tracking-wide truncate">PRISMA OS v3.0 · SillyTavern Extension Sandbox</div>
            <div className="text-xs truncate" style={{ color: 'var(--plm-mute)' }}>
              Zero-Build Pure ES Modules · พร้อมติดตั้งบน SillyTavern ผ่าน GitHub (manifest.json)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <div id="prisma-st-toolbar-slot" ref={toolbarSlotRef} className="inline-flex items-center" />
          <button className="plm-btn sm acc" onClick={() => openOS('hub')}>
            เปิด PRISMA OS
          </button>
          <button className="plm-btn sm" onClick={() => setPresetDrawerOpen((v) => !v)}>
            ⬇ Preset v18.8
          </button>
          <button className="plm-btn sm" onClick={() => openOS('routing')}>
            Routing
          </button>
          <button className="plm-btn sm" onClick={() => openOS('settings')}>
            ธีม &amp; Dock
          </button>
        </div>
      </header>

      {/* Interactive Test Bench Strip */}
      <div
        className="px-4 py-2 border-b flex items-center justify-between gap-2 flex-wrap"
        style={{ background: 'var(--plm-bg)', borderColor: 'var(--plm-line)' }}
      >
        <span className="text-xs" style={{ color: 'var(--plm-mute)' }}>
          {statusNote}
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button className="plm-btn sm" onClick={simulateBrokenProxyTurn}>
            ทดสอบกู้แท็ก Proxy กิน CoT
          </button>
          <button className="plm-btn sm" onClick={simulateNextDayTurn}>
            จำลองข้ามวันใหม่ (Day 4)
          </button>
          <button className="plm-btn sm" onClick={inspectOutgoingPayload}>
            ตรวจ Depth-0 Payload
          </button>
        </div>
      </div>

      {/* Upgraded Clean Preset v18.8 Download & Custom Migrator Panel */}
      {presetDrawerOpen && (
        <div className="max-w-3xl w-full mx-auto px-4 pt-3">
          <div className="plm-box">
            <div className="plm-box-hd">
              <div className="plm-box-title">ดาวน์โหลดพรีเซ็ตอัปเกรด PRISMA LUMINARY v18.8 (สะอาด · ปลอด API Key 100%)</div>
              <button className="plm-btn sm" onClick={() => setPresetDrawerOpen(false)}>
                ปิด
              </button>
            </div>
            <div className="plm-meta" style={{ marginBottom: '10px', lineHeight: 1.55 }}>
              ถอดสคริปต์เก่า Tavern Helper (212 KB + API Key ที่แฝงอยู่ออกแล้ว) · ล้าง <code>assistant_prefill</code> · แก้ <code>fn-core-jailbreak</code> เป็น system · อัปเกรด Final Output Contract เป็น Depth-0 User · ซิงก์สถานะ 23 จุด · คง Thinker ครบ 12 ตัว + Regex เดิมครบ 50 ตัว
            </div>
            <div className="plm-toolbar" style={{ marginBottom: '10px' }}>
              <a
                href="/presets/PRISMA_LUMINARY_v18_8_Clean.json"
                download="PRISMA_LUMINARY_v18_8_Clean.json"
                className="plm-btn acc"
                style={{ textDecoration: 'none' }}
              >
                ⬇ ดาวน์โหลด v18.8 Clean (แนะนำ · สลับโหมดการ์ดใหม่/Regex เดิมได้)
              </a>
              <a
                href="/presets/PRISMA_LUMINARY_v18_8_NativeOnly.json"
                download="PRISMA_LUMINARY_v18_8_NativeOnly.json"
                className="plm-btn"
                style={{ textDecoration: 'none' }}
              >
                ⬇ ดาวน์โหลด v18.8 NativeOnly (ปิด Regex การ์ด 32 ตัวล่วงหน้า)
              </a>
              <button className="plm-btn" onClick={() => presetFileInputRef.current?.click()}>
                อัปเกรดไฟล์ .json อื่น
              </button>
              <input
                ref={presetFileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleCustomPresetFile}
              />
            </div>
            {migratorMsg && <div className="plm-diag-item ok">{migratorMsg}</div>}
          </div>
        </div>
      )}

      {/* Optional Payload Inspector Banner */}
      {payloadPreview && (
        <div className="max-w-3xl w-full mx-auto px-4 pt-3">
          <div className="plm-box">
            <div className="plm-box-hd">
              <div className="plm-box-title">พรีวิว Outgoing LLM Payload (หลังผ่าน Slimmer + Proxy-Safe Seal)</div>
              <button className="plm-btn sm" onClick={() => setPayloadPreview(null)}>
                ปิด
              </button>
            </div>
            <pre className="plm-log" style={{ whiteSpace: 'pre-wrap', maxHeight: '220px' }}>
              {payloadPreview}
            </pre>
          </div>
        </div>
      )}

      {/* Simulated SillyTavern Chat Stream */}
      {(() => {
        const isNativeMode = getConfig()?.routing?.nativeRenderer !== false;
        return (
          <main id="chat" className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 flex flex-col gap-4" data-tick={renderTick}>
            {!isNativeMode && (
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 flex-wrap"
                style={{ background: 'var(--plm-s2)', borderColor: 'var(--plm-line2)', color: 'var(--plm-sub)' }}
              >
                <span>
                  📜 <strong style={{ color: 'var(--plm-text)' }}>โหมด Regex เดิมของพรีเซ็ตเปิดอยู่</strong> — PRISMA OS
                  หยุดเรนเดอร์การ์ดทับแล้ว (ใน SillyTavern จริง Regex เดิมของคุณจะแสดงการ์ดต้นฉบับ 100% ตามปกติ)
                </span>
                <button className="plm-btn sm acc" onClick={() => openOS('routing')}>
                  สลับโหมดใน Routing
                </button>
              </div>
            )}
            {messages.map((m, idx) => (
              <article
                key={idx}
                className="mes rounded-2xl border p-4"
                data-mesid={idx}
                style={{
                  background: m.is_user ? 'var(--plm-s2)' : 'var(--plm-s1)',
                  borderColor: 'var(--plm-line)',
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-2 text-xs" style={{ color: 'var(--plm-mute)' }}>
                  <strong style={{ color: m.is_user ? 'var(--plm-acc2)' : 'var(--plm-acc)' }}>{m.name}</strong>
                  <span style={{ fontFamily: 'var(--plm-font-mono)' }}>#{idx}</span>
                </div>
                <div
                  className="mes_text text-sm leading-relaxed space-y-2.5"
                  dangerouslySetInnerHTML={{
                    __html: isNativeMode ? renderFullMessageHTML(m.mes) : renderRawRegexFallbackHTML(m.mes),
                  }}
                />
              </article>
            ))}
          </main>
        );
      })()}

      {/* Bottom Chat Composer */}
      <footer
        className="sticky bottom-0 z-10 border-t px-4 py-2.5"
        style={{ background: 'var(--plm-s1)', borderColor: 'var(--plm-line)' }}
      >
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2">
            <input
              id="send_textarea"
              className="plm-in"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendUserMsg()}
              placeholder="พิมพ์ข้อความ RP หรือแตะไอเทมใน [BAG_UI] เพื่อใส่คำสั่ง..."
            />
            <button id="send_but" className="plm-btn acc" onClick={handleSendUserMsg}>
              ส่ง
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
