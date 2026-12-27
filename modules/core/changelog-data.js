/**
 * PRISMA OS — Separated Update Logs (PRISMA OS Extension vs PRISMA LUMINARY Preset)
 * Shown in the Version & Update Log modal (clickable from header badge & Settings tab).
 */

export const OS_RELEASE_DATE = '27 ธ.ค. 2026';
export const RECOMMENDED_PRESET_VERSION = 'v18.8 Clean';

export const OS_CHANGELOG = [
  {
    version: '3.2.0',
    date: '27 ธ.ค. 2026',
    tag: 'ล่าสุด',
    title: 'Real ⚡S Continuity Parser, Turn Audit Report, 1-Click Auto Preset Switcher & Rock-Solid Floating Dock',
    items: [
      { kind: 'fix', text: 'แก้ปุ่มลอยกดไม่เปิด (กันคลิกทะลุไปโดนฉากหลัง <dialog> ปิดเองทันที) และแก้ปุ่มลอยดีดกลับมุมขวาบนเมื่อดูดขอบจอ (บันทึกพิกัดล่าสุดแม้ Android Chrome ส่ง pointercancel)' },
      { kind: 'fix', text: 'แก้แท็บ Continuity ไม่แสดงชุด/สภาพตัวละครจาก ⚡S: รองรับไวยากรณ์จริงของ PRISMA LUMINARY (@ วันที่ | สถานที่ | cast:, # ชื่อ | ใส่: | ถอด: | ท่า: | ที่: | ถือ: | กาย:, +, >, ~) และ Ledger ⚡L ครบ 100%' },
      { kind: 'fix', text: 'อัปเกรด AI วิเคราะห์วันเริ่มเรื่องให้อ่านแชทจริง (ต้นเรื่อง + Ledger ⚡L/⚡S + Time-Skip ในเนื้อเรื่องเช่น วันรุ่งขึ้น / สามสัปดาห์ต่อมา + ท้ายแชท) ไม่เดามั่วอีกต่อไป' },
      { kind: 'new', text: 'แจ้งเตือนผลตรวจครบ/ขาดทุกเทิร์นผ่าน Dynamic Island + รายงาน Turn Audit Log ภาพรวมทุกเทิร์นพร้อมปุ่มสแกนแชทย้อนหลังในแท็บ Cognition' },
      { kind: 'new', text: 'ระบบตรวจจับพรีเซ็ตเก่ากว่า v18.8 Clean อัตโนมัติ พร้อมปุ่มอัปเดตและสลับพรีเซ็ตให้ใน SillyTavern ทันทีใน 1 คลิก (ไม่ต้องโหลดไฟล์ไปนำเข้าเอง)' },
    ],
  },
  {
    version: '3.1.0',
    date: '27 ธ.ค. 2026',
    tag: 'รุ่นก่อนหน้า',
    title: 'Hybrid Dedicated Lane, Font Studio, Zero-OOM Termux Engine & Editorial Preset Hub',
    items: [
      { kind: 'fix', text: 'แก้ค้างและกัน Termux เด้งหลุด (OOM): เปลี่ยนการบันทึกพรีเซ็ตเป็น in-place + debounce 1.2s (ไม่โคลน JSON 1.2MB ซ้ำ), ล้าง DOM ในหน้าต่างทันทีเมื่อปิด OS และไม่สั่ง re-render ทั้งหน้าเวลาสลับสวิตช์' },
      { kind: 'fix', text: 'คัดแยกเส้นคั่นตกแต่ง (0 chars) ออกจากหมวดโครงหลัก และยุบหมวดว่างไม่ให้แสดงซ้ำ' },
      { kind: 'new', text: 'โหมดผสม Hybrid (Mode H) ใน Engine/API: แชทปกติ 0 API เพิ่ม แต่กดเรียก Gadget หรือสแกนวันเริ่มต้นเรื่องผ่าน OS จะวิ่งเลนพิเศษอัตโนมัติ พร้อม Sync Models, Test Connection และเลือก ST Connection Profile ได้โดยตรง' },
      { kind: 'new', text: 'สตูดิโอฟอนต์ (7 เซ็ตฟอนต์ไทย-อังกฤษคัดสรร + ฟอนต์กำหนดเอง) โหลดเฉพาะฟอนต์ที่เลือกไม่กินแรม' },
      { kind: 'new', text: 'ปุ่มลอยปรับเล็กสุดได้ถึง 10px (พร้อมพื้นที่แตะล่องหนบนมือถือไม่พลาดเป้า) และระบบ Update Log แยกเวอร์ชัน OS กับ Preset' },
      { kind: 'ui',  text: 'ออกแบบหน้า Preset Hub ใหม่ให้โปร่งตา ตัดโค้ด {{//}} และ UUID รกตาออก เหลือเฉพาะชื่อสวยๆ กับป้ายสรุปสั้นๆ' },
    ],
  },
  {
    version: '3.0.7',
    date: '26 ธ.ค. 2026',
    tag: 'เสถียรภาพ',
    title: 'SillyCore Top-Layer <dialog>, jQuery Boot & Lazy-Collapsed Preset Hub',
    items: [
      { kind: 'fix', text: 'ย้ายหน้าต่างหลักเป็น Native Top-Layer <dialog>.showModal() กันธีม ST บังและเปิดติดชัวร์ทุกเครื่อง' },
      { kind: 'fix', text: 'เพิ่มปุ่มเรียก PRISMA OS ในเมนูส่วนขยาย SillyTavern (🧩 Extensions) คู่กับปุ่มลอย และพับหมวด Preset Hub เป็นค่าเริ่มต้น' },
    ],
  },
  {
    version: '3.0.6',
    date: '26 ธ.ค. 2026',
    tag: 'ประสิทธิภาพ',
    title: 'Performance Lite Mode & Clean Chat Composer',
    items: [
      { kind: 'new', text: 'เพิ่มสวิตช์ Performance Lite ปิดเงา เบลอ และแอนิเมชันทั้งหมดใน 1 คลิกสำหรับมือถือสเปกประหยัด' },
      { kind: 'ui',  text: 'ลบแถบคำสั่งด่วนเหนือช่องพิมพ์แชทเพื่อให้พื้นที่พิมพ์แชทของ ST โล่งสบายตา' },
    ],
  },
  {
    version: '3.0.4',
    date: '26 ธ.ค. 2026',
    tag: 'พรีเซ็ต',
    title: 'Clean Preset v18.8 Migrator & Dual Card Renderer',
    items: [
      { kind: 'new', text: 'เครื่องมืออัปเกรดไฟล์พรีเซ็ตเป็น v18.8 Clean (ถอด Tavern Helper เก่า + ล้าง API Key 100%) และปุ่มสลับโหมดการ์ดใหม่ / Regex เดิมใน 1 แตะ' },
    ],
  },
];

export const PRESET_CHANGELOG = [
  {
    version: 'v18.8 Clean / NativeOnly',
    date: '26 ธ.ค. 2026',
    tag: 'แนะนำ',
    title: 'PRISMA LUMINARY v18.8 — Proxy-Safe & Zero Legacy Scripts',
    items: [
      { kind: 'fix', text: 'ถอดสคริปต์ Tavern Helper เก่าขนาด 212 KB และล้าง API Key ที่แฝงอยู่ออกสะอาด 100%' },
      { kind: 'fix', text: 'ล้าง assistant_prefill (<prisma_cot>) และอัปเกรด Final Output Contract เป็น Depth-0 role: user กันพร็อกซีกลืนแท็กและกินนิยาย' },
      { kind: 'fix', text: 'แก้ fn-core-jailbreak จาก role assistant เป็น system และซิงก์สถานะ enabled ของทั้ง 23 โมดูลให้ตรงกับ prompt_order' },
      { kind: 'new', text: 'มีให้เลือก 2 เวอร์ชัน: Clean (เก็บ Regex เดิมครบ 50 ตัว สลับใช้ได้ทั้ง 2 โหมด) และ NativeOnly (ปิด Regex การ์ด 32 ตัวล่วงหน้าเพื่อความเบาสุด)' },
    ],
  },
  {
    version: 'v18.7',
    date: '20 ธ.ค. 2026',
    tag: 'รุ่นก่อนหน้า',
    title: 'PRISMA LUMINARY v18.7 — 12 Thinkers & Full Regex Suite',
    items: [
      { kind: 'ui', text: 'โครงสร้างพรีเซ็ตต้นฉบับครบ 12 Thinkers (Full / Lite / Turbo × 4 สาย) + 50 Regex + แท็ก UI 23 แบบ (ยังมีสคริปต์ Tavern Helper เก่าและ prefill แฝงอยู่ แนะนำอัปเกรดเป็น v18.8 Clean)' },
    ],
  },
];

/**
 * Parse detected preset version string from active preset name (e.g. "PRISMA_LUMINARY_v18_7" -> "v18.7")
 */
export function detectPresetVersion(presetName = '') {
  const m = /v(\d+)[._](\d+)(?:[._](\d+))?/i.exec(String(presetName || ''));
  if (!m) return { raw: presetName || 'ไม่พบพรีเซ็ต', ver: 'ไม่ระบุเวอร์ชัน', isLatest: false };
  const ver = `v${m[1]}.${m[2]}${m[3] ? `.${m[3]}` : ''}`;
  const isClean = /clean|nativeonly/i.test(presetName);
  const major = parseInt(m[1], 10);
  const minor = parseInt(m[2], 10);
  const isLatest = major > 18 || (major === 18 && minor >= 8);
  return {
    raw: presetName,
    ver: isClean ? `${ver} Clean` : ver,
    isLatest,
  };
}
