/**
 * PRISMA OS v3.0 — Core Constants, Themes, Styles, 12-Thinker Catalog,
 * Tag Registry & All 14 Built-in Prisma Luminary Preset Bundles.
 */

export const EXT_ID = 'prisma-os';
export const VERSION = '3.2.0';
export const PRISMA_RE = /prisma[\s_\-]*lumin/i;
export const CST_PID = 'pl-continuity-state';

export const FONT_PRESETS = [
  {
    id: 'ibm',
    name: 'IBM Plex Sans Thai',
    vibe: 'คม หรู มินิมอลแบบบรรณาธิการ (แนะนำ)',
    stack: "'IBM Plex Sans Thai', 'Inter', system-ui, -apple-system, sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap',
  },
  {
    id: 'anuphan',
    name: 'Anuphan (อนุพันธ์)',
    vibe: 'นุ่มนวลร่วมสมัย โปร่งสบายตา',
    stack: "'Anuphan', system-ui, -apple-system, sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700&display=swap',
  },
  {
    id: 'prompt',
    name: 'Prompt (พร้อมท์)',
    vibe: 'โค้งมนเก๋ๆ สไตล์แอปโมเดิร์น',
    stack: "'Prompt', system-ui, -apple-system, sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap',
  },
  {
    id: 'sarabun',
    name: 'Sarabun (สารบรรณ)',
    vibe: 'อ่านง่ายเป็นธรรมชาติ สไตล์หน้านิยาย',
    stack: "'Sarabun', system-ui, -apple-system, sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap',
  },
  {
    id: 'kanit',
    name: 'Kanit (คณิต)',
    vibe: 'ชัดเจน มีเอกลักษณ์ โมเดิร์นคมเข้ม',
    stack: "'Kanit', system-ui, -apple-system, sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600&display=swap',
  },
  {
    id: 'serif',
    name: 'Noto Serif Thai',
    vibe: 'คลาสสิกวรรณกรรม หรูหราอารมณ์นิยาย',
    stack: "'Noto Serif Thai', Georgia, serif",
    href: 'https://fonts.googleapis.com/css2?family=Noto+Serif+Thai:wght@400;500;600;700&display=swap',
  },
  {
    id: 'system',
    name: 'System Native (0 KB)',
    vibe: 'ฟอนต์เครื่อง โหลดไวสุด ประหยัดแรม/เน็ต',
    stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    href: '',
  },
];

export const THEMES = [
  { id: 'obsidian',  name: 'Obsidian',  sw: '#0e0e11', acc: '#c9a7ff' },
  { id: 'midnight',  name: 'Midnight',  sw: '#0b1020', acc: '#8ab4ff' },
  { id: 'sakura',    name: 'Sakura',    sw: '#fff6f8', acc: '#d95d8a' },
  { id: 'lavender',  name: 'Lavender',  sw: '#120f1c', acc: '#b9a2ff' },
  { id: 'mocha',     name: 'Mocha',     sw: '#14100e', acc: '#dca878' },
  { id: 'forest',    name: 'Forest',    sw: '#0c1310', acc: '#9bd68f' },
  { id: 'paper',     name: 'Paper',     sw: '#f5f3ee', acc: '#2f7a69' },
  { id: 'crimson',   name: 'Velvet',    sw: '#140a0e', acc: '#e86a88' },
  { id: 'aurora',    name: 'Aurora',    sw: '#08141a', acc: '#5ce1c6' },
  { id: 'porcelain', name: 'Porcelain', sw: '#f4f6fb', acc: '#4f6cf0' },
];

export const STYLES = [
  { id: 'editorial', name: 'Editorial', desc: 'เส้นคม สุขุม อ่านสบาย' },
  { id: 'glass',     name: 'Glass',     desc: 'โปร่งแสงเบลอฉากหลัง' },
  { id: 'soft',      name: 'Soft',      desc: 'โค้งมนละมุนมือ' },
  { id: 'sharp',     name: 'Sharp',     desc: 'เหลี่ยมคมมินิมอล' },
];

/**
 * Complete catalog of all 12 Prisma Luminary Thinkers (4 archetypes × 3 tiers).
 * PRISMA OS NEVER overwrites their prompt text — it wraps them safely at runtime.
 */
export const THINKER_CATALOG = {
  'fn-cog-thinker':        { id: 'FULL_ALLROUND',  archetype: 'ALL-ROUND',       tier: 'FULL',  label: 'Full · All-Round',       phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|FINAL GUARDRAILS' },
  'fn-cog-empath-thinker': { id: 'FULL_EMPATH',    archetype: 'LITERARY EMPATH', tier: 'FULL',  label: 'Full · Literary Empath', phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|PHASE 8|FINAL GUARDRAILS' },
  '934a52b3-420b-4282-8ac8-3882ede20826': { id: 'FULL_DIALECTIC', archetype: 'DIALECTIC',       tier: 'FULL',  label: 'Full · Dialectic',       phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|PHASE 8|FINAL GUARDRAILS' },
  '95bfe8f1-aaf6-4f50-8047-74ed7f4a8e40': { id: 'FULL_ARCHITECT', archetype: 'WORLD ARCHITECT', tier: 'FULL',  label: 'Full · World Architect', phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|FINAL GUARDRAILS' },

  'fn-cog-lite-allround':  { id: 'LITE_ALLROUND',  archetype: 'ALL-ROUND',       tier: 'LITE',  label: 'Lite · All-Round',       phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|FINAL GUARDRAILS' },
  'fn-cog-lite-empath':    { id: 'LITE_EMPATH',    archetype: 'LITERARY EMPATH', tier: 'LITE',  label: 'Lite · Literary Empath', phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|PHASE 8|FINAL GUARDRAILS' },
  'fn-cog-lite-dialectic': { id: 'LITE_DIALECTIC', archetype: 'DIALECTIC',       tier: 'LITE',  label: 'Lite · Dialectic',       phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|PHASE 8|FINAL GUARDRAILS' },
  'fn-cog-lite-architect': { id: 'LITE_ARCHITECT', archetype: 'WORLD ARCHITECT', tier: 'LITE',  label: 'Lite · World Architect', phases: 'PHASE 0|PHASE 1|PHASE 2|PHASE 3|PHASE 4|PHASE 5|PHASE 6|PHASE 7|FINAL GUARDRAILS' },

  'fn-cog-turbo-allround':  { id: 'TURBO_ALLROUND',  archetype: 'ALL-ROUND',       tier: 'TURBO', label: 'Turbo · All-Round',       phases: 'STAGE 1|STAGE 2|STAGE 3|STAGE 4' },
  'fn-cog-turbo-empath':    { id: 'TURBO_EMPATH',    archetype: 'LITERARY EMPATH', tier: 'TURBO', label: 'Turbo · Literary Empath', phases: 'STAGE 1|STAGE 2|STAGE 3|STAGE 4' },
  'fn-cog-turbo-dialectic': { id: 'TURBO_DIALECTIC', archetype: 'DIALECTIC',       tier: 'TURBO', label: 'Turbo · Dialectic',       phases: 'STAGE 1|STAGE 2|STAGE 3|STAGE 4' },
  'fn-cog-turbo-architect': { id: 'TURBO_ARCHITECT', archetype: 'WORLD ARCHITECT', tier: 'TURBO', label: 'Turbo · World Architect', phases: 'STAGE 1|STAGE 2|STAGE 3|STAGE 4' },
};

export const OS_DEFAULT_TAGS = new Set([
  'WEAR', 'BAG_UI', 'SOCIAL', 'REV', 'BANK', 'REL_WEB', 'REL_CARD', 'RECAP',
]);

export const TAG_META = {
  LOC:      { name: 'สถานที่ & เวลา',     cat: 'ฉาก',        gadget: false },
  LOCS:     { name: 'สถานที่ (กระชับ)',   cat: 'ฉาก',        gadget: false },
  MOVE:     { name: 'ย้ายฉาก / เวลาผ่าน', cat: 'ฉาก',        gadget: false },
  MIND_W:   { name: 'กระซิบในใจ',         cat: 'จิตใจ',      gadget: false },
  MIND_M:   { name: 'หน้ากากหลุด',        cat: 'จิตใจ',      gadget: false },
  MIND_F:   { name: 'โยงเหตุผล',          cat: 'จิตใจ',      gadget: false },
  MIND_C:   { name: 'คณะกรรมการในใจ',     cat: 'จิตใจ',      gadget: false },
  MIND_T:   { name: 'พิมพ์แล้วลบ',        cat: 'จิตใจ',      gadget: false },
  NEWS:     { name: 'ข่าวโลก / พาดหัว',   cat: 'สื่อ',       gadget: false },
  GC:       { name: 'แชทกลุ่มลับ',        cat: 'สื่อ',       gadget: false },
  SOCIAL:   { name: 'โพสต์โซเชียล',       cat: 'สื่อ',       gadget: false },
  REV:      { name: 'รีวิว / คอมเมนต์',   cat: 'สื่อ',       gadget: false },
  BANK:     { name: 'สลิปธนาคาร',         cat: 'สื่อ',       gadget: false },
  WEAR:     { name: 'สแกนเครื่องแต่งกาย', cat: 'ตัวละคร',    gadget: true  },
  EDIT:     { name: 'ฟิล์มตัดต่อ',        cat: 'สื่อ',       gadget: false },
  CUT:      { name: 'Cutaway ฉากแทรก',    cat: 'ฉาก',        gadget: false },
  LIVE:     { name: 'ห้องไลฟ์สด',         cat: 'ห้องผู้ชม',  gadget: false },
  WP:       { name: 'คอมเมนต์ Wattpad',   cat: 'ห้องผู้ชม',  gadget: false },
  PT:       { name: 'กระทู้ Pantip',      cat: 'ห้องผู้ชม',  gadget: false },
  BAG_UI:   { name: 'กระเป๋าไอเทม',       cat: 'Gadget',     gadget: true  },
  REL_WEB:  { name: 'ผังความสัมพันธ์',    cat: 'Gadget',     gadget: true  },
  REL_CARD: { name: 'การ์ดความสัมพันธ์',  cat: 'Gadget',     gadget: true  },
  RECAP:    { name: 'สรุปเนื้อเรื่อง',    cat: 'Gadget',     gadget: true  },
};

export const GADGET_PROMPTS = {
  BAG_UI:   'สแกนกระเป๋าและไอเทมสำคัญของตัวละครในฉากตอนนี้ แล้วแสดงด้วยแท็ก [BAG_UI|...] ท้ายคำตอบ',
  REL_WEB:  'สรุปแผนผังความสัมพันธ์ระหว่างตัวละครหลักทั้งหมดตอนนี้ด้วยแท็ก [REL_WEB|...]',
  REL_CARD: 'แสดงการ์ดสถานะความสัมพันธ์ล่าสุดระหว่างตัวละครหลักด้วยแท็ก [REL_CARD|...]',
  WEAR:     'สแกนเครื่องแต่งกายและรายละเอียดชุดของตัวละครในฉากตอนนี้ด้วยแท็ก [WEAR|...]',
  RECAP:    'สรุปเหตุการณ์สำคัญที่ผ่านมาและปมที่ค้างอยู่ด้วยแท็ก [RECAP|...]',
};

// Built-in Prisma Luminary v18.7 Prompt UUID map & 14 Sets (100% preserved)
const U = {
  INIT: '5adb668b-88fc-401c-8b99-717a74525c5c',
  M_STD: '67301129-1b08-4a86-a0ed-4129ea05a714',
  M_RPG: '6ded5ba9-c6ae-45d9-bb0c-95c203631dc2',
  DIALECTIC: '934a52b3-420b-4282-8ac8-3882ede20826',
  ARCH: '95bfe8f1-aaf6-4f50-8047-74ed7f4a8e40',
  TIME: 'ddbba6da-86a2-45e9-b4b9-fb1d7e360769',
  ANCHOR: '8b38ddd8-dfb9-486a-bb3d-f8c1488a67b2',
  P_RAPID: 'e8dd9e02-1511-4fc5-beb2-8ee15125353b',
  P_STD: '0f8f1789-299b-4bb9-8ff5-40207ec117b6',
  P_EPIC: 'a7769578-8fac-46d2-8660-afd0635ce316',
  P_DYN: 'deef163c-a460-4b24-b641-af850c8eb8dd',
  S_ETHER: 'e94b0387-f192-4674-af71-c0baad4f9cb2',
  ECHO: 'd880a616-7991-4fef-8cbc-40d12e2d65f0',
  FATAL: '9b76caf1-cb67-4eb3-9bb2-38494586cb99',
  PROPS: 'a63a3bc6-4c5a-4687-88e9-c14610c979e4',
  GAZE: 'f623febd-721b-4542-82fe-65ab9ff08a61',
  SONIC: 'a3052659-5db2-4c7f-bce0-8c457ac6d5ed',
  ARCHE: '9800f5f1-4535-4734-ac8b-656a1884c233',
  SP_POWER: 'e6865d16-0df2-4a27-8b31-2c3669ee2944',
  WL_EVENT: '1a61d8f6-c355-48af-8b87-bbce16c5b5e2',
  WL_SEASON: '115ccbc7-3e82-4905-98f8-edbb9c77f47d',
  UI_ENGINE: '9604605b-7b50-4f86-b34b-1b7f8c55adc4',
};

const SET_CORE = [U.INIT, 'fn-core-supreme', 'fn-core-seal-short'];
const SET_FORMAT = ['fn-format-markdown', 'fn-format-length', 'fn-format-indent'];
const SET_WORLD = ['fn-world-living', 'fn-world-lore', U.WL_EVENT, U.WL_SEASON];
const SET_UI = [U.UI_ENGINE, 'pl-mod-ui_comms', 'pl-mod-ui_docs', 'pl-mod-ui_game', 'pl-mod-ui_amb', 'pl-mod-mixer'];
const SET_SCENE = ['pl-mod-tag_plain', 'pl-mod-tag_move'];

export const BUILTIN_SETS = [
  {
    id: 'b-soft', kind: 'full', icon: '🌸', name: 'ละมุนนิยาย สำหรับสาวๆ',
    vibe: 'นวลเนียน อ่อนโยน เน้นอารมณ์และรายละเอียดความรู้สึกแบบ Female Gaze จังหวะช้าให้ซึมซับ ฉากหวานเร่าแบบ elegant',
    on: [...SET_CORE, U.M_STD, 'fn-style-ethereal-romance', 'fn-cog-empath-thinker', 'fn-cog-agency', U.TIME, U.ANCHOR, ...SET_FORMAT, U.P_EPIC, 'fn-style-poetic', U.ECHO, U.PROPS, U.GAZE, U.SONIC, 'fn-nsfw-direct', U.ARCHE, 'fn-nsfw-elegant', 'fn-spice-messy', 'fn-spice-edging', 'fn-intimacy-mixer', 'fn-romance-slowburn', ...SET_WORLD, ...SET_SCENE, 'pl-mod-mind_w', 'pl-mod-mind_f', 'pl-mod-mind_mid', ...SET_UI, 'pl-mod-social', 'pl-mod-wear', 'pl-mod-edit', 'pl-mod-media_mid', 'pl-mod-room_wp', 'pl-mod-room_pt', 'pl-mod-skin', 'pl-mod-tone_warm', 'pl-mod-chat_lo', 'pl-mod-roster'],
  },
  {
    id: 'b-dark', kind: 'full', icon: '🖤', name: 'Dark Romance เข้มข้น',
    vibe: 'ดิบ เข้ม หวงแหนหลงใหล จิตวิทยาตัวละครคม ความสัมพันธ์ตึงเครียดแต่ดึงดูด ฉากรุนแรงเต็มอารมณ์',
    on: [...SET_CORE, U.M_STD, 'fn-style-visceral-tension', U.DIALECTIC, 'fn-cog-psych', 'fn-cog-agency', U.TIME, U.ANCHOR, ...SET_FORMAT, U.P_DYN, 'fn-style-psych', U.FATAL, U.PROPS, U.GAZE, U.SONIC, 'fn-shield-raw', U.ARCHE, 'fn-nsfw-explicit', 'fn-nsfw-dark', U.SP_POWER, 'fn-spice-marking', 'fn-spice-risk', 'fn-intimacy-mixer', 'fn-romance-primal', ...SET_WORLD, ...SET_SCENE, 'pl-mod-mind_m', 'pl-mod-mind_c', 'pl-mod-mind_mid', ...SET_UI, 'pl-mod-social', 'pl-mod-wear', 'pl-mod-edit', 'pl-mod-gc', 'pl-mod-media_mid', 'pl-mod-room_live', 'pl-mod-room_pt', 'pl-mod-skin', 'pl-mod-tone_drama', 'pl-mod-chat_mid', 'pl-mod-roster'],
  },
  {
    id: 'b-rpg', kind: 'full', icon: '⚔️', name: 'RPG ผจญภัย (Game Master)',
    vibe: 'โลกมีชีวิต เหตุการณ์และการตัดสินใจเป็นแกนหลัก มีระบบเกม/HUD พร้อม โทนภาพยนตร์',
    on: [...SET_CORE, U.M_RPG, 'fn-style-dynamic-alchemist', U.ARCH, 'fn-cog-agency', U.TIME, U.ANCHOR, ...SET_FORMAT, U.P_STD, 'fn-style-cine', U.PROPS, U.GAZE, U.SONIC, 'fn-shield-adaptive', U.ARCHE, 'fn-nsfw-hybrid', 'fn-intimacy-mixer', 'fn-romance-auto', ...SET_WORLD, ...SET_SCENE, 'pl-mod-mind_w', 'pl-mod-mind_mid', ...SET_UI, 'pl-mod-news', 'pl-mod-rev', 'pl-mod-bank', 'pl-mod-wear', 'pl-mod-media_mid'],
  },
  {
    id: 'b-lite', kind: 'full', icon: '⚡', name: 'ประหยัดโทเคน (Lite)',
    vibe: 'เบา คิดไว ตอบลื่น เหมาะเล่นยาวๆ หรือโมเดลที่คิดช้า เปิดเฉพาะของจำเป็น',
    on: [...SET_CORE, U.M_STD, 'fn-style-dynamic-alchemist', 'fn-cog-lite-allround', 'fn-cog-agency', ...SET_FORMAT, U.P_DYN, 'fn-style-dynamic', 'fn-shield-adaptive', U.ARCHE, 'fn-nsfw-hybrid', 'fn-intimacy-mixer', 'fn-romance-auto', 'fn-world-living', 'fn-world-lore', 'pl-mod-tag_lite', U.UI_ENGINE, 'pl-mod-mixer', 'pl-mod-media_lo'],
  },
  { id: 'p-hot',    kind: 'partial', icon: '❤️‍🔥', name: 'ความรักเร่าร้อน',           vibe: 'แรงดึงดูดพุ่ง จังหวะยั่วเร้า เร่งขึ้นเรื่อยๆ', on: ['fn-shield-adaptive', 'fn-nsfw-hybrid', 'fn-spice-edging', 'fn-spice-marking', 'fn-romance-magnetic'] },
  { id: 'p-gentle', kind: 'partial', icon: '🌷',  name: 'โรแมนติกอ่อนโยน',            vibe: 'ใส่ใจ ปกป้อง ช้า นุ่ม มี aftercare', on: ['fn-nsfw-direct', 'fn-nsfw-elegant', 'fn-spice-messy', 'fn-romance-gentle'] },
  { id: 'p-dark',   kind: 'partial', icon: '🖤',  name: 'Dark & Obsessive',            vibe: 'หลงใหลจนบิดเบี้ยว อำนาจ ขอบเขตที่ถูกข้าม', on: ['fn-shield-raw', 'fn-nsfw-dark', 'fn-nsfw-explicit', U.SP_POWER, 'fn-spice-risk', 'fn-romance-primal'] },
  { id: 'p-empath', kind: 'partial', icon: '🧠',  name: 'Thinker เอนอารมณ์ (Full)',    vibe: 'คิดละเอียดเน้นอารมณ์แบบ Female Gaze (ปิด Psych ให้)', on: ['fn-cog-empath-thinker'], off: ['fn-cog-psych'] },
  { id: 'p-lite',   kind: 'partial', icon: '⚡',  name: 'Thinker ประหยัด (Lite)',      vibe: 'คิดเร็ว ประหยัดโทเคน แต่ยังเอนอารมณ์', on: ['fn-cog-lite-empath'] },
  { id: 'p-cine',   kind: 'partial', icon: '🎬',  name: 'Cinematic ภาพยนตร์',          vibe: 'เน้นภาพ มุมกล้อง เสียง จังหวะมาตรฐานบท', on: ['fn-style-cine', U.P_STD, U.GAZE, U.SONIC] },
  { id: 'p-melan',  kind: 'partial', icon: '🌙',  name: 'เศร้าหน่วงเสน่หา',           vibe: 'หวานปนขม โหยหา ความทรงจำเมื่อวาน', on: ['fn-style-bittersweet-melancholy', U.S_ETHER, 'fn-romance-tragic', U.ECHO] },
  { id: 'p-social', kind: 'partial', icon: '📱',  name: 'โลกโซเชียลครบ',               vibe: 'ข่าว กลุ่มแชทลับ โซเชียล รีวิว สลิป ห้องผู้ชม ครบทุกแนว', on: ['pl-mod-news', 'pl-mod-gc', 'pl-mod-social', 'pl-mod-rev', 'pl-mod-bank', 'pl-mod-room_live', 'pl-mod-room_wp', 'pl-mod-room_pt', 'pl-mod-skin', 'pl-mod-roster', 'pl-mod-media_mid', 'pl-mod-chat_mid'] },
  { id: 'p-uilite', kind: 'partial', icon: '🧍',  name: 'UI เบาๆ (WEAR · EDIT)',      vibe: 'ปิดโซเชียลและห้องผู้ชมทั้งหมด เหลือแค่สแกนชุดกับฟิล์มยั้งใจ', on: ['pl-mod-wear', 'pl-mod-edit'], off: ['pl-mod-news', 'pl-mod-gc', 'pl-mod-social', 'pl-mod-rev', 'pl-mod-bank', 'pl-mod-room_live', 'pl-mod-room_wp', 'pl-mod-room_pt', 'pl-mod-cut'] },
  { id: 'p-mind',   kind: 'partial', icon: '💭',  name: 'ความคิดในใจเต็มระบบ',         vibe: 'เห็นใจตัวละครบ่อย ทั้งหน้ากากหลุด คณะกรรมการ พิมพ์แล้วลบ', on: ['pl-mod-mind_m', 'pl-mod-mind_c', 'pl-mod-mind_t', 'pl-mod-mind_hi'] },
];

export const DEFAULT_CONFIG = {
  theme: 'obsidian',
  style: 'editorial',
  appearance: {
    fontId: 'ibm',         // 'ibm' | 'anuphan' | 'prompt' | 'sarabun' | 'kanit' | 'serif' | 'system'
    customFont: '',        // optional user-installed font family name
    customAccent: '',      // '' = use theme default, or hex '#rrggbb'
    radiusPx: null,        // null = style default, or 0..26
    fontScale: 100,        // 85..115 (%)
    glassBlur: 24,         // 0..36 (px)
    syncCards: true,       // sync active theme/accent into Native RP cards
    performanceLite: false,// true = disable shadows, blur & animations for low-spec mobile
  },
  dock: {
    mode: 'both',       // 'floating' | 'toolbar' | 'both' (always available in ST Extensions Menu + Dock)
    sizePx: 42,         // 10..64 (px) free-slide size (micro 10px supported!)
    opacity: 92,        // 15..100 (%) idle opacity
    look: 'solid',      // 'solid' | 'glass' | 'ring' | 'minimal'
    shape: 'squircle',  // 'squircle' | 'circle' | 'pill'
    icon: 'prism',      // 'prism' | 'star' | 'moon' | 'spark' | 'orb'
    edgeTuck: true,     // magnetically tuck half-way into screen edge when idle
    locked: false,      // lock position to prevent accidental dragging
    side: 'right',      // 'left' | 'right'
    yPct: 46,
  },
  routing: {
    preset: 'hybrid', // 'hybrid' | 'allos' | 'allchat'
    nativeRenderer: false, // Safe zero-collision default in real ST; enable 1-tap in Routing tab
    promptSlimmer: true,
    promptKeepDepth: 2,
    mods: {},
  },
  library: {
    maxPerTag: 40,
    backfillDepth: 30,
  },
  engine: {
    mode: 'H',          // 'A' (Tag Sync) | 'H' (Hybrid: Normal A + OS Manual Dedicated Lane) | 'B' (Full Background API)
    provider: 'st_raw', // 'st_raw' | 'st_profile' | 'custom'
    profileName: '',
    endpoint: '',
    model: '',
    cachedModels: [],
    hybrid: {
      gadgets: true,
      continuity: true,
      tools: true,
    },
    cadence: 1,         // run Mode B every N turns
    autoGuard: true,
  },
  cognition: {
    on: true,
    mode: 'smart',           // 'strict' | 'smart' | 'observe'
    proxySafe: true,         // Depth-0 role:user Mechanical Seal + suppress broken assistant_prefill
    tagAlias: false,         // Transparent <prisma_plan> alias for proxies that strip *cot*/*think*
    conciseFragments: true,  // Prevent drafting Thai prose inside CoT
    freshTurn: true,         // Measured <fresh_turn> anti-repetition guard (JS-only, 0 API cost)
    thaiLint: true,
    silentHeal: true,
    autoRetry: false,
    retryMax: 1,
    islandToast: 'all',      // 'all' | 'warn_only' | 'dock_only' | 'off'
    drawer: {
      enabled: true,
      label: 'Prisma Mind',
      maxh: 52,
      defaultOpen: false,
    },
  },
  continuity: {
    on: true,
    inject: true,
    dailyOutfitDecay: true,   // Unpinned outfits expire cleanly across days
    sceneTransientClear: true,// Clear pose/held/placed on location change
    slotConflictResolve: true,// Prevent held + removed contradiction
    eraGuard: true,           // 1-line era anchor to stop anachronisms
    autoBootstrap: true,      // Auto-scan Chat + Card + Lorebook for start date
    yearFmt: 'auto',          // 'auto' | 'ce' | 'be'
    rejectBack: true,
    events: 12,
    plans: 6,
  },
  director: {
    on: true,
    stagnationThreshold: 3,
  },
  sets: {
    custom: [],
  },
};
