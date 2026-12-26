/**
 * Realistic Prisma Luminary v18.7 Sandbox Fixture for live interactive preview
 * inside AI Studio (100% synthetic story data — zero secrets, zero user PII).
 */

export interface SandboxMessage {
  name: string;
  is_user: boolean;
  is_system?: boolean;
  mes: string;
  swipe_id?: number;
  swipes?: string[];
  extra?: { reasoning?: string };
}

export function createSandboxPreset() {
  const prompts = [
    { identifier: 'sec-core', name: '╭ 01 · CORE ENGINE & IDENTITY', role: 'system', content: '' },
    { identifier: '5adb668b-88fc-401c-8b99-717a74525c5c', name: 'INIT · Prisma Luminary Kernel', role: 'system', content: 'แกนกลางระบบการเล่าเรื่องและการรักษาตัวตนตัวละครภาษาไทยระดับวรรณกรรม' },
    { identifier: 'fn-core-supreme', name: 'Core Supreme Directives', role: 'system', content: 'หลักการบรรยายที่สมจริง มีชีวิต หลีกเลี่ยงการสรุปอารมณ์แทนการแสดงออก' },
    { identifier: 'fn-core-seal-short', name: 'Core Seal (Short)', role: 'system', content: 'ผนึกความต่อเนื่องของโทนเรื่องและภาษาไทยที่สละสลวย' },
    { identifier: '67301129-1b08-4a86-a0ed-4129ea05a714', name: 'Mode · Standard Narrative RP', role: 'system', content: 'โหมดนิยายมาตรฐาน เน้นบทสนทนา อารมณ์ และความสัมพันธ์' },
    { identifier: '6ded5ba9-c6ae-45d9-bb0c-95c203631dc2', name: 'Mode · RPG Game Master', role: 'system', content: 'โหมดผจญภัย มีระบบไอเทม เหตุการณ์โลก และผลลัพธ์จากการตัดสินใจ' },
    { identifier: 'fn-core-jailbreak', name: 'fn-core-jailbreak (Trailing Assistant)', role: 'assistant', content: 'Understood. I will now continue directly in immersive Thai narrative prose.' },

    { identifier: 'sec-cog', name: '╭ 02 · COGNITION & 12 THINKERS', role: 'system', content: '' },
    { identifier: 'sub-t-full', name: '୨୧ FULL TIER THINKERS (ละเอียดลึก)', role: 'system', content: '' },
    { identifier: 'fn-cog-thinker', name: 'Thinker · FULL All-Round', role: 'system', content: 'PHASE 0-7 + FINAL GUARDRAILS ครบสมดุลทั้งพล็อต จิตวิทยา และจังหวะ' },
    { identifier: 'fn-cog-empath-thinker', name: 'Thinker · FULL Literary Empath', role: 'system', content: 'PHASE 0-8 เน้นอารมณ์ใต้ผิว Female Gaze และรายละเอียดความรู้สึก' },
    { identifier: '934a52b3-420b-4282-8ac8-3882ede20826', name: 'Thinker · FULL Dialectic', role: 'system', content: 'PHASE 0-8 เน้นแรงปะทะทางจิตวิทยา อำนาจ และแรงตึงเครียด' },
    { identifier: '95bfe8f1-aaf6-4f50-8047-74ed7f4a8e40', name: 'Thinker · FULL World Architect', role: 'system', content: 'PHASE 0-7 เน้นตรรกะโลก เหตุการณ์คู่ขนาน และระบบ RPG' },

    { identifier: 'sub-t-lite', name: '୨୧ LITE TIER THINKERS (สมดุล ไว ประหยัด)', role: 'system', content: '' },
    { identifier: 'fn-cog-lite-allround', name: 'Thinker · LITE All-Round', role: 'system', content: 'เวอร์ชันประหยัดโทเคน ครบทุกเฟสสำคัญ คิดไวขึ้น' },
    { identifier: 'fn-cog-lite-empath', name: 'Thinker · LITE Literary Empath', role: 'system', content: 'เวอร์ชันประหยัด เอนอารมณ์และบรรยากาศละมุน' },
    { identifier: 'fn-cog-lite-dialectic', name: 'Thinker · LITE Dialectic', role: 'system', content: 'เวอร์ชันประหยัด เอนปะทะคารมและจิตวิทยา' },
    { identifier: 'fn-cog-lite-architect', name: 'Thinker · LITE World Architect', role: 'system', content: 'เวอร์ชันประหยัด เอนโลกและเหตุการณ์รอบตัว' },

    { identifier: 'sub-t-turbo', name: '୨୧ TURBO TIER THINKERS (4 ขั้นตอนด่วน)', role: 'system', content: '' },
    { identifier: 'fn-cog-turbo-allround', name: 'Thinker · TURBO All-Round', role: 'system', content: 'STAGE 1-4 สำหรับโมเดลที่ต้องการความเร็วสูงสุด' },
    { identifier: 'fn-cog-turbo-empath', name: 'Thinker · TURBO Literary Empath', role: 'system', content: 'STAGE 1-4 เอนอารมณ์ กระชับ' },
    { identifier: 'fn-cog-turbo-dialectic', name: 'Thinker · TURBO Dialectic', role: 'system', content: 'STAGE 1-4 เอนจิตวิทยา กระชับ' },
    { identifier: 'fn-cog-turbo-architect', name: 'Thinker · TURBO World Architect', role: 'system', content: 'STAGE 1-4 เอนโครงสร้างโลก กระชับ' },

    { identifier: 'hint-cog', name: '┄ PRISMA OS หุ้ม Thinker ด้วย Runtime Layer โดยไม่แก้พรอมต์ต้นฉบับ', role: 'system', content: '' },
    { identifier: 'fn-cog-agency', name: 'Character Agency Guard', role: 'system', content: 'ห้ามพูดหรือตัดสินใจแทนตัวละครของผู้เล่น' },
    { identifier: 'ddbba6da-86a2-45e9-b4b9-fb1d7e360769', name: 'Time & Calendar Anchor', role: 'system', content: 'ติดตามวัน เวลา และยุคสมัยอย่างเคร่งครัด' },

    { identifier: 'sec-style', name: '╭ 03 · PROSE STYLE & PACING', role: 'system', content: '' },
    { identifier: 'sub-pacing', name: '୨୧ จังหวะการเดินเรื่อง (เลือกได้ 1)', role: 'system', content: '' },
    { identifier: 'e8dd9e02-1511-4fc5-beb2-8ee15125353b', name: 'Pacing · Rapid', role: 'system', content: 'เดินเรื่องกระชับ ฉับไว' },
    { identifier: '0f8f1789-299b-4bb9-8ff5-40207ec117b6', name: 'Pacing · Standard Cinematic', role: 'system', content: 'จังหวะมาตรฐานภาพยนตร์' },
    { identifier: 'a7769578-8fac-46d2-8660-afd0635ce316', name: 'Pacing · Slow Epic', role: 'system', content: 'ช้า ละเอียด ให้ซึมซับบรรยากาศ' },
    { identifier: 'deef163c-a460-4b24-b641-af850c8eb8dd', name: 'Pacing · Dynamic', role: 'system', content: 'ยืดหยุ่นตามแรงตึงเครียดของฉาก' },

    { identifier: 'sec-ui', name: '╭ 04 · PRISMA UI & INTERACTIVE CARDS', role: 'system', content: '' },
    { identifier: '9604605b-7b50-4f86-b34b-1b7f8c55adc4', name: 'UI Engine Core', role: 'system', content: 'โครงสร้างแท็กการ์ดทั้งหมดของ PRISMA LUMINARY' },
    { identifier: 'pl-mod-tag_plain', name: 'Tag · LOC / LOCS (ป้ายสถานที่)', role: 'system', content: 'แสดงการ์ดสถานที่ เวลา สภาพอากาศ และผู้คนในฉาก' },
    { identifier: 'pl-mod-mind_m', name: 'Mind · หน้ากากหลุด (MIND_M)', role: 'system', content: 'เปรียบเทียบท่าทีภายนอกกับความคิดที่แท้จริง' },
    { identifier: 'pl-mod-wear', name: 'Character · สแกนชุด (WEAR)', role: 'system', content: 'รายละเอียดเสื้อผ้าและเครื่องประดับ' },
    { identifier: 'pl-mod-room_live', name: 'Audience · ห้องไลฟ์สด (LIVE)', role: 'system', content: 'คอมเมนต์ผู้ชม โพล และ Superchat' },
    { identifier: 'pl-mod-social', name: 'Media · โพสต์โซเชียล (SOCIAL)', role: 'system', content: 'โพสต์ข่าวลือหรือโซเชียลมีเดียในโลกเรื่อง' },
  ];

  const enabledDefaults = new Set([
    '5adb668b-88fc-401c-8b99-717a74525c5c',
    'fn-core-supreme',
    'fn-core-seal-short',
    '67301129-1b08-4a86-a0ed-4129ea05a714',
    'fn-core-jailbreak',
    'fn-cog-lite-empath',
    'fn-cog-agency',
    'ddbba6da-86a2-45e9-b4b9-fb1d7e360769',
    'deef163c-a460-4b24-b641-af850c8eb8dd',
    '9604605b-7b50-4f86-b34b-1b7f8c55adc4',
    'pl-mod-tag_plain',
    'pl-mod-mind_m',
    'pl-mod-wear',
    'pl-mod-room_live',
  ]);

  return {
    assistant_prefill: '<prisma_cot>',
    prompts: prompts.map((p) => ({ ...p, enabled: enabledDefaults.has(p.identifier) })),
    prompt_order: [
      {
        character_id: 100001,
        order: prompts.map((p) => ({ identifier: p.identifier, enabled: enabledDefaults.has(p.identifier) })),
      },
    ],
  };
}

export function createSandboxCharacter() {
  return {
    name: 'ทะลุมิติไปยุคพระนคร',
    scenario: 'พระนคร พ.ศ. 2495 (ค.ศ. 1952) ย่านการค้าบางรักและวังเก่า รสรินหลุดข้ามเวลามาพบหม่อมหลวงภวินทร์ ศัลยแพทย์หนุ่มผู้สุขุม',
    first_mes: '20 กันยายน พ.ศ. 2495 เสียงกระดิ่งรถรางดังแว่วจากถนนเจริญกรุง...',
  };
}

export function createSandboxLorebook() {
  return [
    {
      book: 'พระนคร 2495 · World Archive',
      comment: 'ไทม์ไลน์วันเริ่มเรื่อง',
      content: 'เนื้อเรื่องเริ่มต้นในวันเสาร์ที่ 20 กันยายน พ.ศ. 2495 (1952-09-20) เวลา 09:30 น. ยุคหลังสงครามโลกครั้งที่สองในพระนคร ไม่มีสมาร์ตโฟนหรืออินเทอร์เน็ต',
    },
  ];
}

export function createSandboxMessages(): SandboxMessage[] {
  return [
    {
      name: 'ทะลุมิติไปยุคพระนคร',
      is_user: false,
      mes: `[LOC|ร้านกาแฟหัวมุมถนนเจริญกรุง|พระนคร · ย่านการค้า|20 ก.ย. 1952 · 10:15 น.|แดดเช้าอ่อนๆ|รสริน, หม่อมหลวงภวินทร์]

กลิ่นเมล็ดกาแฟคั่วสดลอยคลุ้งไปทั่วห้องโถงไม้สัก เสียงรถรางแล่นผ่านหน้าร้านพร้อมเสียงกระดิ่งใสที่ทำให้รสรินมั่นใจยิ่งขึ้นว่าเธอไม่ได้ฝันไป

<!-- ⚡S
t: 1952-09-20 10:15
loc: ร้านกาแฟหัวมุมถนนเจริญกรุง
c: รสริน | pose=นั่งจิบชา | wear=เสื้อเชิ้ตผ้าลินินสีครีม, กระโปรงจีบรอบสีกรมท่า | state=ปกติ
c: ภวินทร์ | pose=นั่งตรงข้าม | wear=เสื้อเชิ้ตแขนยาวพับแขนสีขาว, กางเกงสแล็คเทา | state=ปกติ
ev: รสรินและหม่อมหลวงภวินทร์พบกันครั้งแรกที่ร้านกาแฟถนนเจริญกรุง
-->`,
    },
    {
      name: 'รสริน',
      is_user: true,
      mes: 'ฉันยิ้มขอบคุณเขาที่ช่วยบังละอองฝนให้ ก่อนจะพับแว่นตากันแดดวางไว้บนโต๊ะไม้กลม',
    },
    {
      name: 'ทะลุมิติไปยุคพระนคร',
      is_user: false,
      mes: `<prisma_cot>
PHASE 0 · STATE CHECK: 22 ก.ย. 1952 (วันที่ 3 ของเรื่อง) ฝนเริ่มซาหน้าร้านกาแฟ ยุค พ.ศ. 2495
PHASE 1 · SUBTEXT: ภวินทร์สังเกตแว่นตาและผ้าโพกหัวของรสริน รู้ว่าเธอซ่อนความลับแต่เลือกเคารพพื้นที่ส่วนตัว
PHASE 2 · BEAT PLAN: ให้ภวินทร์ขยับบังละอองฝนอย่างสุภาพ + เปิดจังหวะบทสนทนาที่พาเรื่องเดินต่อ
FINAL GUARDRAILS: ห้ามร่างย่อหน้านิยายใน CoT, ห้ามใส่วัตถุยุคหลัง 1952, อัปเดต ⚡S
</prisma_cot>

[LOC|หน้าร้านกาแฟ · ย่านการค้าพระนคร|หลังพายุฝนฤดูฝน|22 ก.ย. 1952 · 14:00 น.|ละอองฝนบางๆ แสงแดดอ่อน|รสริน, หม่อมหลวงภวินทร์]

สายฝนที่เคยกระหน่ำเทลงมาอย่างหนักหน่วงแปรเปลี่ยนเป็นเพียงหยาดละอองที่ร่วงหล่นจากกันสาดผ้าใบ กลิ่นดินชื้นแฉะผสมผสานกับไอเย็นหลังพายุ สร้างบรรยากาศเงียบสงบชั่วขณะก่อนที่ย่านการค้าจะกลับมามีชีวิตชีวาอีกครั้ง

หม่อมหลวงภวินทร์ก้าวตามออกมายืนใต้ชายคา ชายหนุ่มในชุดสูทสีเบจขยับตัวมายืนบังละอองน้ำที่อาจกระเด็นถูกชุดเดรสสีแดงลายดอกของหล่อนอย่างเป็นธรรมชาติ "หากคุณหญิงยังไม่รีบกลับ ผมขออนุญาตพาเดินเลี่ยงถนนแฉะไปทางตรอกด้านข้างนะครับ"

[MIND_M|หม่อมหลวงภวินทร์|ยิ้มสุภาพและเว้นระยะห่างตามมารยาทสุภาพบุรุษ|แววตาของเธอเวลามองตึกรามบ้านช่องเหมือนคนที่ไม่คุ้นเคยกับพระนครยุคนี้เลยสักนิด... แต่ฉันจะรอวันที่เธอเล่าเอง]

[NEWS|หนังสือพิมพ์สยามนิกร · ฉบับบ่าย|พระนคร · 22 ก.ย. 2495|พายุฝนฤดูฝนพัดถล่มย่านบางรัก เรือข้ามฟากงดวิ่งชั่วคราว
ผู้คนย่านเจริญกรุงต่างหลบฝนตามร้านกาแฟและตึกแถวริมถนน คาดว่าจะกลับมาคึกคักอีกครั้งในช่วงเย็น]

[BAG_UI|รสริน|แว่นตากันแดดกรอบดำ:วางพับไว้ในกระเป๋าถือ|สมุดโน้ตปกหนัง:จดเบาะแสการข้ามเวลา|เข็มกลัดเงินโบราณ:ของติดตัวจากพิพิธภัณฑ์]

[LIVE|ห้องผู้ชมทะลุมิติ · EP.03|ผู้ชม 1,284 คน|คุณแพรว: โอ๊ยยย คุณชายภวินทร์ละมุนมากกก บังละอองฝนให้ด้วย
$ แม่ยกวังเก่า (500฿): เขยแห่งชาติ พ.ศ. 2495 ค่ะ!
นที: จับพิรุธแว่นตากันแดดเก่งมากพ่อหมอ
? ตาถัดไปอยากให้เกิดอะไรขึ้น
# เดินไปเจอญาติผู้ใหญ่ของคุณชาย (54%)
# แวะร้านหนังสือเก่าแล้วเจอเบาะแสข้ามเวลา (46%)]

<!-- ⚡S
t: 1952-09-22 14:00
loc: หน้าร้านกาแฟ ย่านการค้าพระนคร
c: รสริน | pose=ยืนใต้กันสาด | wear=ชุดเดรสสีแดงลายดอก, ผ้าโพกหัวแฟชั่นตะวันตก | off=แว่นตากันแดดสีดำ (วางบนโต๊ะ) | hold=แว่นตากันแดดสีดำ | state=ปกติ
c: ภวินทร์ | pose=ยืนบังละอองฝน | wear=ชุดสูทสีเบจ, แว่นกรอบทองเหลือง | state=ปกติ
ev: ภวินทร์อาสาพารสรินเดินเลี่ยงถนนแฉะหลังพายุฝนซา
plan: พาเดินสำรวจตรอกด้านข้างย่านการค้าพระนคร
-->`,
    },
  ];
}

export function createSandboxLegacyRegexes() {
  return [
    { scope: 'preset', ref: { id: 'rx-loc', scriptName: 'PRISMA · [LOC] / [LOCS] Location Card', findRegex: '/\\[LOCS?\\|([^\\]]+)\\]/g', disabled: false } },
    { scope: 'preset', ref: { id: 'rx-mind', scriptName: 'PRISMA · [MIND_M] / [MIND_W] Inner Thought', findRegex: '/\\[MIND_[WMFCT]\\|([^\\]]+)\\]/g', disabled: false } },
    { scope: 'preset', ref: { id: 'rx-live', scriptName: 'PRISMA · [LIVE] / [WP] / [PT] Audience Room', findRegex: '/\\[(?:LIVE|WP|PT)\\|([^\\]]+)\\]/g', disabled: false } },
    { scope: 'preset', ref: { id: 'rx-bag', scriptName: 'PRISMA · [BAG_UI] / [WEAR] Character Gadgets', findRegex: '/\\[(?:BAG_UI|WEAR)\\|([^\\]]+)\\]/g', disabled: false } },
    { scope: 'global', ref: { id: 'rx-cot', scriptName: 'PRISMA · <prisma_cot> Legacy Drawer', findRegex: '/<prisma_cot>([\\s\\S]*?)<\\/prisma_cot>/g', disabled: false } },
  ];
}

