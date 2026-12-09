"use client";

import type { Dispatch } from "react";
import { Dialog } from "@/components/ui/dialog";
import { AccountPanel } from "@/features/auth/account-panel";
import { ExerciseForm } from "@/features/activity/components/exercise-form";
import { FoodCamera } from "@/features/food/components/food-camera";
import { FoodForm } from "@/features/food/components/food-form";
import { PrivacyPanel } from "@/features/privacy/components/privacy-panel";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { WeightForm } from "@/features/progress/components/weight-form";
import { StepsForm } from "@/features/steps/components/steps-form";
import type { DaySummary } from "@/lib/diary";
import { activities, localDate, type Store } from "@/lib/health";
import type { HealthAction } from "@/lib/health-store";
import { downloadBackup } from "@/lib/storage";
import { MODAL_TITLES } from "./constants";
import type { FormatKcal, ModalKind, OpenModal } from "./types";

export function AppDialogs({ modal, store, summary, date, meal, setMeal, formatKcal, dispatch, close, open, notify }: {
  modal: ModalKind;
  store: Store;
  summary: DaySummary;
  date: string;
  meal: string;
  setMeal: (meal: string) => void;
  formatKcal: FormatKcal;
  dispatch: Dispatch<HealthAction>;
  close: () => void;
  open: OpenModal;
  notify: (message: string) => void;
}) {
  function saved(message: string) { close(); notify(message); }
  return (
    <Dialog key={modal} title={MODAL_TITLES[modal]} close={close}>
      {modal === "account" && <AccountPanel/>}
      {modal === "food" && <FoodForm initialMeal={meal} formatKcal={formatKcal} onSave={(foodId, selectedMeal, servings) => {
        dispatch({ type: "food/add", entries: [{ id: crypto.randomUUID(), date, meal: selectedMeal, foodId, servings }] });
        setMeal(selectedMeal);
        saved("บันทึกอาหารแล้ว");
      }}/>}
      {modal === "camera" && <FoodCamera initialMeal={meal} formatKcal={formatKcal} onManual={() => open("food")} onConfirm={(items, selectedMeal) => {
        dispatch({
          type: "food/add",
          entries: items.map(item => ({ id: crypto.randomUUID(), date, meal: selectedMeal, foodId: item.foodId, servings: item.servings })),
        });
        setMeal(selectedMeal);
        saved("ยืนยันและบันทึกอาหารแล้ว");
      }}/>}
      {modal === "profile" && <ProfileForm profile={store.profile} onSave={profile => {
        dispatch({ type: "profile/save", profile });
        saved("บันทึกเป้าหมายแล้ว");
      }}/>}
      {modal === "weight" && <WeightForm date={date} initialWeight={summary.weights.at(-1)?.value || store.profile.weight} onSave={value => {
        dispatch({ type: "weight/save", weight: { date, value } });
        saved("บันทึกน้ำหนักแล้ว");
      }}/>}
      {modal === "exercise" && <ExerciseForm weight={store.profile.weight} formatKcal={formatKcal} onSave={(activity, minutes) => {
        const selected = activities[activity];
        dispatch({ type: "exercise/add", exercise: {
          id: crypto.randomUUID(), date, name: selected.name, minutes,
          kcal: Math.round(selected.met * store.profile.weight * minutes / 60),
        } });
        saved("บันทึกกิจกรรมแล้ว");
      }}/>}
      {modal === "health" && <StepsForm date={date} day={summary.stepDay} onSave={steps => {
        dispatch({ type: "steps/save", days: [{ date, steps, source: "manual", updatedAt: new Date().toISOString() }] });
        notify("บันทึกจำนวนก้าวแล้ว");
      }} onImport={days => {
        dispatch({ type: "steps/save", days });
        notify(`นำเข้าข้อมูลการเดิน ${days.length} วันแล้ว`);
      }} onRemove={() => {
        dispatch({ type: "steps/remove", date });
        notify("ลบข้อมูลการเดินของวันนี้แล้ว");
      }}/>}
      {modal === "help" && <PrivacyPanel onExport={() => downloadBackup(store, localDate())} onDelete={() => {
        dispatch({ type: "reset" });
        saved("ลบข้อมูลแล้ว");
      }}/>}
    </Dialog>
  );
}
