import i18n from "@/i18n";
import type { Challenge, Unit } from "./types";

export function fmtDate(iso: string): string {
  const d = iso.length === 10 ? new Date(iso + "T12:00:00") : new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}

export function fmtNum(n: number): string {
  return new Intl.NumberFormat(i18n.language === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 1 }).format(n);
}

export function title(c: { title_de: string; title_en: string }): string {
  return i18n.language === "en" ? c.title_en : c.title_de;
}

export function description(c: Challenge): string {
  return i18n.language === "en" ? c.description_en : c.description_de;
}

export function unitLabel(u: Unit | string): string {
  return i18n.t(`units.${u}`);
}

export function fmtMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat(i18n.language === "en" ? "en-GB" : "de-DE", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 15));
}

export function timeAgo(iso: string): string {
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso);
  const diff = Math.max(0, (Date.now() - new Date(hasTz ? iso : iso + "Z").getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
  if (diff < 3600) return rtf.format(-Math.max(1, Math.round(diff / 60)), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  return rtf.format(-Math.round(diff / 86400), "day");
}

export const HERO =
  "https://static.prod-images.emergentagent.com/jobs/dc66609f-945c-4290-98b5-2458064d7e97/images/1a9f72ca8203c016cd939aa7076c00f9822e7d918fc394c28a772891a56a716c.jpeg";
export const MEDAL =
  "https://static.prod-images.emergentagent.com/jobs/dc66609f-945c-4290-98b5-2458064d7e97/images/23afeb4e44f1e1048216f319fcc60c8df554d0049f6b30f0aee3b4ccb1522947.jpeg";
