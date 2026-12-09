import type { ModalKind, Tab } from "./types";

export const MEALS = ["มื้อเช้า", "มื้อกลางวัน", "มื้อเย็น", "ของว่าง"];
export const GOAL_NAMES = {
  lose: "ลดน้ำหนัก",
  lean: "ลีน · รักษากล้ามเนื้อ",
  maintain: "รักษาน้ำหนัก",
  gain: "เพิ่มกล้ามเนื้อ",
};
export const TAB_LABELS: Record<Tab, string> = {
  today: "วันนี้",
  food: "อาหาร",
  progress: "ความคืบหน้า",
};
export const MODAL_TITLES: Record<ModalKind, string> = {
  food: "เพิ่มอาหาร",
  camera: "ถ่ายรูปหาแคล",
  profile: "เป้าหมายของคุณ",
  weight: "บันทึกน้ำหนัก",
  exercise: "บันทึกกิจกรรม",
  health: "การเดินและ Apple Health",
  help: "ข้อมูลและความเป็นส่วนตัว",
  account: "บัญชีของคุณ",
};
