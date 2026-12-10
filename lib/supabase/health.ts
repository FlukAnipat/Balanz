"use client";

import { getSupabaseBrowser } from "./browser";
import { restoreStore } from "../storage";
import type { CloudTransport } from "../health-cloud";

export function healthTransport(userId: string): CloudTransport {
  const client = getSupabaseBrowser();
  if (!client) throw new Error("ยังเชื่อมต่อบัญชีไม่ได้");
  async function checkAccount() {
    const { data, error } = await client!.auth.getUser();
    if (error || data.user?.id !== userId) throw new Error("กรุณาเข้าสู่ระบบใหม่");
  }
  return {
    async load() {
      await checkAccount();
      const { data, error } = await client.from("health_stores").select("revision,data").eq("user_id", userId).maybeSingle();
      if (error) throw new Error("เชื่อมต่อข้อมูลไม่ได้");
      if (!data) return null;
      if (!Number.isSafeInteger(data.revision) || data.revision < 1) throw new Error("รุ่นข้อมูลไม่ถูกต้อง");
      return { revision: data.revision, store: restoreStore(JSON.stringify(data.data)) };
    },
    async save(revision, batchId, store) {
      await checkAccount();
      const { data, error } = await client.rpc("save_health_store", {
        expected_user_id: userId, expected_revision: revision, batch_id: batchId, next_data: store,
      });
      if (error) throw new Error("บันทึกออนไลน์ไม่สำเร็จ");
      if (data?.status !== "applied" && data?.status !== "conflict") throw new Error("ตรวจสถานะการบันทึกไม่ได้");
      return data.status;
    },
  };
}
