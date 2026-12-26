/** Dates are stored as UTC midnight, so compare and print them as plain calendar days. */
export function toIso(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function localToday() {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Whole days from `today` to `date` — negative when the date has passed. */
export function daysUntil(date: Date, today: string) {
  return Math.round((Date.parse(isoDay(date)) - Date.parse(today)) / 86_400_000);
}

export function formatDay(date: Date, today: string) {
  // "Jan 4" is clear in December; only add the year when the date is far off.
  const near = Math.abs(daysUntil(date, today)) < 180;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: near ? undefined : "numeric",
    timeZone: "UTC",
  });
}

/** "Today", "Tomorrow", "3d late", otherwise the calendar date. */
export function formatDue(date: Date, today: string) {
  const days = daysUntil(date, today);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 0 && days >= -30) return `${-days}d late`;
  return formatDay(date, today);
}

export function formatFileSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatMoney(amount: number) {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** Browsers call Photoshop and similar files "image/…" too, but can't draw them. */
export function isViewableImage(mimeType: string | null) {
  return /^image\/(?!vnd\.adobe|x-photoshop|photoshop|psd|x-psd|tiff|x-eps)/.test(mimeType ?? "");
}
