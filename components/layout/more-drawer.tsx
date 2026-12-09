"use client";

import { Activity, Camera, ChevronRight, Footprints, Layers, Moon, Settings, ShieldCheck, Smartphone, Sun, TrendingUp, UserRound, X } from "lucide-react";
import type { ModalKind, OpenModal, Theme } from "@/features/balanz/types";
import { useDialog } from "@/hooks/use-dialog";

const links = [
  { id: "account" as ModalKind, label: "บัญชี / เข้าสู่ระบบ", icon: UserRound },
  { id: "profile" as ModalKind, label: "เป้าหมายและโปรไฟล์", icon: Settings },
  { id: "health" as ModalKind, label: "การเดินและ Apple Health", icon: Footprints },
  { id: "weight" as ModalKind, label: "บันทึกน้ำหนัก", icon: TrendingUp },
  { id: "exercise" as ModalKind, label: "บันทึกออกกำลังกาย", icon: Activity },
  { id: "camera" as ModalKind, label: "ถ่ายรูปหาแคล", icon: Camera },
];
const themes = [
  { id: "light" as Theme, label: "สว่าง", icon: Sun },
  { id: "dark" as Theme, label: "มืด", icon: Moon },
  { id: "system" as Theme, label: "ตามเครื่อง", icon: Smartphone },
];

export function MoreDrawer({ close, open, theme, setTheme }: {
  close: () => void; open: OpenModal; theme: Theme; setTheme: (theme: Theme) => void;
}) {
  const ref = useDialog(close);
  return (
    <div className="drawer-overlay" onClick={close}>
      <aside className="left-drawer" role="dialog" aria-modal="true" aria-label="เมนูเพิ่มเติม" onClick={event => event.stopPropagation()}>
        <div ref={ref}>
          <header className="dialog-header"><h2><Layers size={21}/>เมนูของคุณ</h2><button className="icon-button" aria-label="ปิดเมนูเพิ่มเติม" onClick={close}><X/></button></header>
          <p className="drawer-description">จัดการเป้าหมายและข้อมูลสุขภาพ</p>
          {links.map(link => <button className="drawer-link" key={link.id} onClick={() => open(link.id)}><link.icon/>{link.label}<ChevronRight size={18}/></button>)}
          <div className="section-divider"/>
          <h3>รูปแบบหน้าจอ</h3>
          <div className="theme-options">
            {themes.map(item => <button key={item.id} className={theme === item.id ? "selected" : ""} aria-pressed={theme === item.id} onClick={() => setTheme(item.id)}><item.icon size={20}/>{item.label}</button>)}
          </div>
          <button className="drawer-link" onClick={() => open("help")}><ShieldCheck/>ข้อมูลและความเป็นส่วนตัว<ChevronRight size={18}/></button>
          <p className="drawer-description">ข้อมูลเก็บในเครื่อง · ไม่มีการซิงก์อัตโนมัติ</p>
        </div>
      </aside>
    </div>
  );
}
