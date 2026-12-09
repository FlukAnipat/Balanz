"use client";

import { Camera, ChevronRight, CircleHelp, Footprints, Home, Leaf, Menu, Moon, Settings, Sun, TrendingUp, Utensils } from "lucide-react";
import { TAB_LABELS } from "@/features/balanz/constants";
import type { OpenModal, Tab } from "@/features/balanz/types";

const tabs = [
  { id: "today" as Tab, icon: Home },
  { id: "food" as Tab, icon: Utensils },
  { id: "progress" as Tab, icon: TrendingUp },
];
type NavigationProps = { tab: Tab; onTabChange: (tab: Tab) => void; open: OpenModal };

export function DesktopNavigation({ tab, onTabChange, open }: NavigationProps) {
  return (
    <aside className="desktop-nav">
      <a href="/" className="brand"><span><Leaf size={23}/></span>balanz<span className="brand-dot">.</span></a>
      <p className="nav-caption">สุขภาพดี ในแบบของคุณ</p>
      <nav aria-label="เมนูหลักบนคอมพิวเตอร์">
        {tabs.map(item => (
          <button key={item.id} className={`nav-item ${tab === item.id ? "active" : ""}`} aria-current={tab === item.id ? "page" : undefined} onClick={() => onTabChange(item.id)}>
            <item.icon size={21}/>{TAB_LABELS[item.id]}
          </button>
        ))}
        <button className="nav-item" onClick={() => open("health")}><Footprints size={21}/>การเดินและ Apple Health</button>
      </nav>
      <button className="button primary camera-desktop" onClick={() => open("camera")}><Camera size={20}/>ถ่ายรูปอาหาร</button>
      <div className="nav-bottom">
        <div className="gentle-note"><Leaf size={20}/><p>ไม่ต้องเป๊ะทุกวัน<br/><strong>แค่กลับมาดูแลตัวเอง</strong></p></div>
        <button className="nav-item" onClick={() => open("profile")}><Settings size={20}/>เป้าหมายและตั้งค่า</button>
        <button className="nav-item" onClick={() => open("help")}><CircleHelp size={20}/>ข้อมูลและความเป็นส่วนตัว</button>
        <span className="local-status"><i/>ข้อมูลเก็บในเครื่องของคุณ</span>
      </div>
    </aside>
  );
}

export function Topbar({ tab, name, dark, toggleTheme, open, showDrawer }: {
  tab: Tab; name: string; dark: boolean; toggleTheme: () => void; open: OpenModal; showDrawer: () => void;
}) {
  return (
    <header className="topbar">
      <span className="mobile-brand"><Leaf size={21}/>balanz.</span>
      <span className="desktop-breadcrumb">พื้นที่สุขภาพของคุณ <ChevronRight size={15}/>{TAB_LABELS[tab]}</span>
      <div className="topbar-actions">
        <button className="icon-button theme-toggle" aria-label={dark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"} onClick={toggleTheme}>
          {dark ? <Sun size={21}/> : <Moon size={21}/>}
        </button>
        <button className="profile-avatar" onClick={() => open("profile")} aria-label="แก้ไขโปรไฟล์">{name === "คุณ" ? "B" : name.slice(0, 1)}</button>
        <button className="icon-button desktop-more" aria-label="เปิดเมนูเพิ่มเติมบนคอมพิวเตอร์" onClick={showDrawer}><Menu size={21}/></button>
      </div>
    </header>
  );
}

export function MobileNavigation({ tab, onTabChange, open, showDrawer, drawerOpen }: NavigationProps & { showDrawer: () => void; drawerOpen: boolean }) {
  return (
    <nav className="bottom-nav" aria-label="เมนูหลักบนมือถือ">
      <button className={tab === "today" ? "active" : ""} aria-current={tab === "today" ? "page" : undefined} onClick={() => onTabChange("today")}><Home size={22}/><span>วันนี้</span></button>
      <button className={tab === "food" ? "active" : ""} aria-current={tab === "food" ? "page" : undefined} onClick={() => onTabChange("food")}><Utensils size={22}/><span>อาหาร</span></button>
      <button className="bottom-camera" onClick={() => open("camera")} aria-label="เปิดกล้องถ่ายอาหาร"><span><Camera size={24}/></span><small>ถ่ายอาหาร</small></button>
      <button className={tab === "progress" ? "active" : ""} aria-current={tab === "progress" ? "page" : undefined} onClick={() => onTabChange("progress")}><TrendingUp size={22}/><span>สถิติ</span></button>
      <button onClick={showDrawer} aria-label="เปิดเมนูเพิ่มเติม" aria-expanded={drawerOpen}><Menu size={22}/><span>เพิ่มเติม</span></button>
    </nav>
  );
}
