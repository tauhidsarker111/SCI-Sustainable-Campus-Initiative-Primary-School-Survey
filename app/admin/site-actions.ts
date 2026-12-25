"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { InStatement } from "@libsql/client";
import { getUpazila, SITE, TAG, type SchoolData, type Upazila } from "@/lib/data";
import { db } from "@/lib/db";
import { meta } from "@/lib/meta";
import { changePassword, isAdmin, MIN_PASSWORD } from "@/lib/session";
import type { Result } from "./actions";

const guard = async () => { if (!(await isAdmin())) redirect("/admin"); };
const line = (f: FormData, k: string, max = 160) => String(f.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const digits = (v: unknown) => String(v ?? "").trim().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "");
const put = (key: string, value: string): InStatement => ({ sql: "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", args: [key, value] });
const log = (school: string, item: string, old: string | null, now: string | null): InStatement => ({ sql: "INSERT INTO edits (school_id, item, old, new) VALUES (?,?,?,?)", args: [school, item, old, now] });

export async function savePassword(form: FormData): Promise<Result> {
  await guard();
  const next = String(form.get("next") ?? "");
  if (next.length < MIN_PASSWORD) return { error: "নতুন পাসওয়ার্ড অন্তত ১০ অক্ষরের হতে হবে।" };
  if (next.length > 200) return { error: "পাসওয়ার্ড খুব বড়।" };
  if (next !== String(form.get("again") ?? "")) return { error: "নতুন পাসওয়ার্ড দুই ঘরে এক রকম হয়নি।" };
  if (next === String(form.get("current") ?? "")) return { error: "নতুন পাসওয়ার্ড আগেরটির মতোই। অন্য একটি দিন।" };
  const r = await changePassword(String(form.get("current") ?? ""), next);
  if (r === "wait") return { error: "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" };
  if (r === "wrong") return { error: "বর্তমান পাসওয়ার্ড মেলেনি।" };
  await db().execute(log("site", "প্রশাসনের পাসওয়ার্ড", null, "বদলানো হয়েছে"));
  return { ok: "পাসওয়ার্ড বদলানো হয়েছে। এখন থেকে নতুনটি দিয়ে লগইন করুন। অন্য ফোন বা কম্পিউটারে আগের লগইন বন্ধ হয়ে গেছে।" };
}

export async function saveSite(form: FormData): Promise<Result> {
  await guard();
  const now = Object.fromEntries((Object.keys(SITE) as (keyof typeof SITE)[]).map((k) => [k, line(form, k)])) as typeof SITE;
  if (!now.title || !now.byName || !now.devName) return { error: "শিরোনাম ও দুইজনের নাম খালি রাখা যাবে না।" };
  for (const k of ["byUrl", "devUrl"] as const) {
    if (!now[k]) continue;
    const u = URL.parse(now[k]);
    if (!u || !["https:", "http:"].includes(u.protocol)) return { error: "ওয়েবসাইটের পুরো ঠিকানা দিন, যেমন https://example.com/" };
    now[k] = u.href;
  }
  const old = (await db().execute("SELECT value FROM settings WHERE key='site'")).rows[0];
  await db().batch([put("site", JSON.stringify(now)), log("site", "শিরোনাম ও ফুটার", String(old?.value ?? JSON.stringify(SITE)), JSON.stringify(now))], "write");
  updateTag(TAG);
  return { ok: "সংরক্ষণ হয়েছে। সব পাতায় নতুন লেখা দেখা যাবে।" };
}

export async function savePortrait(form: FormData): Promise<Result> {
  await guard();
  const key = String(form.get("key")), file = form.get("photo");
  if (!["uno", "developer"].includes(key)) return { error: "কার ছবি, তা বোঝা যায়নি।" };
  if (!(file instanceof File) || file.size > 600_000) return { error: "ছবিটি পড়া যায়নি বা খুব বড়।" };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) return { error: "শুধু ছবি যোগ করা যাবে।" };
  await db().batch([
    { sql: "INSERT INTO assets (key, mime, bytes) VALUES (?, 'image/jpeg', ?) ON CONFLICT(key) DO UPDATE SET mime=excluded.mime, bytes=excluded.bytes", args: [key, bytes] },
    put(`asset:${key}`, String(Date.now())), log("site", key === "uno" ? "বাস্তবায়নকারীর ছবি" : "ডেভেলপারের ছবি", null, "বদলানো হয়েছে"),
  ], "write");
  updateTag(TAG);
  return { ok: "ছবি বদলানো হয়েছে।" };
}

export async function saveUpazila(form: FormData): Promise<Result> {
  await guard();
  const old = await getUpazila();
  const n = (k: string, max: number) => { const v = Number(digits(form.get(k)) || 0); if (!Number.isInteger(v) || v < 0 || v > max) throw new RangeError(k); return v; };
  let now: Upazila;
  try {
    const parts = old.disability.slice(0, -1).map(([l], i): [string, number] => [l, n(`d.${i}`, 100_000)]);
    now = { disability: [...parts, [old.disability.at(-1)![0], parts.reduce((t, p) => t + p[1], 0)]],
      tallies: Object.fromEntries(Object.entries(old.tallies).map(([q, t]) => [q, Object.fromEntries(Object.keys(t).map((k) => [k, n(`${q}.${k}`, 1000)])) as typeof t])) };
  } catch (e) { if (e instanceof RangeError) return { error: "সব ঘরে ০ বা তার বেশি পূর্ণসংখ্যা দিন।" }; throw e; }
  if (JSON.stringify(now) === JSON.stringify(old)) return { ok: "কিছু বদলায়নি।" };
  await db().batch([put("upazila", JSON.stringify(now)), log("site", "উপজেলার মোট তথ্য", JSON.stringify(old), JSON.stringify(now))], "write");
  updateTag(TAG);
  return { ok: "সংরক্ষণ হয়েছে।" };
}

export async function addSchool(form: FormData): Promise<Result> {
  await guard();
  const name = line(form, "name", 200), union = String(form.get("union")), emis = digits(form.get("emis")).slice(0, 30);
  if (!name) return { error: "বিদ্যালয়ের নাম দিন।" };
  if (!meta.unions.some((u) => u.code === union)) return { error: "ইউনিয়ন বেছে নিন।" };
  if (emis && (await db().execute({ sql: "SELECT 1 FROM schools WHERE emis=?", args: [emis] })).rows.length) return { error: "এই ইএমআইএস কোডের বিদ্যালয় আগে থেকেই আছে।" };
  const last = (await db().execute("SELECT max(CAST(substr(id, 4) AS INTEGER)) AS n FROM schools")).rows[0].n;
  const id = `sci${String(Number(last ?? 0) + 1).padStart(4, "0")}`, zero = (k: number) => Array.from({ length: k }, (): [number, number] => [0, 0]);
  const data: SchoolData = { ward: null, address: null, established: null, nationalized: null, headTeacher: null, cleaner: false, guard: false,
    ind: { students: 0, girls: 0, boys: 0, specialNeeds: 0, poor: 0, dropout: 0, orphan: 0, ethnic: 0, posts: 0, teachers: 0, femaleTeachers: 0, maleTeachers: 0, trained: 0 },
    enrol: zero(meta.grades.length), enrolPrev: zero(meta.grades.length), catchment: zero(meta.catchment.length), essentials: zero(meta.essentials.length), marks: Array.from({ length: 5 }, () => meta.subjects.map(() => null)) };
  await db().batch([
    { sql: "INSERT INTO schools (id, name, union_code, emis, loc, data) VALUES (?,?,?,?,'missing',?)", args: [id, name, union, emis, JSON.stringify(data)] }, log(id, "নতুন বিদ্যালয়", null, name),
  ], "write");
  updateTag(TAG);
  redirect(`/admin?school=${id}`);
}

/** Takes a school off the website or puts it back. Nothing is deleted. */
export async function showSchool(form: FormData) {
  await guard();
  const id = String(form.get("id")), hide = form.get("hide") === "1";
  await db().batch([{ sql: "UPDATE schools SET hidden=? WHERE id=?", args: [hide ? 1 : 0, id] }, log(id, "ওয়েবসাইটে দেখানো", hide ? "দেখানো হচ্ছিল" : "সরানো ছিল", hide ? "সরানো হয়েছে" : "ফিরিয়ে আনা হয়েছে")], "write");
  updateTag(TAG);
}
