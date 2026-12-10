const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadSource } = require("./helpers/load-source.cjs");
const { Details } = loadSource("components/ui/details");
const { cameraErrorTitle } = loadSource("features/food/lib/camera-copy");
const { reviewUnavailableWarning } = loadSource("lib/ai-messages");
const { initialStore } = loadSource("lib/health");
const { eggNutrition } = require("./helpers/photo-fixture.cjs");
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
// Remove closed details including nested disclosures, to inspect primary copy.
function primaryMarkup(html) {
  let depth = 0, start = 0, output = "";
  for (const match of html.matchAll(/<\/?details\b[^>]*>/g)) {
    if (!match[0].startsWith("</")) {
      if (depth++ === 0) output += html.slice(start, match.index);
    } else if (--depth === 0) start = match.index + match[0].length;
  }
  return output + html.slice(start);
}
test("shared detail sections are collapsed and keyboard-accessible native disclosures", () => {
  const html = render(Details, { title: "รายละเอียด", children: "ข้อมูลเพิ่มเติม" });
  assert.ok(html.includes('<details class="ui-details">'));
  assert.ok(html.includes("<summary>รายละเอียด</summary>"));
  assert.ok(!html.includes(" open"));
});
test("photo review keeps calories and uncertainty visible, but hides model-review diagnostics and scene text", () => {
  const { PhotoReview } = loadSource("features/food/components/photo-review");
  const analysis = {
    scene: "คำอธิบายภาพแบบละเอียด", coverage: "partial",
    warnings: [reviewUnavailableWarning, "ข้าวอยู่ใต้เนื้อ กะปริมาณยาก"],
    items: [{ name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "high", portion: "หนึ่งฟอง", portionConfidence: "low", nutrition: eggNutrition }],
  };
  const html = render(PhotoReview, { analysis, initialMeal: "มื้อเช้า", formatKcal: String, onConfirm() {} });
  const primary = primaryMarkup(html);
  assert.ok(primary.includes("78"));
  assert.ok(primary.includes("ช่วงประมาณ"));
  assert.ok(primary.includes("อาจตรวจไม่ครบทั้งจาน"));
  assert.ok(primary.includes("ข้าวอยู่ใต้เนื้อ"));
  assert.ok(!primary.includes(reviewUnavailableWarning));
  assert.ok(!primary.includes(analysis.scene));
  assert.ok(!primary.includes("ชนิดอาหาร: สูง"));
  assert.ok(html.includes(reviewUnavailableWarning));
});
test("profile and exercise forms keep technical calculations out of the primary flow", () => {
  const { ProfileForm } = loadSource("features/profile/components/profile-form");
  const { ExerciseForm } = loadSource("features/activity/components/exercise-form");
  const profile = primaryMarkup(render(ProfileForm, { profile: initialStore.profile, onSave() {} }));
  assert.ok(!profile.includes("BMR"));
  assert.ok(!profile.includes("TDEE"));
  assert.ok(profile.includes("เป้าหมายต่อวัน"));
  assert.ok(profile.includes("ตั้งครรภ์"));
  const exercise = primaryMarkup(render(ExerciseForm, { weight: 60, formatKcal: String, onSave() {} }));
  assert.ok(exercise.includes("ระยะเวลา"));
  assert.ok(!exercise.includes("MET"));
  assert.ok(!exercise.includes("ไม่เพิ่มเป้าอาหาร"));
});
test("steps entry has no developer setup instructions or raw JSON in the primary flow", () => {
  const { StepsForm } = loadSource("features/steps/components/steps-form");
  const html = render(StepsForm, { date: "2026-12-10", onSave() {}, onImport() {}, onRemove() {} });
  const primary = primaryMarkup(html);
  assert.ok(primary.includes("ยังไม่ซิงก์อัตโนมัติ"));
  assert.ok(primary.includes("แทนยอดเดิม"));
  assert.ok(!primary.includes("<pre>"));
  assert.ok(!html.includes("backend"));
  assert.ok(html.includes("<pre>"));
});
test("user-facing camera errors stay actionable without displaying technical diagnostics by default", () => {
  assert.equal(cameraErrorTitle("Gemini ไม่รองรับรูปแบบคำตอบ (HTTP 400) API key"), "วิเคราะห์ไม่สำเร็จ กรุณาลองอีกครั้ง");
  assert.match(cameraErrorTitle("โควตา AI เต็ม HTTP 429"), /ภายหลัง/);
  assert.match(cameraErrorTitle("กรุณาเข้าสู่ระบบ"), /เข้าสู่ระบบ/);
  assert.match(cameraErrorTitle("ไม่พบอาหารในรูป"), /ถ่าย/);
  assert.equal(cameraErrorTitle("อ่านรูปไม่ได้ ลองใช้ JPG หรือ PNG"), "อ่านรูปไม่ได้ ลองใช้ JPG หรือ PNG");
});
