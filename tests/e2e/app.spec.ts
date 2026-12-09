import { test, expect, type Page } from "@playwright/test";

async function openGuest(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
}

test("food, water, exercise and weight persist locally", async ({ page }) => {
  await openGuest(page);
  await page.getByRole("button", { name: "ตั้งค่าเป้าหมาย", exact: false }).click();
  await page.getByLabel("ชื่อเล่น").fill("มายด์");
  await page.getByRole("button", { name: "บันทึกและเริ่มดูแลตัวเอง" }).click();
  await expect(page.getByRole("heading", { name: "สวัสดี, มายด์" })).toBeVisible();
  await page.getByRole("button", { name: "เพิ่มมื้อเช้า", exact: true }).click();
  await page.getByPlaceholder("ค้นหาอาหารไทย เช่น ข้าวมันไก่, ไข่ต้ม").fill("ไข่ต้ม");
  await page.getByRole("button", { name: /ไข่ต้ม.*75/ }).click();
  await expect(page.locator(".logged-food")).toContainText("ไข่ต้ม");
  await page.getByRole("button", { name: "ดื่มน้ำ 250 มล." }).click();
  await expect(page.locator(".water-number")).toContainText("0.25");
  await page.getByRole("button", { name: "บันทึกกิจกรรม", exact: true }).click();
  await page.getByLabel("ระยะเวลา (นาที)").fill("30");
  await page.getByRole("dialog").getByRole("button", { name: "บันทึกกิจกรรม" }).click();
  await expect(page.locator(".movement-main")).toContainText("30");
  await page.getByRole("navigation", { name: "เมนูหลักบนคอมพิวเตอร์" }).getByRole("button", { name: "ความคืบหน้า" }).click();
  await page.getByRole("button", { name: "บันทึกน้ำหนัก", exact: false }).first().click();
  await page.getByLabel("น้ำหนัก (กก.)").fill("59.8");
  await page.getByRole("dialog").getByRole("button", { name: "บันทึกน้ำหนัก" }).click();
  await expect(page.locator(".weight-summary")).toContainText("59.8");
  await page.reload();
  await page.getByRole("button", { name: "ลองใช้โดยไม่เข้าสู่ระบบ", exact: false }).click();
  await expect(page.locator(".logged-food")).toContainText("ไข่ต้ม");
  await expect(page.locator(".water-number")).toContainText("0.25");
  await page.getByRole("button", { name: "ลบ ไข่ต้ม" }).click();
  await expect(page.locator(".logged-food")).toHaveCount(0);
});

test("mobile bottom navigation and LEFT drawer work", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGuest(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const nav = page.getByRole("navigation", { name: "เมนูหลักบนมือถือ" });
  await expect(nav).toBeVisible();
  await nav.getByRole("button", { name: "อาหาร", exact: true }).click();
  await expect(page.getByRole("heading", { name: "บันทึกอาหาร", exact: true })).toBeVisible();
  await expect(page.locator(".energy-card")).toHaveCount(0);
  await nav.getByRole("button", { name: "เปิดเมนูเพิ่มเติม" }).click();
  await expect(page.getByRole("dialog", { name: "เมนูเพิ่มเติม" })).toBeVisible();
  await expect.poll(async () => (await page.locator(".left-drawer").boundingBox())?.x).toBe(0);
  await page.getByRole("button", { name: "มืด", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "สว่าง", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await nav.getByRole("button", { name: "เปิดกล้องถ่ายอาหาร" }).click();
  await expect(page.getByRole("dialog")).toContainText("ถ่ายรูปหาแคล");
});

test("camera clearly discloses missing AI configuration", async ({ page }) => {
  await page.route("**/api/analyze", route => route.fulfill({ json: { available: false } }));
  await openGuest(page);
  await page.locator(".scan-food").click();
  await expect(page.getByRole("dialog")).toContainText("ยังไม่ได้เปิดใช้ AI");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("theme persists after refresh", async ({ page }) => {
  await openGuest(page);
  await page.getByRole("button", { name: "เปลี่ยนเป็นโหมดมืด" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("step import replaces daily totals instead of double counting", async ({ page }) => {
  await openGuest(page);
  await page.getByRole("button", { name: "เพิ่มข้อมูลการเดิน" }).click();
  const date = await page.evaluate(() => {
    const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  });
  const payload = Buffer.from(JSON.stringify({ version: 1, days: [{ date, steps: 6500 }] }));
  const upload = page.locator('input[type="file"][accept=".json,application/json"]');
  await upload.setInputFiles({ name: "steps.json", mimeType: "application/json", buffer: payload });
  await upload.setInputFiles({ name: "steps.json", mimeType: "application/json", buffer: payload });
  await page.keyboard.press("Escape");
  await expect(page.locator(".step-number")).toContainText("6,500");
  await expect(page.locator(".steps-card")).toContainText("นำเข้าจากไฟล์");
  await expect(page.locator(".steps-card")).toContainText("ไม่ใช่การซิงก์อัตโนมัติ");
});

test("over-target state shows difference without changing the target", async ({ page }) => {
  await openGuest(page);
  await page.getByRole("button", { name: "เพิ่มมื้อเช้า", exact: true }).click();
  await page.getByLabel("จำนวนเสิร์ฟ").selectOption("3");
  await page.getByRole("button", { name: /ข้าวมันไก่/ }).click();
  await page.getByRole("button", { name: "เพิ่มมื้อกลางวัน", exact: true }).click();
  await page.getByRole("button", { name: /ข้าวมันไก่/ }).click();
  await expect(page.locator(".remaining")).toContainText("มากกว่าเป้าวันนี้");
  await expect(page.locator(".remaining")).toContainText("วันเดียวไม่กำหนดผลลัพธ์");
});
