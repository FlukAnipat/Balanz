"use client";

import { useEffect, useState } from "react";
import { DesktopNavigation, MobileNavigation, Topbar } from "@/components/layout/app-navigation";
import { MoreDrawer } from "@/components/layout/more-drawer";
import { AppFooter, PageHeading, SetupBanner } from "@/components/layout/page-heading";
import { Toast } from "@/components/ui/toast";
import { Details } from "@/components/ui/details";
import { EnergySummary } from "@/features/dashboard/components/energy-summary";
import { TodayView } from "@/features/dashboard/today-view";
import { FoodView } from "@/features/food/food-view";
import { ProgressView } from "@/features/progress/progress-view";
import { useAuth } from "@/features/auth/auth-provider";
import { useHealthStore } from "@/hooks/use-health-store";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import { getDaySummary } from "@/lib/diary";
import { formatNumber, offsetDate } from "@/lib/format";
import { localDate } from "@/lib/health";
import { AppDialogs } from "./app-dialogs";
import { MEALS } from "./constants";
import type { ModalKind, Tab } from "./types";

// Application composition only. Feature forms own their drafts; domain modules own calculations.
export function BalanzApp() {
  const { session } = useAuth();
  const { store, dispatch, storageError, ready, syncStatus, retrySync } = useHealthStore(session?.user.id);
  const { theme, setTheme, resolvedDark, toggleTheme } = useTheme();
  const { toast, notify } = useToast();
  const [tab, setTab] = useState<Tab>("today");
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [date, setDate] = useState(localDate());
  const [meal, setMeal] = useState(MEALS[0]);
  const summary = getDaySummary(store, date);
  const formatKcal = (value: number) => store.profile.hideCalories ? "—" : formatNumber(value);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  function open(kind: ModalKind) { setDrawer(false); setModal(kind); }
  function addMeal(selected: string) { setMeal(selected); open("food"); }
  function removeFood(id: string) { dispatch({ type: "food/remove", id }); }

  return (
    <div className="app">
      <DesktopNavigation tab={tab} onTabChange={setTab} open={open}/>
      <div className="main-wrap">
        <Topbar tab={tab} name={store.profile.name} dark={resolvedDark} toggleTheme={toggleTheme} open={open} showDrawer={() => setDrawer(true)}/>
        <main>
          <PageHeading tab={tab} name={store.profile.name} date={date} changeDate={offset => setDate(offsetDate(date, offset))}/>
          {session && <div className="cloud-status" role="status">
            <span>{syncStatus === "saved" ? "บันทึกออนไลน์แล้ว" : syncStatus === "syncing" || syncStatus === "loading" ? "กำลังซิงก์…" :
              syncStatus === "offline" ? "ออฟไลน์ · จะส่งเมื่อเชื่อมต่อ" : "ยังไม่ซิงก์ · ข้อมูลเก็บในเครื่องแล้ว"}</span>
            {(syncStatus === "error" || syncStatus === "offline") && <button className="text-button" onClick={retrySync}>ลองอีกครั้ง</button>}
          </div>}
          {storageError && <div className="notice" role="alert">อ่านหรือบันทึกข้อมูลไม่ได้ ระบบจะไม่เขียนทับประวัติเดิม<Details title="วิธีแก้ไข"><p>อย่าล้างข้อมูลก่อนสำรอง ตรวจสิทธิ์พื้นที่เก็บข้อมูลของเบราว์เซอร์ รายการใหม่อาจไม่ถูกเก็บเมื่อปิดหน้านี้</p></Details></div>}
          {tab === "today" && ready && !store.configured && <SetupBanner onSetup={() => open("profile")}/>}
          {tab === "today" && <EnergySummary summary={summary} profile={store.profile} configured={store.configured} formatKcal={formatKcal} open={open}/>}
          {tab === "today" && <TodayView
            summary={summary} formatKcal={formatKcal} open={open}
            onShowFood={() => setTab("food")} onAddMeal={addMeal} onRemoveFood={removeFood}
            onWaterChange={amount => dispatch({ type: "water/change", date, amount })}
            onRemoveExercise={id => dispatch({ type: "exercise/remove", id })}
          />}
          {tab === "food" && <FoodView
            summary={summary} allEntries={store.entries} date={date} configured={store.configured}
            formatKcal={formatKcal} onAdd={addMeal} onRemove={removeFood}
            onCamera={() => open("camera")} onGoal={() => open("profile")}
            onUpdate={(id, servings) => dispatch({ type: "food/update-servings", id, servings })}
            onUpdateCustom={(id, servings, food) => dispatch({ type: "food/update-custom", id, servings, food })}
            onQuickAdd={(food, selectedMeal) => {
              dispatch({ type: "food/add", entries: [{ id: crypto.randomUUID(), date, meal: selectedMeal, ...food, servings: 1 }] });
              setMeal(selectedMeal); notify(`เพิ่มอาหาร 1 เสิร์ฟใน${selectedMeal}แล้ว`);
            }}
          />}
          {tab === "progress" && <ProgressView store={store} summary={summary} date={date} formatKcal={formatKcal} open={open} onSelectDate={setDate} onShowFood={() => setTab("food")}/>}
          <AppFooter onHelp={() => open("help")}/>
        </main>
      </div>
      <MobileNavigation tab={tab} onTabChange={setTab} open={open} showDrawer={() => setDrawer(true)} drawerOpen={drawer}/>
      {drawer && <MoreDrawer close={() => setDrawer(false)} open={open} theme={theme} setTheme={setTheme}/>}
      {modal && <AppDialogs
        modal={modal} store={store} summary={summary} date={date}
        meal={meal} setMeal={setMeal} formatKcal={formatKcal} dispatch={dispatch}
        close={() => setModal(null)} open={open} notify={notify}
      />}
      <Toast message={toast}/>
    </div>
  );
}
