import { photoReferences, type PhotoNutrition } from "@/lib/photo-nutrition";

export function PhotoEstimateDetails({ estimate, servings = 1, formatKcal, note }: {
  estimate: PhotoNutrition; servings?: number; formatKcal: (value: number) => string; note?: string;
}) {
  return <details className="food-extra-details photo-estimate-details">
    <summary>วิธีประเมินและแหล่งอ้างอิง</summary>
    <div className="food-extra-content">
      {note && <p className="field-help">{note}</p>}
      <p className="field-help">{estimate.basis}</p>
      {estimate.components.map((component, i) => <div className="estimate-component" key={i}>
        <strong>{component.name}</strong>
        <p>{Math.round(component.grams * servings)} g × {formatKcal(component.kcalPer100g)} kcal/100 g ≈ {formatKcal(component.grams * servings * component.kcalPer100g / 100)} kcal</p>
        {component.referenceId === "estimate" ? <small>ความหนาแน่นพลังงานประเมินโดย AI · ไม่ได้ยืนยันกับฐานข้อมูล</small> :
          <a href={photoReferences[component.referenceId].url} target="_blank" rel="noopener noreferrer">USDA FoodData Central · {photoReferences[component.referenceId].name}</a>}
      </div>)}
      <p className="field-help">ใช้ค่าอ้างอิงวัตถุดิบที่จัดเก็บไว้ ไม่ได้ค้นเว็บสด · น้ำหนัก สูตร และส่วนที่มองไม่เห็นเป็นการกะจากภาพ ไม่ใช่ค่าที่วัดจริง</p>
    </div>
  </details>;
}
