import { localDate, type StepDay } from "./health";

// One total per calendar day. Reimporting the same date REPLACES, never adds.
export function parseStepImport(value: unknown, today = localDate()): StepDay[] {
  if (!value || typeof value !== "object") throw new Error("ไฟล์ต้องเป็น JSON ที่มี version และ days");
  const payload = value as { version?: unknown; days?: unknown };
  if (payload.version !== 1 || !Array.isArray(payload.days) || !payload.days.length || payload.days.length > 366) {
    throw new Error("ใช้รูปแบบ version: 1 และ days จำนวน 1–366 วัน");
  }
  const unique = new Map<string, StepDay>();
  for (const item of payload.days) {
    if (!item || typeof item !== "object") throw new Error("รายการข้อมูลวันไม่ถูกต้อง");
    const { date, steps } = item as { date?: unknown; steps?: unknown };
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date + "T12:00:00Z")) ||
      new Date(date + "T12:00:00Z").toISOString().slice(0, 10) !== date || date > today ||
      typeof steps !== "number" || !Number.isInteger(steps) || steps < 0 || steps > 100000) {
      throw new Error("ตรวจสอบวันที่ (ห้ามเป็นอนาคต) และจำนวนก้าว 0–100,000");
    }
    unique.set(date, { date, steps, source: "import", updatedAt: new Date().toISOString() });
  }
  return [...unique.values()];
}
