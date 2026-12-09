// Hydrate the actual Next production build in a browser using intercepted local files.
// No HTTP server is started. ALL external network requests are blocked.
const fs = require("node:fs");
const path = require("node:path");
const { chromium, expect } = require("@playwright/test");
const root = path.resolve(__dirname, "..");

(async () => {
  const html = fs.readFileSync(path.join(root, ".next/server/app/index.html"), "utf8");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== "https://balanz.test") return route.abort();
      if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: html });
      if (url.pathname === "/api/analyze") return route.fulfill({ json: { available: false, providers: [] } });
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
    await page.getByRole("tab", { name: "เข้าสู่ระบบ", exact: true }).click();
    await page.getByRole("button", { name: "ลืมรหัสผ่าน?" }).click();
    await expect(page.getByRole("heading", { name: "ลืมรหัสผ่าน?" })).toBeVisible();
    await page.getByRole("button", { name: "กลับไปเข้าสู่ระบบ" }).click();
    await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
    await expect(page.getByRole("heading", { name: "วันนี้ของคุณ" })).toBeVisible();
    await page.getByRole("button", { name: "เพิ่มมื้อเช้า", exact: true }).click();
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
    if (errors.length) throw new Error(`Browser errors: ${errors.join("; ")}`);
    console.log("PASS hydration, auth, diary, calendar selection/keyboard, persistence, LEFT drawer and dark theme (zero external requests)");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
