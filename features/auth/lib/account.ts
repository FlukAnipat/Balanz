export function accountDisplayName(metadata: unknown) {
  if (!metadata || typeof metadata !== "object") return "บัญชีของคุณ";
  const value = (metadata as Record<string, unknown>).display_name;
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 40) : "บัญชีของคุณ";
}
