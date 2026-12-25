"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { TAG } from "@/lib/data";
import { db } from "@/lib/db";
import { inKaliganj } from "@/lib/place";
import { isAdmin, login, logout } from "@/lib/session";

export type Result = { ok?: string; error?: string };
const guard = async () => { if (!(await isAdmin())) redirect("/admin"); };

export async function signIn(_: Result, form: FormData): Promise<Result> {
  const r = await login(String(form.get("password") ?? ""));
  if (r === "wait") return { error: "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" };
  if (r === "wrong") return { error: "পাসওয়ার্ড মেলেনি।" };
  redirect("/admin");
}
export async function signOut() { await logout(); redirect("/"); }

export async function saveLocation(_: Result, form: FormData): Promise<Result> {
  await guard();
  const id = String(form.get("id")), lat = Number(form.get("lat")), lng = Number(form.get("lng"));
  if (!inKaliganj(lat, lng)) return { error: "এই অবস্থান কালীগঞ্জ উপজেলার বাইরে। আবার দেখুন।" };
  const old = (await db().execute({ sql: "SELECT lat, lng FROM schools WHERE id=?", args: [id] })).rows[0];
  if (!old) return { error: "বিদ্যালয় পাওয়া যায়নি।" };
  await db().batch([
    { sql: "INSERT INTO location_log (school_id, old_lat, old_lng, new_lat, new_lng) VALUES (?,?,?,?,?)", args: [id, old.lat, old.lng, lat, lng] },
    { sql: "UPDATE schools SET lat=?, lng=?, loc='admin' WHERE id=?", args: [lat, lng, id] },
  ], "write");
  updateTag(TAG);
  return { ok: "অবস্থান সংরক্ষণ হয়েছে। মানচিত্রে এখন নতুন জায়গায় দেখাবে।" };
}

const KINDS: [string, (b: Buffer) => boolean][] = [
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/webp", (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"],
];
export async function addPhoto(form: FormData): Promise<Result> {
  await guard();
  const file = form.get("photo"), id = String(form.get("id")), section = String(form.get("section") || "") || null;
  if (!(file instanceof File) || file.size > 1_500_000) return { error: "ছবিটি পড়া যায়নি বা খুব বড়।" };
  const bytes = Buffer.from(await file.arrayBuffer()), mime = KINDS.find(([, is]) => is(bytes))?.[0];
  if (!mime) return { error: "শুধু ছবি যোগ করা যাবে।" };
  if (!(await db().execute({ sql: "SELECT 1 FROM schools WHERE id=?", args: [id] })).rows.length) return { error: "বিদ্যালয় পাওয়া যায়নি।" };
  await db().execute({ sql: "INSERT INTO photos (school_id, section, mime, bytes, approved) VALUES (?,?,?,?,1)", args: [id, section, mime, bytes] });
  updateTag(TAG);
  return { ok: "ছবি যোগ হয়েছে।" };
}
export async function reviewPhoto(form: FormData) {
  await guard();
  const id = Number(form.get("photo")), act = form.get("act");
  if (act === "delete") await db().execute({ sql: "DELETE FROM photos WHERE id=?", args: [id] });
  else await db().execute({ sql: "UPDATE photos SET approved=? WHERE id=?", args: [act === "show" ? 1 : 0, id] });
  updateTag(TAG);
}
export async function approveAll(form: FormData) {
  await guard();
  await db().execute({ sql: "UPDATE photos SET approved=1 WHERE school_id=?", args: [String(form.get("id"))] });
  updateTag(TAG);
}
export async function toggleText(form: FormData) {
  await guard();
  const id = String(form.get("id")), key = String(form.get("key")), hidden = form.get("hide") === "1" ? 1 : 0;
  const sql = { answer: "UPDATE answers SET hidden=? WHERE school_id=? AND question_id=?", need: "UPDATE needs SET hidden=? WHERE school_id=? AND rank=?", note: "UPDATE notes SET hidden=? WHERE school_id=? AND section=?" }[String(form.get("kind"))];
  if (sql) await db().execute({ sql, args: [hidden, id, key] });
  updateTag(TAG);
}
