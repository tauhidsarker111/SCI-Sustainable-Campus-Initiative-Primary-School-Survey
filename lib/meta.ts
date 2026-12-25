import raw from "@/data/meta.json";

export type Status = "yes" | "partial" | "no" | "not_observed" | "na";
export type Priority = "critical" | "high" | "medium" | "low";
export type Question = { id: string; section: string; bn: string; en: string; negative: boolean;
  /** Only upazila totals are public, because a single child could be recognised at school level. */
  tally?: Record<Status, number> & { critical: number; high: number } };
export type Section = { id: string; bn: string; full: string; en: string };
export type Union = { code: string; bn: string; en: string };

export const meta = raw as unknown as {
  unions: Union[]; sections: Section[]; questions: Question[]; grades: string[];
  catchment: string[]; essentials: string[]; disability: [string, number][]; subjects: string[];
};
export const unionName = (code: string) => meta.unions.find((u) => u.code === code)?.bn ?? code;
export const question = (id: string) => meta.questions.find((q) => q.id === id);
export const section = (id: string) => meta.sections.find((s) => s.id === id);

const digits = "০১২৩৪৫৬৭৮৯";
/** Numbers in Bangla digits, with South Asian grouping. */
export const bn = (n: number | string, decimals = 0) =>
  (typeof n === "number" ? n.toLocaleString("en-IN", { maximumFractionDigits: decimals }) : n).replace(/\d/g, (d) => digits[+d]);
export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const STATUS: Record<Status, string> = { yes: "হ্যাঁ / আছে", partial: "আংশিক", no: "না / নেই", not_observed: "দেখা হয়নি", na: "প্রযোজ্য নয়" };
export const PRIORITY: Record<Priority, string> = { critical: "সংকটজনক", high: "উচ্চ", medium: "মাঝারি", low: "নিম্ন" };
export const CONDITION = ["", "অত্যন্ত দুর্বল", "দুর্বল", "মাঝারি", "ভালো", "অত্যন্ত ভালো"];
export const LOC: Record<string, string> = { survey: "জরিপের জিপিএস", search: "ওয়েব সার্চে পাওয়া, যাচাই বাকি", approx: "আনুমানিক, যাচাই বাকি", missing: "অবস্থান দেওয়া হয়নি", admin: "প্রশাসন যাচাই করেছে" };

export type Tone = "good" | "mid" | "bad" | "none";
/** What an answer means: for negative questions ("is there a crack?") yes is the bad answer. */
export function tone(status: string | null | undefined, negative: boolean): Tone {
  if (status === "partial") return "mid";
  if (status === "yes") return negative ? "bad" : "good";
  if (status === "no") return negative ? "good" : "bad";
  return "none";
}
export const SIGN: Record<Tone, string> = { good: "✓", mid: "~", bad: "!", none: "–" };
