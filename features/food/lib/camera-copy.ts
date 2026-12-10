export function cameraErrorTitle(error: string) {
  if (/load failed|failed to fetch|networkerror|network request failed/i.test(error)) return "เชื่อมต่อไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง";
  if (/โควตา|429|เรียกเร็ว/.test(error)) return "วิเคราะห์ครบโควตาชั่วคราว ลองใหม่ภายหลัง";
  if (/เข้าสู่ระบบ|บัญชี/.test(error)) return "กรุณาเข้าสู่ระบบก่อนวิเคราะห์";
  if (/ไม่พบอาหาร/.test(error)) return "ไม่พบอาหาร ลองถ่ายให้เห็นทั้งจาน";
  if (/HTTP|API key|schema|โมเดล|ผู้ให้บริการ|ตรวจผลวิเคราะห์|คำตอบ|รูปแบบ|อ่านคำตอบ|บริการ AI/.test(error)) return "วิเคราะห์ไม่สำเร็จ กรุณาลองอีกครั้ง";
  return error;
}
