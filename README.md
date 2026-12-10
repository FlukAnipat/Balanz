# Balanz

เว็บบันทึกอาหารภาษาไทย เน้น “กินไปเท่าไหร่ เหลือหรือเกินเป้าอะไรบ้าง” รองรับ PC และมือถือ ธีมน้ำเงิน + เทาสะอาด มี Light / Dark / ตามเครื่อง

## เริ่มใช้งานเอง

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 จะพบหน้าเข้าสู่ระบบ หากยังไม่ตั้ง Supabase เลือก “ลองใช้โดยไม่เข้าสู่ระบบ” ได้ ไม่ต้องใช้ API key สำหรับการบันทึกพื้นฐาน

```bash
npm run build
npm start
```

### Dev และ Build แยก cache กัน

`next.config.ts` กำหนดให้ `npm run dev` ใช้ `.next-dev` ส่วน `npm run build` / `npm start` ใช้ `.next` เพื่อไม่ให้ production build เขียนทับ webpack runtime/chunks ที่ dev server กำลังใช้ (อาจทำให้เกิด `TypeError: a[d] is not a function`)

หากมี dev server เปิดค้างไว้ก่อนเปลี่ยน config ให้กด `Ctrl+C` ใน terminal ของตัวเอง แล้วรัน `npm run dev` ใหม่ครั้งหนึ่ง ไม่จำเป็นต้องลบ localStorage, `.env` หรือข้อมูลสุขภาพ หาก error ยังอยู่หลัง restart ให้เก็บ stack trace เต็มและระบุว่าเกิดกับ `dev` หรือ `start` ไม่ควรสรุปว่า cache เป็นสาเหตุเสมอไป

## มีอะไรบ้าง

- หน้าวันนี้: กินแล้ว / เป้าต่อวัน / เหลือหรือเกิน พร้อมรายการอาหารแยกมื้อ
- UI ไม่ใช้อิโมจิ ใช้ Lucide SVG ที่ปรับสีตาม Light/Dark ผ่าน `components/icons/domain-icons.tsx` ร่วมกัน อาหาร มื้ออาหาร และกิจกรรมใช้ semantic icon names โดยไม่เปลี่ยน id หรือโภชนาการเดิม
- หน้าอาหารเป็น Food Journal แยกจาก Dashboard: แถบยอดรวมเล็ก, ค้นหาในบันทึก, กรองมื้อ, ดูแมคโครรายเมนู, แก้เสิร์ฟด้วยปุ่มดินสอ และเพิ่มเมนูที่เคยบันทึกซ้ำ 1 เสิร์ฟโดยเลือกมื้อก่อน ไม่แสดงวงแหวนใหญ่/น้ำดื่ม/กิจกรรมซ้ำ
- วงแหวนพลังงานและแมคโคร ใช้ `ProgressRing` ร่วมกัน แสดงตามยอดจริง ไม่เกิน 100% ของเส้นวง หากเกินเป้าแสดงส่วนต่างและโทนอำพันโดยไม่ใช้สีแดง
- หน้าสถิติมีปฏิทินรายเดือน เริ่มสัปดาห์วันจันทร์ ใช้ไอคอนแสดงวันที่มีอาหาร น้ำหนัก และกิจกรรม/ก้าว เลือกวันแล้วสรุป/กราฟอัปเดตตามวัน เลื่อนได้เฉพาะเดือนปัจจุบันหรืออดีต และไม่เลือกวันอนาคต รองรับปุ่มลูกศร, Home/End และ PageUp/PageDown บนคีย์บอร์ด วันว่างแปลว่าไม่มีบันทึก ไม่ใช่กิน 0 แคล
- ตั้งเป้าลดน้ำหนัก ลีน รักษาน้ำหนัก หรือเพิ่มกล้ามเนื้อ สูตร Mifflin–St Jeor
- ลีนใช้ deficit ประมาณ 200 kcal และโปรตีน 2 g/kg; ลดน้ำหนักประมาณ 300 kcal
- ไม่ลดเป้าถ้า BMI ต่ำกว่า 18.5; มี floor เทียบ BMR และ 1,200/1,500 kcal (ไม่ใช่การรับรองความปลอดภัยเฉพาะบุคคล)
- บันทึกอาหารไทยเริ่มต้น 12 เมนู ปรับเสิร์ฟ ลบรายการ น้ำดื่ม กิจกรรม MET และน้ำหนัก EWMA
- มือถือมีเมนูล่าง: วันนี้ / อาหาร / กล้อง / สถิติ / เพิ่มเติม ปุ่มเพิ่มเติมเปิด drawer **จากด้านซ้าย**
- Login / Signup / ยืนยันอีเมล / ลืมรหัสผ่าน / เปลี่ยนรหัสผ่าน / Logout ผ่าน Supabase Auth จริง พร้อมโหมดทดลองที่ไม่จำลองบัญชี
- บันทึกและจดจำธีม รองรับ `prefers-color-scheme` และ reduced motion
- ข้อมูลเวอร์ชันเก่ายังอ่านจาก `balanz-v1` พร้อมเพิ่มฟิลด์ข้อมูลการเดิน
- Web manifest + service worker เก็บ shell/static assets เพื่อใช้ออฟไลน์หลังติดตั้ง cache สำเร็จ การติดตั้งขึ้นกับเบราว์เซอร์ ต้อง HTTPS หรือ localhost

### ไอคอนติดตั้งแอป

Balanz ใช้ตัว B สีขาวผสานวงแหวนสมดุลบนพื้นน้ำเงิน มี SVG ต้นฉบับ (`public/icon.svg`, `public/icon-maskable.svg`), PNG 192/512 สำหรับ PWA, maskable สำหรับ Android, `apple-touch-icon.png` 180px สำหรับ iPhone และ favicon 32px ไม่มีอิโมจิหรือฟอนต์ภายนอกในภาพ

สร้าง PNG ใหม่จาก SVG ด้วย `npm run icons:generate` ไม่เรียกบริการภายนอก หากติดตั้งไอคอนเก่าไว้แล้ว iOS/Android อาจยัง cache ภาพเดิม ให้เปิดเว็บไซต์เวอร์ชันล่าสุดก่อน หากยังไม่เปลี่ยนให้สำรองข้อมูลแล้วนำ shortcut/แอปออกและเพิ่มลงหน้าจอหลักใหม่ การลบแอป PWA อาจลบ localStorage ของแอปด้วย

## ตั้งค่า Login ด้วย Supabase Auth

ไม่ต้องสร้างตาราง database เพื่อใช้ Auth:

1. สร้าง Supabase project แบบ Free และเปิด Email provider ใน Authentication
2. นำ **Project URL** และ **publishable key** (หรือ legacy anon key) มาเพิ่มใน `.env` / `.env.local` ของตัวเอง โดยไม่ลบ AI keys เดิม:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
# หรือใช้ NEXT_PUBLIC_SUPABASE_ANON_KEY แทน publishable key
```

3. ใน Supabase → Authentication → URL Configuration:
   - Site URL: URL หลักของคุณ เช่น `http://localhost:3000` หรือ `https://YOUR-PROJECT.vercel.app`
   - Redirect URLs: อนุญาต `http://localhost:3000/**` และ `https://YOUR-PROJECT.vercel.app/**`
   - อย่าใช้ wildcard กว้างครอบคลุมเว็บไซต์ที่คุณไม่ได้ควบคุม
4. แนะนำเปิด Confirm email ผู้ใช้ต้องเปิดลิงก์ยืนยันก่อน Login หากเปิดไว้
5. รีสตาร์ตแอปเอง หรือใส่ค่าบน Vercel แล้ว redeploy เพราะ `NEXT_PUBLIC_*` ถูกฝังตอน build
6. ทดสอบ signup → email confirmation → login → password reset → logout ด้วยบัญชีของตัวเอง

ห้ามใช้ `service_role` JWT หรือ `sb_secret_` เป็น public key โค้ดปฏิเสธ key สองชนิดนี้ใน config แต่ไม่ควรวาง secret ใน `NEXT_PUBLIC_*` ตั้งแต่แรก เพราะ Next.js ฝังค่าฝั่ง browser ระหว่าง build หากเคยทำให้หมุน key ทันที

**ประวัติสุขภาพออนไลน์:** หลังรัน migration ด้านล่าง บัญชีที่เข้าสู่ระบบจะเก็บโปรไฟล์/เป้าหมาย อาหารรวมค่าประมาณจากภาพ น้ำดื่ม น้ำหนัก กิจกรรม และจำนวนก้าวรายวันใน Supabase พร้อมสำเนาและคิวออฟไลน์แยกบัญชี ไม่อัปโหลดข้อมูล guest เข้าบัญชีเอง และยังไม่มี self-service ลบบัญชี Auth การลบประวัติในหน้า privacy ซิงก์ไปยังบัญชีเมื่อออนไลน์ ให้ผู้ดูแล Supabase ลบบัญชี Auth หากผู้ใช้ร้องขอ

### เปิดใช้ฐานข้อมูลสุขภาพ (จำเป็น)

1. เปิด Supabase โครงการเดียวกับ Auth → **SQL Editor → New query**
2. คัดลอกทั้งไฟล์ [`supabase/migrations/202612100001_health_sync.sql`](supabase/migrations/202612100001_health_sync.sql) แล้วกด **Run** หนึ่งครั้ง
3. Deploy โค้ดล่าสุดและเข้าสู่ระบบ ดูข้อความ **บันทึกออนไลน์แล้ว** ก่อนถือว่าข้อมูลส่งสำเร็จ
4. ตรวจด้วยบัญชีเดียวกันในอีกอุปกรณ์ เปิดหน้าใหม่หรือกลับมาที่แท็บเพื่อรับข้อมูลล่าสุด

ใช้ Publishable/anon key เดิม ไม่ต้องเพิ่ม secret/service_role key ในเว็บ ตาราง `health_stores` เก็บเอกสาร JSON แยก `user_id` ครอบคลุมข้อมูลทุกวันที่โมเดล Store รองรับ ตาราง `health_sync_receipts` เก็บรหัสธุรกรรมเพื่อไม่บวกน้ำซ้ำเมื่อ retry ไม่มีการเก็บรูปอาหาร

RLS อนุญาตอ่านเฉพาะบัญชีตัวเอง เขียนผ่าน RPC `save_health_store` ที่ตรวจ `auth.uid()` และ `expected_user_id` เท่านั้น ฟังก์ชันใช้ transaction lock + revision เพื่อกันการเขียนทับจากหลายเครื่อง และ receipt สำหรับ retry หลัง response หาย หากแก้ record เดียวกันชนกัน ใช้ลำดับ commit ล่าสุด ส่วนการเพิ่มน้ำเป็น increment ที่ replay บนยอดล่าสุด เอกสารจำกัด 8 MB/บัญชี ไม่ใช่ฐาน analytics แบบแยกตารางต่อรายการ

คิวแต่ละ action ถูกเขียนในเครื่องก่อนส่ง ออฟไลน์แล้วเปิดใหม่ยังรอส่งได้ ซิงก์เมื่อแก้ไข ออนไลน์อีกครั้ง โฟกัสหน้า/กลับแท็บ หรือกดลองอีกครั้ง ไม่ polling ไม่ใช่ realtime push การล้างข้อมูลเบราว์เซอร์ก่อนคิวส่งเสร็จทำให้คิวสูญหายได้ สถานะผิดพลาดไม่อ้างว่าส่งสำเร็จ

**ข้อมูลเก่า:** บัญชีที่คลาวด์ยังว่างจะเริ่มจากประวัติ localStorage ของบัญชีนั้น ไม่ใช้ข้อมูล guest ถ้ามีประวัติคลาวด์แล้วจะใช้คลาวด์เป็นหลัก ไม่ผสานข้อมูลเก่าซ้ำโดยเดาว่ารายการที่ถูกลบควรคืนกลับ ไฟล์ localStorage เก่าที่ `balanz-v1:user:USER_ID` ยังคงอยู่เป็นสำรอง ไม่ถูกเขียนทับโดย sync ใหม่ สำเนาและคิวใหม่ใช้ suffix `:cloud-v1` ควร export ประวัติก่อนอัปเกรดหากมีหลายเครื่อง

ทดสอบ `npm run test:cloud` หลัง build: เปิด Chromium แยกอุปกรณ์ด้วย production bundle และ mock Supabase ทดสอบซิงก์สองเครื่อง แยกบัญชี และคิวออฟไลน์โดยไม่เปิด server ไม่ใช่หลักฐานว่า SQL/RLS ของโครงการจริงถูกติดตั้งแล้ว ต้องตรวจใน Supabase จริงหลังรัน migration ด้วยบัญชีทดสอบสองบัญชี

การออกจากระบบยกเลิก session ในอุปกรณ์นี้ ไม่ใช่ทุกอุปกรณ์ และไม่ลบประวัติสุขภาพในเครื่อง การแยก storage key ป้องกันข้อมูลปะปนโดยไม่ตั้งใจ **ไม่ใช่การเข้ารหัสหรือการป้องกันผู้ที่เข้าถึงเครื่องโดยตรง**

เมื่อกำหนด Supabase แล้ว `/api/analyze` ต้องใช้ Bearer token และ server ตรวจ token กับ `auth.getUser()` จริง ไม่เชื่อ user id ที่ส่งจาก browser หากตั้ง Supabase ไว้ไม่ครบจะ fail closed ไม่เปิด AI ให้ anonymous

โหมดทดลองไม่จดจำสถานะ Login เมื่อรีเฟรช แต่ประวัติในเครื่องยังอยู่ ต้องกดเข้าโหมดทดลองอีกครั้ง ตั้งค่า Supabase Auth rate limits/CAPTCHA และอีเมลส่งออกให้เหมาะสมก่อนเปิด signup สู่สาธารณะ อีเมลยืนยัน/reset ของ Supabase Free มีข้อจำกัดและอาจต้องตั้ง SMTP ของตนเองสำหรับการใช้งานจริง

## กล้องและ AI (เลือกเปิดภายหลังได้)

กล้อง/เลือกภาพทำงานโดยไม่ใช้ API key แต่ **การรู้จำอาหารอัตโนมัติจำเป็นต้องเชื่อมผู้ให้บริการ AI** ไม่แสดงผลจำลองว่าเป็นผลจริง

1. คัดลอก `.env.example` เป็น `.env.local`
2. กรอก `GEMINI_API_KEY` และ `GEMINI_MODEL` เป็นชื่อ vision model ที่บัญชี Google ของคุณมี free quota (หากต้องการไม่เสียเงิน ใช้โครงการ free-tier ที่ไม่ได้เปิด paid billing)
3. ถ้าต้องการสำรอง กรอก `OPENROUTER_API_KEY` และใช้ `OPENROUTER_MODEL=openrouter/free` หรือโมเดลภาพที่ลงท้าย `:free` เท่านั้น
4. รีสตาร์ต Next.js เองหลังตั้งค่า หรือใส่ค่าใน Vercel Environment Variables แล้ว redeploy เลือกรูปและยินยอมก่อนกดวิเคราะห์
5. ตรวจ/แก้รายการอาหาร ปริมาณ และมื้อ ก่อนกดยืนยัน

หากต้องการให้ Gemini อีกรุ่นตรวจภาพซ้ำ กำหนด `GEMINI_REVIEW_MODEL` เป็น **model ID ที่รองรับภาพและมี free quota ในโครงการจริง** เช่น `gemini-3.8-flash` เมื่อบัญชีรองรับ โดยคง `GEMINI_MODEL` เป็นรุ่นหลัก ไม่ต้องใส่ทุกรุ่นในบัญชี เว้นว่างเพื่อใช้รุ่นเดียว ไม่แก้ `.env` ให้อัตโนมัติ รุ่น TTS/Embedding/เพลง/สร้างวิดีโอและรุ่นที่โควตาเป็นศูนย์ไม่เหมาะสำหรับเส้นทางนี้ ตรวจ model ID จาก [Models API](https://aistudio.google.com/api-reference/models) และความสามารถจาก [เอกสารโมเดล](https://aistudio.google.com/docs/models)

การตรวจซ้ำส่ง **ภาพต้นฉบับ** และผลรอบแรกให้ผู้ตรวจทาน ใช้ผลที่แก้ไขแล้ว ไม่เฉลี่ยเลขสองรุ่น และไม่รับประกันว่าจะถูกกว่าเสมอ ใช้สูงสุด 2 calls ต่อการวิเคราะห์: ถ้ารอบแรกต้องใช้ OpenRouter สำรองจะไม่ตรวจซ้ำเพิ่ม ถ้ารุ่นตรวจทานล้มเหลวจะแสดงคำเตือนและใช้ผลหลัก ไม่อ้างว่าผ่านการตรวจทาน โควตารุ่นตรวจทานอาจต่ำกว่ารุ่นหลักมาก และโค้ดตรวจ billing tier จาก API key ไม่ได้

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

AI คืนภาพรวมทั้งจาน รายการอาหารรวมถึงเมนูนอกฐาน สถานะว่าตรวจครบหรือไม่ คำเตือน ความมั่นใจชนิดอาหาร/ปริมาณ และประมาณน้ำหนักส่วนที่กินได้เป็นกรัม ผู้ใช้ไม่ต้องกรอกแคลอรีสำหรับผลภาพที่วิเคราะห์สำเร็จ ทุก item ใช้ 1 เสิร์ฟแทนปริมาณที่เห็นทั้งหมด แยกส่วนประกอบและคำนวณ `กรัม × kcal ต่อ 100 กรัม / 100` ฝั่งแอป ไม่ยืมแคลอรีไข่มาแทนอาหารทั้งจาน แสดงค่ากลาง ช่วงประมาณ สมมติฐาน และที่มา สารอาหารที่ไม่ประเมินยังเป็น `null` ไม่ใช่ศูนย์ ข้อมูลแคลอรีและวิธีประเมินเก็บพร้อมประวัติ ส่วนรูปไม่เก็บ

Structured output ใช้ schema แบบเรียบง่ายใน `lib/food-analysis-schema.ts` หลีกเลี่ยงขอบเขตตัวเลขและจำนวนสมาชิกของ array ซ้อนกัน เพราะ Gemini อาจปฏิเสธด้วย HTTP 400 “too many states for serving” ข้อจำกัดจำนวนรายการ ขนาดข้อความ ค่าตัวเลข และแหล่งอ้างอิงยังตรวจฝั่งแอปเสมอ ไม่ลดมาตรฐานการตรวจข้อมูลเพื่อให้ schema ผ่าน ข้อผิดพลาดผู้ให้บริการจำแนกตาม status/ประเภทโดยไม่แสดงข้อความดิบที่อาจมีข้อมูลอ่อนไหว

ค่าอ้างอิงคงที่ใน `lib/photo-nutrition.ts`: ข้าวขาวสุก 130 kcal/100g ([USDA FDC 168878](https://fdc.nal.usda.gov/food-details/168878/nutrients)), ไข่ต้ม 155 kcal/100g ([173424](https://fdc.nal.usda.gov/food-details/173424/nutrients)), น้ำมันมะกอก 884 kcal/100g ([171413](https://fdc.nal.usda.gov/food-details/171413/nutrients)); ตรวจเทียบกับตาราง [USDA-derived ingredient data](https://www.empirical.health/data/cholesterol-food-guide/example-meal-usda-per-100g.csv) ส่วนผสมอื่นใช้ความหนาแน่นพลังงาน **ที่ AI ประเมิน** และระบุว่าไม่ได้ยืนยันกับฐานข้อมูล ไม่อ้างว่าเป็นค่า USDA ระบบไม่ได้ค้นเว็บสดหรือมีฐานข้อมูลครอบคลุมทุกเมนู ตรวจ URL จากรายการที่อนุญาตเท่านั้น ไม่รับ URL ที่โมเดลสร้างเอง แม้มีค่าอ้างอิง น้ำหนักและสูตรยังเป็นการกะจากภาพ ไม่ใช่ค่าที่ชั่งจริง และช่วงประมาณไม่ใช่ช่วงความเชื่อมั่นที่ผ่านการสอบเทียบ

สามารถแก้ชื่อ แคลอรี ปริมาณ เพิ่มอาหารที่ตกหล่น และลบรายการซ้ำได้ ต้องยืนยันว่าตรวจทั้งจานแล้วก่อนบันทึก ไม่มีการบันทึกอัตโนมัติหรือรับประกันเปอร์เซ็นต์ความแม่นยำ ฐานอาหารเริ่มต้น **ยังไม่ผ่านการตรวจสอบ** จึงยังไม่เหมาะสำหรับใช้ทางคลินิก ผลภาพรวม/ความมั่นใจเป็นการรายงานของ AI ไม่ใช่หลักฐานว่าจับอาหารครบจริง

Google อาจมี free quota ตามบัญชี/รุ่น/ภูมิภาค แต่ไม่ได้รับประกันว่าจะฟรีเสมอ โค้ดไม่สามารถตรวจ billing tier ของ Gemini จาก key ได้ จึงต้องเลือก free project/model และไม่เปิด paid billing เอง ส่วน OpenRouter จำกัดเส้นทางและราคาเป็นศูนย์ตามข้างต้น Free quotas และโมเดลที่รองรับรูปเปลี่ยนได้ ไม่ควรรับประกัน “ไม่จำกัดตลอดไป”

บริการฟรีอาจใช้รูปเพื่อปรับปรุงบริการ ต้องอ่านนโยบายผู้ให้บริการและห้ามส่งข้อมูลอ่อนไหว โปรไฟล์สุขภาพหรือประวัติอาหารไม่ได้ถูกแนบในคำขอ AI

อ้างอิงการตั้งค่า OpenRouter:
- https://openrouter.ai/docs/guides/routing/routers/free-router
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://openrouter.ai/docs/guides/routing/provider-selection

**ก่อนเปิด AI endpoint สู่สาธารณะ:** quota ปัจจุบันเป็น global budget ใน memory ของ process (ค่าเริ่มต้น 20 การวิเคราะห์/วัน/instance และเว้น 10 วินาที; 1 การวิเคราะห์อาจเรียก 2 บริการ) รีเซ็ตได้เมื่อ process restart ไม่ใช่ quota ต่อผู้ใช้และไม่ป้องกัน abuse แบบ distributed ต้องเปิด Supabase Auth ตามด้านบน และเพิ่ม shared per-user rate limit, body size limit ที่ proxy และ billing budget ก่อน production หากไม่ตั้ง Supabase endpoint ยังเป็นโหมดส่วนตัวแบบเดิม ไม่ควรปล่อยสาธารณะ ตรวจ Origin เป็นการป้องกัน cross-site เบื้องต้น ไม่ใช่การยืนยันตัวตน ไม่มี API key หรือรูปถูก log โดยโค้ดแอป แต่ควรตรวจ log/retention ของ hosting แยกด้วย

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

ข้อมูลบัญชีเก็บใน Supabase พร้อม localStorage สำเนาและคิวออฟไลน์แยกบัญชี โหมด guest (`balanz-v1`) เก็บเฉพาะเครื่อง คนที่เข้าถึงเบราว์เซอร์โดยตรงอาจอ่านสำเนาได้ สำเนา localStorage ไม่ได้เข้ารหัส และรายการที่ยังไม่ซิงก์อาจหายหากล้างเบราว์เซอร์ ดาวน์โหลด JSON สำรองหรือลบประวัติได้จากเมนูความเป็นส่วนตัว ยังไม่มีหน้ากู้คืน JSON สำรองทั้งบัญชี ข้อมูล Auth และ session ดูแลโดย Supabase SDK

แอปสำหรับผู้ใหญ่ 18 ปีขึ้นไป ไม่ใช่คำแนะนำทางการแพทย์ ผู้ตั้งครรภ์ ให้นม มีโรคประจำตัว หรือประวัติ eating disorder ควรปรึกษาผู้เชี่ยวชาญ เป้าก่อนตั้งค่าเป็นตัวอย่าง การบันทึกน้ำหนักไม่เปลี่ยนเป้าพลังงานเอง

ยังไม่มี barcode/OCR, verified food database, Adaptive TDEE และ automatic Apple Health sync ส่วน cloud health database/sync ต้องรัน migration ตามหัวข้อฐานข้อมูลก่อน

Google Fonts โหลดผ่านเครือข่าย มี system fallback ขณะออฟไลน์

## ตรวจโค้ดโดยไม่เปิดเซิร์ฟเวอร์

### โครงสร้าง Component / Module

```text
app/
  page.tsx                     # Next.js entry เรียก AuthBoundary
  styles/                      # แยก tokens, base, navigation, dashboard, forms, responsive
  api/analyze/route.ts          # ตรวจคำขอ API; ไม่รวม UI
components/
  icons/                       # FoodIcon, MealIcon, ActivityIcon (Lucide SVG, stroke 1.7)
  ui/                          # Dialog, Toast ที่ใช้ซ้ำ
  layout/                      # Desktop/mobile navigation, topbar, drawer, heading
features/
  auth/                        # AuthProvider, AuthScreen, AccountPanel, actions, styles
  balanz/                      # ประกอบแอป, เชื่อม dialog กับ action, UI types/constants
  dashboard/                   # วันนี้, พลังงาน, แมคโคร, น้ำ, การเดิน, กิจกรรม
  food/                        # อาหาร, MealList, FoodForm, FoodCamera
  profile/                     # ฟอร์มโปรไฟล์และเป้าหมาย
  progress/                    # สถิติ, กราฟ, บันทึกน้ำหนัก
  activity/                    # ฟอร์มกิจกรรม
  steps/                       # กรอกและนำเข้าจำนวนก้าว
  privacy/                     # สำรองและลบข้อมูล
hooks/
  use-health-store.ts          # account-isolated cache, durable action queue และ cloud sync
  use-theme.ts                 # light/dark/system
  use-dialog.ts                # focus trap, Escape, คืน focus และ scroll lock
  use-toast.ts                 # ข้อความแจ้งเตือน
lib/
  supabase/                    # public config, browser client, server token verifier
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

ฟอร์มแต่ละฟีเจอร์เป็นเจ้าของ draft state ของตัวเอง ส่งผลผ่าน callback เท่านั้น ไม่อ่าน/เขียน localStorage โดยตรง ตัวแอป dispatch action ผ่าน reducer จุดเดียว สูตร/การรวมยอดไม่ผูกกับ React และทดสอบได้แยก `app/globals.css` เป็น import entry เท่านั้น สไตล์รวมแยกอยู่ใน `app/styles/` และสไตล์เฉพาะ Auth/Camera อยู่กับฟีเจอร์ ยังใช้ semantic global classes ไม่ใช่ CSS Modules

```bash
npm run lint
npm test
```

Browser tests ใน `tests/e2e` อัปเดตตาม UI ใหม่แล้ว การเรียก `npm run test:e2e` จะเปิด production server ตาม Playwright config ต้อง build ก่อน (ไม่ได้จำเป็นต้องเรียกถ้าไม่ต้องการเปิดเซิร์ฟเวอร์)

`npm run test:layout` render component จริงเป็น static HTML แล้วตรวจ Login / Signup / Forgot password / Dashboard / Food Journal / Progress Calendar / Left Drawer ที่ 320–1,440 px ทั้งสองธีม รวม 84 กรณี โดย **ไม่เปิดเซิร์ฟเวอร์และไม่เรียกเครือข่าย** ตรวจ overflow / navigation / palette รวม checkbox 18px และความกว้างข้อความยินยอม ป้องกัน checkbox โดนสไตล์ input ทั่วไปยืดเต็มฟอร์ม ไม่ใช่การทดสอบความแม่นของ AI ข้อมูลใน layout fixture เป็นข้อมูลทดสอบ ไม่ใช่ข้อมูลตัวอย่างที่ใส่ในแอปจริง

หน้า Auth ใช้ `ConsentCheckbox` ที่แยกสไตล์จาก text input โดยเฉพาะ มีช่องยืนยันรหัสผ่าน, แสดง/ซ่อนรหัสผ่าน และเปลี่ยนแท็บด้วยลูกศร ไม่จำลอง Login สำเร็จเมื่อ Supabase ยังไม่พร้อม แสดงข้อความสั้นสำหรับผู้ใช้เท่านั้น ไม่แสดงรายละเอียด config/คีย์หรือคำแนะนำ deploy บนหน้าแอป ผู้ดูแลอ่านขั้นตอนตั้งค่าได้ในเอกสารนี้ คำขอ Supabase มี timeout 20 วินาทีเพื่อไม่ให้ฟอร์มค้างไม่สิ้นสุด

การโหลดข้อมูลสุขภาพตรวจโครงสร้างและช่วงตัวเลขก่อนแสดงผล หากข้อมูลเสียจะไม่เขียนทับ raw data เดิม และมี error boundary ให้ลองใหม่โดยไม่ล้างประวัติ การทดสอบไม่ใช่การรับประกันว่าไม่มีบั๊กทุกกรณี ต้องตรวจ signup/confirmation/recovery จริงบน Vercel หลังตั้งค่า Supabase อีกครั้ง

`npm run build` แล้ว `npm run test:browser` ตรวจ hydration ของ production build, หน้า auth, โหมด guest, การคงข้อมูล, เมนูซ้าย และ Dark mode โดย Playwright intercept ไฟล์จาก disk ทุก request ไม่เปิด HTTP server และไม่เรียกบริการภายนอก ไม่ได้ยืนยันว่าบัญชี Supabase จริงล็อกอินได้ ต้องทดสอบจริงหลังตั้ง key และ redirect URLs ต้องติดตั้ง Playwright Chromium ก่อนหากยังไม่มี (`npx playwright install chromium`)

## Deploy ภายหลัง

- Vercel: Import repository โดยใช้ Next.js preset การบันทึกพื้นฐานไม่ต้องใช้ environment variables
- Supabase: Auth มีแล้วตามขั้นตอนข้างบน หากจะ sync สุขภาพต้องเพิ่ม database, RLS, ความยินยอมข้อมูลสุขภาพ และช่องทางลบข้อมูลบนคลาวด์ก่อน
- ถ้าเปิด AI ให้เพิ่ม production guardrails ตามหัวข้อข้างบน ไม่ควรปล่อย key endpoint สาธารณะโดยมีเพียง in-memory quota
