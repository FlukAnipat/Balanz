# Balanz

เว็บบันทึกอาหารภาษาไทย เน้น “กินไปเท่าไหร่ เหลือหรือเกินเป้าอะไรบ้าง” รองรับ PC และมือถือ ธีมน้ำเงินอมม่วง + เทา มี Light / Dark / ตามเครื่อง

## เริ่มใช้งานเอง

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 ไม่ต้องตั้ง Supabase หรือ Vercel และไม่ต้องใช้ API key สำหรับการบันทึกพื้นฐาน

```bash
npm run build
npm start
```

## มีอะไรบ้าง

- หน้าวันนี้: กินแล้ว / เป้าต่อวัน / เหลือหรือเกิน พร้อมรายการอาหารแยกมื้อ
- ตั้งเป้าลดน้ำหนัก ลีน รักษาน้ำหนัก หรือเพิ่มกล้ามเนื้อ สูตร Mifflin–St Jeor
- ลีนใช้ deficit ประมาณ 200 kcal และโปรตีน 2 g/kg; ลดน้ำหนักประมาณ 300 kcal
- ไม่ลดเป้าถ้า BMI ต่ำกว่า 18.5; มี floor เทียบ BMR และ 1,200/1,500 kcal (ไม่ใช่การรับรองความปลอดภัยเฉพาะบุคคล)
- บันทึกอาหารไทยเริ่มต้น 12 เมนู ปรับเสิร์ฟ ลบรายการ น้ำดื่ม กิจกรรม MET และน้ำหนัก EWMA
- มือถือมีเมนูล่าง: วันนี้ / อาหาร / กล้อง / สถิติ / เพิ่มเติม ปุ่มขวาสุดเปิด drawer ทางขวา
- บันทึกและจดจำธีม รองรับ `prefers-color-scheme` และ reduced motion
- ข้อมูลเวอร์ชันเก่ายังอ่านจาก `balanz-v1` พร้อมเพิ่มฟิลด์ข้อมูลการเดิน
- Web manifest + service worker เก็บ shell/static assets เพื่อใช้ออฟไลน์หลังติดตั้ง cache สำเร็จ การติดตั้งขึ้นกับเบราว์เซอร์ ต้อง HTTPS หรือ localhost

## กล้องและ AI (เลือกเปิดภายหลังได้)

กล้อง/เลือกภาพทำงานโดยไม่ใช้ API key แต่ **การรู้จำอาหารอัตโนมัติจำเป็นต้องเชื่อมผู้ให้บริการ AI** ไม่แสดงผลจำลองว่าเป็นผลจริง

1. คัดลอก `.env.example` เป็น `.env.local`
2. กรอก `GEMINI_API_KEY` และ `GEMINI_MODEL` เป็นชื่อ vision model ที่บัญชี Google ของคุณมี free quota (หากต้องการไม่เสียเงิน ใช้โครงการ free-tier ที่ไม่ได้เปิด paid billing)
3. ถ้าต้องการสำรอง กรอก `OPENROUTER_API_KEY` และใช้ `OPENROUTER_MODEL=openrouter/free` หรือโมเดลภาพที่ลงท้าย `:free` เท่านั้น
4. รีสตาร์ต Next.js เองหลังตั้งค่า หรือใส่ค่าใน Vercel Environment Variables แล้ว redeploy เลือกรูปและยินยอมก่อนกดวิเคราะห์
5. ตรวจ/แก้รายการอาหาร ปริมาณ และมื้อ ก่อนกดยืนยัน

### Gemini หลัก → OpenRouter ฟรีสำรอง

- Gemini จะเป็นหลักเสมอเมื่อมี key + model; ถ้าตั้งค่าแค่ OpenRouter จะใช้ OpenRouter เป็นหลัก โดยระบุในหน้ากล้องก่อนยินยอม
- มี checkbox ยินยอมส่งรูปให้ตัวหลัก และ **checkbox แยกสำหรับการส่งต่อ OpenRouter** ซึ่งไม่เลือกไว้ล่วงหน้า
- ใช้ตัวสำรองเฉพาะโควตาเต็ม (429), timeout/network หรือบริการล่ม (5xx/408) ไม่ส่งต่อเมื่อรูปไม่พบอาหาร, JSON ไม่ถูกต้อง, auth ผิด หรือปฏิเสธคำขอ
- จำกัดไม่เกิน 2 provider calls ต่อการวิเคราะห์ ไม่วน retry ไม่ใช้ paid model fallback
- OpenRouter ปฏิเสธ model id ที่ไม่ใช่ `openrouter/free` หรือ `provider/model:free` และส่ง `max_price` เป็น 0 ทั้ง token/image/request พร้อม `require_parameters: true`
- ตั้ง `data_collection: "deny"` ไม่ผ่อนข้อกำหนดอัตโนมัติ หากไม่มี free vision endpoint ที่ผ่านเงื่อนไขจะหยุดและให้ค้นหาอาหารเอง
- แสดง provider, model ที่ตอบกลับ และว่าใช้ตัวสำรองหรือไม่บนหน้าตรวจผล
- สถานะหน้ากล้องคือ **ตั้งค่าไว้แล้ว** ไม่ใช่การรับรองว่า provider ออนไลน์หรือมี quota อยู่
- การยกเลิก/เปลี่ยนรูปจะยกเลิก fetch และไม่รับผลเก่ามาใช้ ไม่ได้เป็นการรับรองว่าผู้ให้บริการจะหยุดประมวลผลทันที
- ไม่มีคีย์ก็ยังบันทึกอาหารด้วยมือได้

รูปถูกย่อในเครื่องเป็น JPEG ขนาดด้านยาวไม่เกิน 1,024 px ส่งผ่าน `/api/analyze` โดย API key อยู่ฝั่ง server ไม่บันทึกรูปหรือ request body ลงฐานข้อมูล/log ของแอป อย่างไรก็ตามควรตรวจนโยบาย retention ของผู้ให้บริการและ hosting ของตนเอง

AI คืนเฉพาะชื่อ เมนูที่จับคู่ จำนวนเสิร์ฟ และความมั่นใจ ไม่ใช้ตัวเลขโภชนาการที่ AI คิดเอง รายการที่จับคู่ไม่ได้ต้องเลือกเมนูเอง หรือไม่บันทึก ไม่มีการบันทึกอัตโนมัติ และฐานอาหารเริ่มต้น **ยังไม่ผ่านการตรวจสอบ** จึงยังไม่เหมาะสำหรับใช้ทางคลินิก

Google อาจมี free quota ตามบัญชี/รุ่น/ภูมิภาค แต่ไม่ได้รับประกันว่าจะฟรีเสมอ โค้ดไม่สามารถตรวจ billing tier ของ Gemini จาก key ได้ จึงต้องเลือก free project/model และไม่เปิด paid billing เอง ส่วน OpenRouter จำกัดเส้นทางและราคาเป็นศูนย์ตามข้างต้น Free quotas และโมเดลที่รองรับรูปเปลี่ยนได้ ไม่ควรรับประกัน “ไม่จำกัดตลอดไป”

บริการฟรีอาจใช้รูปเพื่อปรับปรุงบริการ ต้องอ่านนโยบายผู้ให้บริการและห้ามส่งข้อมูลอ่อนไหว โปรไฟล์สุขภาพหรือประวัติอาหารไม่ได้ถูกแนบในคำขอ AI

อ้างอิงการตั้งค่า OpenRouter:
- https://openrouter.ai/docs/guides/routing/routers/free-router
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://openrouter.ai/docs/guides/routing/provider-selection

**ก่อนเปิด AI endpoint สู่สาธารณะ:** quota ปัจจุบันเป็น global budget ใน memory ของ process (ค่าเริ่มต้น 20 การวิเคราะห์/วัน/instance และเว้น 10 วินาที; 1 การวิเคราะห์อาจเรียก 2 บริการ) รีเซ็ตได้เมื่อ process restart ไม่ใช่ quota ต่อผู้ใช้และไม่ป้องกัน abuse แบบ distributed ต้องเพิ่ม Auth, shared rate limit, body size limit ที่ proxy และ billing budget ก่อน production ตรวจ Origin เป็นการป้องกัน cross-site เบื้องต้น ไม่ใช่การยืนยันตัวตน ไม่มี API key หรือรูปถูก log โดยโค้ดแอป แต่ควรตรวจ log/retention ของ hosting แยกด้วย

## จำนวนก้าวจาก iOS / Apple Health

เว็บ/PWA **ไม่สามารถอ่าน HealthKit โดยตรง** และตอนนี้ **ยังไม่มี automatic sync** รองรับ:

- กรอกยอดก้าวรวมของวันที่เลือก
- นำเข้าไฟล์ JSON จาก iOS Shortcuts หรือแอปที่ export ตามรูปแบบนี้

```json
{
  "version": 1,
  "days": [
    { "date": "2026-12-09", "steps": 6500 }
  ]
}
```

`date` ต้องเป็นวันที่จริงใน timezone ของผู้ใช้ ไม่ใช่วันอนาคต; `steps` เป็นจำนวนเต็ม 0–100,000 รองรับ 1–366 วัน/ไฟล์ ขนาดไฟล์ไม่เกิน 500 KB ทั้งไฟล์จะตรวจให้ผ่านก่อนนำเข้า นำเข้าวันเดิมจะ **ทับยอดเดิม ไม่บวกซ้ำ**

บน iOS Shortcuts ให้ขอสิทธิ์อ่าน Steps แล้วสรุปยอดของวันเป็น JSON และบันทึกลง Files เพื่อนำเข้าผ่านหน้า “การเดินและ Apple Health” ต้องตรวจแหล่งข้อมูลไม่ให้ raw samples จาก iPhone กับ Apple Watch นับซ้ำ ไม่มี Shortcut ให้ติดตั้งอัตโนมัติใน repository นี้

การซิงก์ทุกวันโดยไม่เลือกไฟล์ต้องเพิ่ม native/Shortcut bridge → authenticated backend → ฐานข้อมูลแยกผู้ใช้ (เช่น Supabase พร้อม RLS และ PDPA consent) ต้องทราบชื่อแอป iOS และรูปแบบการส่งออกก่อนเลือกวิธีที่เหมาะสม

**ไม่บวกแคลจากก้าวหรือ MET กลับเข้าเป้าอาหาร** เพราะ TDEE activity multiplier รวมกิจกรรมแล้ว ป้องกัน double counting ไม่มีการแปลงก้าวเป็นแคลด้วยสูตรคงที่หรือปรับ TDEE อัตโนมัติโดยไม่มีข้อมูลเพียงพอ

## ความเป็นส่วนตัวและข้อจำกัด

ข้อมูลทั้งหมดเก็บใน localStorage เครื่องนี้ คนที่ใช้เบราว์เซอร์ร่วมกันอาจเห็นได้ ไม่ได้เข้ารหัส at rest และอาจหายหากล้างเบราว์เซอร์ ดาวน์โหลด JSON สำรองหรือลบข้อมูลได้จากเมนูข้อมูลและความเป็นส่วนตัว ยังไม่มีหน้ากู้คืน JSON สำรองทั้งบัญชี

แอปสำหรับผู้ใหญ่ 18 ปีขึ้นไป ไม่ใช่คำแนะนำทางการแพทย์ ผู้ตั้งครรภ์ ให้นม มีโรคประจำตัว หรือประวัติ eating disorder ควรปรึกษาผู้เชี่ยวชาญ เป้าก่อนตั้งค่าเป็นตัวอย่าง การบันทึกน้ำหนักไม่เปลี่ยนเป้าพลังงานเอง

ยังไม่มี Auth, database, barcode/OCR, verified food database, Adaptive TDEE และ automatic Apple Health sync

Google Fonts โหลดผ่านเครือข่าย มี system fallback ขณะออฟไลน์

## ตรวจโค้ดโดยไม่เปิดเซิร์ฟเวอร์

### โครงสร้าง Component / Module

```text
app/
  page.tsx                     # Next.js entry เรียก BalanzApp เท่านั้น
  api/analyze/route.ts          # ตรวจคำขอ API; ไม่รวม UI
components/
  ui/                          # Dialog, Toast ที่ใช้ซ้ำ
  layout/                      # Desktop/mobile navigation, topbar, drawer, heading
features/
  balanz/                      # ประกอบแอป, เชื่อม dialog กับ action, UI types/constants
  dashboard/                   # วันนี้, พลังงาน, แมคโคร, น้ำ, การเดิน, กิจกรรม
  food/                        # อาหาร, MealList, FoodForm, FoodCamera
  profile/                     # ฟอร์มโปรไฟล์และเป้าหมาย
  progress/                    # สถิติ, กราฟ, บันทึกน้ำหนัก
  activity/                    # ฟอร์มกิจกรรม
  steps/                       # กรอกและนำเข้าจำนวนก้าว
  privacy/                     # สำรองและลบข้อมูล
hooks/
  use-health-store.ts          # hydrate/persist localStorage และ dispatch
  use-theme.ts                 # light/dark/system
  use-dialog.ts                # focus trap, Escape, คืน focus และ scroll lock
  use-toast.ts                 # ข้อความแจ้งเตือน
lib/
  health.ts                    # โมเดลข้อมูล, สูตรโภชนาการ, ฐานอาหารเริ่มต้น
  health-store.ts              # pure reducer สำหรับ state transitions
  diary.ts                     # selectors, ผลรวม, EWMA, ข้อมูลกราฟ
  storage.ts                   # schema compatibility และ export backup
  format.ts                    # ตัวเลขและปฏิทินท้องถิ่น
  ai.ts / ai-budget.ts         # provider routing และ in-process quota (ใช้ฝั่ง server)
  steps.ts / vision.ts         # ตรวจข้อมูลนำเข้าและผล AI
tests/
  helpers/load-ts.cjs          # test loader ใช้ร่วมกัน ไม่สร้าง server
```

ฟอร์มแต่ละฟีเจอร์เป็นเจ้าของ draft state ของตัวเอง ส่งผลผ่าน callback เท่านั้น ไม่อ่าน/เขียน localStorage โดยตรง ตัวแอป dispatch action ผ่าน reducer จุดเดียว สูตร/การรวมยอดไม่ผูกกับ React และทดสอบได้แยก CSS theme และ responsive shared styles ยังอยู่ที่ `app/globals.css` โดยตั้งใจ ไม่ได้เปลี่ยนเป็น CSS Modules ในรอบนี้

```bash
npm run lint
npm test
```

Browser tests ใน `tests/e2e` อัปเดตตาม UI ใหม่แล้ว การเรียก `npm run test:e2e` จะเปิด production server ตาม Playwright config ต้อง build ก่อน (ไม่ได้จำเป็นต้องเรียกถ้าไม่ต้องการเปิดเซิร์ฟเวอร์)

`npm run build` แล้ว `npm run test:layout` ตรวจหน้า static ที่ build แล้วใน Chromium ที่ 320–1,440 px ทั้งสองธีม โดย **ไม่เปิดเซิร์ฟเวอร์และไม่เรียกเครือข่าย** ตรวจ overflow / navigation / palette เท่านั้น ไม่ใช่การทดสอบ interaction หรือความแม่นของ AI ต้องติดตั้ง Playwright Chromium ก่อนหากยังไม่มี (`npx playwright install chromium`)

## Deploy ภายหลัง

- Vercel: Import repository โดยใช้ Next.js preset การบันทึกพื้นฐานไม่ต้องใช้ environment variables
- Supabase: เพิ่ม Auth, RLS, ข้อความยินยอมข้อมูลสุขภาพ และช่องทางลบข้อมูลก่อนนำข้อมูลขึ้นคลาวด์
- ถ้าเปิด AI ให้เพิ่ม production guardrails ตามหัวข้อข้างบน ไม่ควรปล่อย key endpoint สาธารณะโดยมีเพียง in-memory quota
