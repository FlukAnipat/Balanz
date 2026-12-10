// Hydrate the actual Next production build in a browser using intercepted local files.
// No HTTP server is started. ALL external network requests are blocked.
const fs = require("node:fs");
const path = require("node:path");
const { chromium, expect } = require("@playwright/test");
const root = path.resolve(__dirname, "..");
const { estimate, eggNutrition } = require("./helpers/photo-fixture.cjs");

(async () => {
  const html = fs.readFileSync(path.join(root, ".next/server/app/index.html"), "utf8");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    let photoAnalysis = null;
    let failPhotoUpload = false;
    let photoUploads = 0;
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== "https://balanz.test") return route.abort();
      if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: html });
      if (url.pathname === "/api/analyze") {
        if (route.request().method() === "POST") {
          photoUploads++;
          if (failPhotoUpload) return route.abort("failed");
          return route.fulfill({ json: photoAnalysis });
        }
        return route.fulfill({ json: { available: Boolean(photoAnalysis), providers: photoAnalysis ? ["gemini"] : [], authRequired: false, reviewEnabled: Boolean(photoAnalysis) } });
      }
      if (["/icon.svg", "/favicon-32.png", "/apple-touch-icon.png"].includes(url.pathname)) {
        return route.fulfill({ path: path.join(root, "public", url.pathname) });
      }
      if (url.pathname.startsWith("/_next/static/")) {
        const file = path.join(root, ".next/static", url.pathname.slice("/_next/static/".length));
        if (fs.existsSync(file)) return route.fulfill({ path: file });
      }
      return route.fulfill({ status: 404, body: "" });
    });
    await page.goto("https://balanz.test/");
    await expect(page.getByRole("heading", { name: "ยินดีต้อนรับกลับมา" })).toBeVisible();
    await page.getByRole("tab", { name: "สมัครสมาชิก" }).click();
    await expect(page.getByLabel("ชื่อที่ใช้แสดง")).toBeVisible();
    for (const width of [320, 390, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const geometry = await page.locator(".consent-checkbox").evaluate(label => {
        const input = label.querySelector("input").getBoundingClientRect();
        const copy = label.querySelector(".consent-copy").getBoundingClientRect();
        return { width: input.width, height: input.height, copyWidth: copy.width, copyHeight: copy.height, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      if (geometry.width > 20 || geometry.height > 20 || geometry.copyWidth < 150 || geometry.copyHeight > 180 || geometry.overflow) {
        throw new Error(`Signup regression at ${width}px: ${JSON.stringify(geometry)}`);
      }
    }
    await page.getByRole("checkbox", { name: /รับทราบว่าอีเมล/ }).check();
    await expect(page.getByRole("checkbox", { name: /รับทราบว่าอีเมล/ })).toBeChecked();
    await page.getByLabel("รหัสผ่าน", { exact: true }).fill("Example-password-123");
    await page.getByRole("button", { name: "แสดงรหัสผ่าน", exact: true }).click();
    await expect(page.getByLabel("รหัสผ่าน", { exact: true })).toHaveAttribute("type", "text");
    await page.getByRole("tab", { name: "สมัครสมาชิก" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "เข้าสู่ระบบ", exact: true })).toBeFocused();
    await expect(page.getByLabel("รหัสผ่าน", { exact: true })).toHaveValue("");
    await page.getByRole("tab", { name: "เข้าสู่ระบบ", exact: true }).click();
    await page.getByRole("button", { name: "ลืมรหัสผ่าน?" }).click();
    await expect(page.getByRole("heading", { name: "ลืมรหัสผ่าน?" })).toBeVisible();
    await page.getByRole("button", { name: "กลับไปเข้าสู่ระบบ" }).click();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.getByRole("heading", { name: "วันนี้ของคุณ" })).toBeVisible();
    await page.getByRole("button", { name: "เพิ่มมื้อเช้า", exact: true }).click();
    await page.getByRole("button", { name: "ค้นหาเมนูตัวอย่าง", exact: true }).click();
    await page.getByPlaceholder("ค้นหาอาหารไทย เช่น ข้าวมันไก่, ไข่ต้ม").fill("ไข่ต้ม");
    await page.getByRole("button", { name: /ไข่ต้ม.*75/ }).click();
    await expect(page.locator(".logged-food")).toContainText("ไข่ต้ม");
    await expect(page.getByRole("progressbar", { name: "พลังงานที่กินเทียบเป้าหมาย", exact: true })).toHaveAttribute("aria-valuenow", "75");
    await expect(page.locator(".macro .progress-ring")).toHaveCount(3);
    await page.getByRole("button", { name: "ดื่มน้ำ 250 มล." }).click();
    await expect(page.locator(".water-number")).toContainText("0.25");
    await page.getByRole("navigation", { name: "เมนูหลักบนคอมพิวเตอร์" }).getByRole("button", { name: "อาหาร", exact: true }).click();
    await expect(page.getByRole("heading", { name: "บันทึกอาหาร", exact: true })).toBeVisible();
    await expect(page.locator(".energy-card")).toHaveCount(0);
    await expect(page.locator(".food-journal .progress-ring")).toHaveCount(0);
    await expect(page.locator(".journal-summary")).toContainText("75");
    await page.getByRole("button", { name: "แก้ไขปริมาณ ไข่ต้ม", exact: true }).click();
    await page.getByRole("spinbutton", { name: "จำนวนเสิร์ฟ ไข่ต้ม", exact: true }).fill("2");
    await page.locator(".entry-editor").getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("150");
    await page.getByRole("textbox", { name: "ค้นหาในบันทึกอาหาร" }).fill("ไม่มีเมนูนี้");
    await expect(page.getByRole("heading", { name: "ไม่พบรายการที่ตรงกัน" })).toBeVisible();
    await page.getByRole("button", { name: "แสดงทุกมื้อ", exact: true }).click();
    await expect(page.locator(".detailed-meals .logged-food")).toContainText("ไข่ต้ม");
    await page.getByRole("group", { name: "กรองตามมื้อ" }).getByRole("button", { name: "มื้อเย็น", exact: false }).click();
    await expect(page.getByRole("heading", { name: "ไม่พบรายการที่ตรงกัน" })).toBeVisible();
    await page.getByRole("button", { name: "แสดงทุกมื้อ", exact: true }).click();
    await page.getByRole("navigation", { name: "เมนูหลักบนคอมพิวเตอร์" }).getByRole("button", { name: "วันนี้", exact: true }).click();
    await expect(page.getByRole("progressbar", { name: "พลังงานที่กินเทียบเป้าหมาย", exact: true })).toHaveAttribute("aria-valuenow", "150");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "เปิดเมนูเพิ่มเติม", exact: true }).click();
    const drawer = page.getByRole("dialog", { name: "เมนูเพิ่มเติม" });
    await expect(drawer).toBeVisible();
    await expect.poll(async () => (await page.locator(".left-drawer").boundingBox())?.x).toBe(0);
    await page.getByRole("button", { name: "มืด", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "บัญชี / เข้าสู่ระบบ", exact: false }).click();
    await expect(page.getByRole("dialog")).toContainText("ข้อมูลสุขภาพยังเก็บในเครื่อง");
    await page.getByRole("dialog").getByRole("button", { name: "เข้าสู่ระบบ / สมัครสมาชิก", exact: false }).click();
    await expect(page.getByRole("heading", { name: "ยินดีต้อนรับกลับมา" })).toBeVisible();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.locator(".logged-food")).toContainText("ไข่ต้ม");
    await expect(page.locator(".water-number")).toContainText("0.25");
    await page.reload();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.locator(".logged-food")).toContainText("ไข่ต้ม");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "อาหาร", exact: true }).click();
    await page.getByRole("button", { name: "เพิ่ม ไข่ต้ม 1 เสิร์ฟ ลงมื้อเช้า", exact: true }).click();
    await expect(page.locator(".detailed-meals .logged-food")).toHaveCount(2);
    await expect(page.locator(".journal-summary")).toContainText("225");
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "สถิติ", exact: true }).click();
    await expect(page.getByRole("region", { name: "ปฏิทินบันทึกสุขภาพ" })).toBeVisible();
    const calendarDates = await page.evaluate(() => {
      const format = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
      const today = new Date(), previous = new Date();
      previous.setDate(previous.getDate()-1);
      return { today: format(today), previous: format(previous) };
    });
    await expect(page.locator(".calendar-selected")).toContainText("225 kcal");
    await page.locator(`.calendar-day[data-date="${calendarDates.previous}"]`).click();
    await expect(page.locator(`.calendar-day[data-date="${calendarDates.previous}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".calendar-selected")).toContainText("ไม่ถือว่าเป็นการกิน 0 แคล");
    await page.getByRole("button", { name: "กลับมาวันนี้", exact: false }).click();
    await expect(page.locator(`.calendar-day[data-date="${calendarDates.today}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "เดือนถัดไป", exact: true })).toBeDisabled();
    await page.locator(`.calendar-day[data-date="${calendarDates.today}"]`).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator(`.calendar-day[data-date="${calendarDates.previous}"]`)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(`.calendar-day[data-date="${calendarDates.today}"]`)).toBeFocused();
    await expect(page.locator(".calendar-selected")).toContainText("225 kcal");
    await page.getByRole("button", { name: "บันทึกน้ำหนักวันที่เลือก", exact: true }).click();
    await page.getByLabel("น้ำหนัก (กก.)", { exact: true }).fill("60.5");
    await page.getByRole("dialog").getByRole("button", { name: "บันทึกน้ำหนัก", exact: false }).click();
    await expect(page.locator(".calendar-selected")).toContainText("60.5 กก.");
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "วันนี้", exact: true }).click();
    await page.getByRole("button", { name: "บันทึกกิจกรรม", exact: false }).click();
    await page.getByLabel("ระยะเวลา (นาที)").fill("30");
    await page.getByRole("dialog").getByRole("button", { name: "บันทึกกิจกรรม", exact: false }).click();
    await expect(page.locator(".movement-main")).toContainText("30");
    await page.getByRole("button", { name: "เพิ่มข้อมูลการเดิน", exact: true }).click();
    await page.getByRole("spinbutton").fill("6500");
    await page.getByRole("button", { name: "บันทึกยอดรวมของวันที่เลือก", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.locator(".step-number")).toContainText("6,500");
    await page.locator(".scan-food").click();
    await expect(page.getByRole("dialog")).toContainText("ยังไม่ได้เปิดใช้ AI");
    await page.keyboard.press("Escape");
    // Manual food: optional macros, editing, repeating, totals and persistence.
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "อาหาร", exact: true }).click();
    await page.getByRole("button", { name: "เพิ่มอาหาร", exact: true }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("ชื่ออาหาร (ไม่บังคับ)", { exact: true }).fill("แซนด์วิชของฉัน");
    await expect(dialog.getByLabel("โปรตีน (g)", { exact: true })).toBeHidden();
    await expect(dialog.getByLabel("จำนวนเสิร์ฟ", { exact: true })).toBeHidden();
    await dialog.getByLabel("แคลอรี (kcal)", { exact: true }).fill("320");
    await dialog.locator("summary").click();
    await expect(dialog.getByLabel("โปรตีน (g)", { exact: true })).toBeVisible();
    await dialog.locator("summary").click();
    await dialog.getByRole("button", { name: "บันทึกอาหาร", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("545");
    await expect(page.locator(".journal-summary")).toContainText("โปรตีนเฉพาะที่ทราบ");
    await expect(page.locator(".diary-entry").filter({ hasText: "แซนด์วิชของฉัน" })).toContainText("โปรตีน ไม่ทราบ");
    await page.getByRole("button", { name: "แก้ไขปริมาณ แซนด์วิชของฉัน", exact: true }).click();
    const editor = page.locator(".custom-entry-editor");
    await editor.getByLabel("ชื่ออาหาร (ไม่บังคับ)", { exact: true }).fill("แซนด์วิชแก้ไข");
    await editor.getByLabel("แคลอรี (kcal)", { exact: true }).fill("300");
    await editor.getByRole("button", { name: "บันทึก", exact: true }).click();
    await page.getByRole("button", { name: "เพิ่ม แซนด์วิชแก้ไข 1 เสิร์ฟ ลงมื้อเช้า", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("825");
    await page.getByRole("button", { name: "เพิ่มอาหาร", exact: true }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("แคลอรี (kcal)", { exact: true }).fill("100");
    await dialog.getByRole("button", { name: "บันทึกอาหาร", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("925");
    await page.reload();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "อาหาร", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("925");
    await page.getByRole("button", { name: "ลบ บันทึกแคลอรี", exact: true }).click();
    await expect(page.locator(".journal-summary")).toContainText("825");
    // Mock vision output only: validate review/save flow, not real model recognition.
    photoAnalysis = {
      scene: "ข้าวขาหมู ผัก น้ำจิ้ม และไข่ต้มหนึ่งฟองผ่าสองซีก", coverage: "partial",
      warnings: ["ข้าวอยู่ใต้เนื้อหมู กะปริมาณไม่ได้", "ตรวจทานด้วยโมเดลที่สองไม่สำเร็จ ผลนี้มาจากโมเดลหลักเท่านั้น"], provider: "gemini", model: "mock", fallbackUsed: false,
      items: [
        { name: "ข้าวขาหมูรวมผักและน้ำจิ้ม ไม่รวมไข่", foodId: 0, servings: 1, confidence: "medium", portion: "หนึ่งจาน รวมผักและน้ำจิ้ม", portionConfidence: "low", nutrition: estimate() },
        { name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "high", portion: "หนึ่งฟองผ่าสองซีก", portionConfidence: "low", nutrition: eggNutrition },
      ],
    };
    await page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" }).getByRole("button", { name: "วันนี้", exact: true }).click();
    await page.locator(".scan-food").click();
    dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("checkbox", { name: /ยินยอมส่งรูปนี้/ })).toBeVisible();
    await expect(dialog.getByText(/รูปอาจถูกวิเคราะห์ด้วย Gemini 2 รุ่น/)).toBeHidden();
    await dialog.getByText("การใช้รูปภาพ", { exact: true }).click();
    await expect(dialog.getByText(/รูปอาจถูกวิเคราะห์ด้วย Gemini 2 รุ่น/)).toBeVisible();
    await dialog.getByText("การใช้รูปภาพ", { exact: true }).click();
    await dialog.locator('input[type="file"]').nth(1).setInputFiles(path.join(root, "public/icon-192.png"));
    await dialog.getByRole("checkbox", { name: /ยินยอมส่งรูปนี้/ }).check();
    failPhotoUpload = true;
    await dialog.getByRole("button", { name: "วิเคราะห์รูปอาหาร", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("เชื่อมต่อไม่สำเร็จ");
    await expect(dialog.getByAltText("รูปอาหารที่เลือก")).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: /ยินยอมส่งรูปนี้/ })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "วิเคราะห์รูปอาหาร", exact: true })).toBeEnabled();
    if (photoUploads !== 1) throw new Error("Failed photo was automatically uploaded again");
    failPhotoUpload = false;
    await dialog.getByRole("button", { name: "วิเคราะห์รูปอาหาร", exact: true }).click();
    await expect(dialog.locator(".photo-total")).toContainText("778");
    await expect(dialog).toContainText("อาจตรวจไม่ครบทั้งจาน");
    await expect(dialog.getByText(/ตรวจทานด้วยโมเดลที่สองไม่สำเร็จ/)).toBeHidden();
    await dialog.getByText("รายละเอียดภาพ", { exact: true }).click();
    await expect(dialog.getByText(/ตรวจทานด้วยโมเดลที่สองไม่สำเร็จ/)).toBeVisible();
    await dialog.getByText("รายละเอียดภาพ", { exact: true }).click();
    await expect(dialog.locator(".consent-panel")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "ยืนยันบันทึก 2 รายการ" })).toBeDisabled();
    await expect(dialog.locator(".photo-estimated-kcal").first()).toContainText("700");
    await dialog.getByRole("checkbox", { name: /ตรวจแล้วว่าอาหารครบ/ }).check();
    await expect(dialog.getByRole("button", { name: "ยืนยันบันทึก 2 รายการ" })).toBeEnabled();
    await dialog.getByText("ปรับชื่อ แคลอรี หรือปริมาณ", { exact: true }).first().click();
    await dialog.getByLabel("เสิร์ฟ", { exact: true }).first().fill("2");
    await expect(dialog.getByRole("checkbox", { name: /ตรวจแล้วว่าอาหารครบ/ })).not.toBeChecked();
    await expect(dialog.locator(".photo-total")).toContainText("1,478");
    await dialog.getByLabel("เสิร์ฟ", { exact: true }).first().fill("1");
    await dialog.getByRole("button", { name: "เพิ่มอาหารที่ตกหล่น" }).click();
    await expect(dialog.getByRole("button", { name: "ยืนยันบันทึก 3 รายการ" })).toBeDisabled();
    await dialog.getByRole("button", { name: "ลบผล ", exact: true }).click();
    await dialog.getByRole("checkbox", { name: /ตรวจแล้วว่าอาหารครบ/ }).check();
    await dialog.getByRole("button", { name: "ยืนยันบันทึก 2 รายการ" }).click();
    await page.reload();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.getByRole("progressbar", { name: "พลังงานที่กินเทียบเป้าหมาย", exact: true })).toHaveAttribute("aria-valuenow", "1603");
    // Invalid local data must not crash the UI or silently overwrite the original.
    await page.evaluate(() => localStorage.setItem("balanz-v1", '{"profile":{},"entries":[null],"weights":[],"exercises":[]}'));
    await page.reload();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.locator('.notice[role="alert"]')).toContainText("ระบบจะไม่เขียนทับ");
    const raw = await page.evaluate(() => localStorage.getItem("balanz-v1"));
    if (!raw.includes("[null]")) throw new Error("Corrupt saved data was silently overwritten");
    if (errors.length) throw new Error(`Browser errors: ${errors.join("; ")}`);
    console.log("PASS signup checkbox/keyboard/password visibility, auth screens, diary, calendar, weight, exercise, steps, camera fallback, persistence and corrupt-data protection (zero external requests)");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
