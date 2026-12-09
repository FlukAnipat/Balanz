export const formatNumber = (value: number) => Math.round(value).toLocaleString("en-US");

export function formatDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("th-TH", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export function offsetDate(date: string, offset: number) {
  const value = new Date(date + "T12:00:00");
  value.setDate(value.getDate() + offset);
  // Keep dates in the user's local calendar, not UTC.
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}
