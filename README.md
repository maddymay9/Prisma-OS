# PRISMA OS v3.0 — SillyTavern Native Extension

**Zero-Build Pure ES Modules** SillyTavern Third-Party Extension สำหรับพรีเซ็ต **PRISMA LUMINARY** — แปลงจาก Tavern Helper Script สู่ Extension เต็มระบบที่เบากว่า เร็วกว่า ลื่นไหลบนมือถือ และฉลาดขึ้นทุกมิติโดยไม่แก้ไขพรอมต์ Thinker ต้นฉบับทั้ง 12 ตัว

## การติดตั้งบน SillyTavern
1. เปิด SillyTavern → ไปที่แท็บ **Extensions** (ไอคอนกล่องสี่เหลี่ยม)
2. กด **Install Extension**
3. วาง URL ของ GitHub Repository นี้ แล้วกด Install
4. รีเฟรชหน้าเว็บ — ปุ่ม **PRISMA OS** ลอยทางขวาจะปรากฏพร้อมใช้งานทันที (ไม่ต้อง Build ใดๆ)

## ความสามารถหลักใน v3.0
- **Preset Hub & 14 Built-in Sets**: คงโครงสร้างการจัดหมวดหมู่แบบ `╭` หัวข้อใหญ่, `୨୧` กลุ่มย่อย, `┄` คำอธิบาย, Exclusive Radio Guard และ Atomic Diff Preview พร้อมปุ่ม Undo
- **Smart Cognition v2 (Non-Destructive Runtime Layer)**: หุ้ม Thinker ทั้ง 12 ตัว (`ALL-ROUND`, `LITERARY EMPATH`, `DIALECTIC`, `WORLD ARCHITECT` × `FULL / LITE / TURBO`) ตอนส่งออกด้วย **Proxy-Safe Depth-0 Mechanical Seal**, **Transparent Tag Alias (`<prisma_plan>`)**, **Concise Fragment Mode**, **Measured `<fresh_turn>`**, และ **Smart Tag Recovery v2** (ไม่กลืนเนื้อเรื่องไทย)
- **Continuity v2**: 3-Layer Auto-Anchor Timeline (สแกน Chat + Character Card + Lorebook + 1-Click AI Inference), แปลง ค.ศ. ↔ พ.ศ. + Era Guard, **Daily Outfit Decay** + ปุ่ม **📌 ล็อกชุด**, Scene-Change Transient Clear และ Slot Exclusivity Resolver
- **Native Card Renderer + Depth Prompt Slimmer**: เรนเดอร์การ์ดทั้ง 23 แท็กด้วย CSS ร่วมชุดเดียว ไร้ `<iframe>` ซิงก์ตาม 7 ธีม × 4 สไตล์ พร้อมปุ่มอินเทอร์แอคทีฟใน `[BAG_UI]` และโพลโหวตใน `[LIVE]`
- **Scene Director**: ตัววัดความนิ่งของฉาก + ปุ่ม One-Shot Quick-Steer ที่ล้างตัวเองอัตโนมัติหลังครบ 1 ตา

## โครงสร้างไฟล์
- `manifest.json`, `index.js`, `style.css` — จุดเข้าหลักของ SillyTavern Extension
- `styles/` — `tokens.css` (7 ธีม × 4 สไตล์), `shell.css`, `cards.css`
- `modules/core/` — `constants.js`, `utils.js`, `st-bridge.js`
- `modules/engines/` — `preset-hub.js`, `cognition.js`, `continuity.js`, `dual-engine.js`, `director.js`
- `modules/renderers/` — `parser.js`, `native-renderer.js`
- `modules/ui/` — `shell.js` และ 9 แท็บใน `tabs/`
- `docs/` — `ARCHITECTURE.md`, `GDD.md`, `CHANGELOG.md`
