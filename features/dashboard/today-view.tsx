import { ArrowRight } from "lucide-react";
import type { FormatKcal, OpenModal } from "@/features/balanz/types";
import { MealList } from "@/features/food/components/meal-list";
import type { DaySummary } from "@/lib/diary";
import { MacroCard, MovementCard, StepsCard, WaterCard } from "./components/daily-cards";

export function TodayView({ summary, formatKcal, open, onShowFood, onAddMeal, onRemoveFood, onWaterChange, onRemoveExercise }: {
  summary: DaySummary;
  formatKcal: FormatKcal;
  open: OpenModal;
  onShowFood: () => void;
  onAddMeal: (meal: string) => void;
  onRemoveFood: (id: string) => void;
  onWaterChange: (amount: number) => void;
  onRemoveExercise: (id: string) => void;
}) {
  return (
    <div className="dashboard-grid">
      <div className="primary-column">
        <article className="card">
          <div className="card-heading"><h2>อาหารที่กินวันนี้</h2><button className="text-button" onClick={onShowFood}>ดูบันทึกทั้งหมด <ArrowRight size={16}/></button></div>
          <MealList entries={summary.entries} formatKcal={formatKcal} onAdd={onAddMeal} onRemove={onRemoveFood}/>
          <p className="card-footnote">ค่าอาหารเป็นค่าประมาณ สูตรและปริมาณจริงอาจต่างกัน</p>
        </article>
        <MacroCard summary={summary}/>
      </div>
      <div className="secondary-column">
        <StepsCard day={summary.stepDay} onManage={() => open("health")}/>
        <WaterCard water={summary.water} target={summary.target.water} onChange={onWaterChange}/>
        <MovementCard exercises={summary.exercises} burned={summary.burned} formatKcal={formatKcal} onAdd={() => open("exercise")} onRemove={onRemoveExercise}/>
      </div>
    </div>
  );
}
