const estimate = (kcal = 700) => ({
  kcal, low: Math.floor(kcal * .75), high: Math.ceil(kcal * 1.3),
  basis: "กะปริมาณและสูตรจากภาพ อาจมีไขมันหรือน้ำจิ้มที่มองไม่เห็น",
  components: [{ name: "อาหารปรุงสุก", grams: 100, referenceId: "estimate", kcalPer100g: kcal }],
});
const eggNutrition = {
  kcal: 78, low: 65, high: 90, basis: "ไข่หนึ่งฟองผ่าสองซีก ส่วนที่กินได้ประมาณ 50 กรัม",
  components: [{ name: "ไข่ต้มทั้งฟอง", grams: 50, referenceId: "egg-boiled", kcalPer100g: 155 }],
};
module.exports = { estimate, eggNutrition };
