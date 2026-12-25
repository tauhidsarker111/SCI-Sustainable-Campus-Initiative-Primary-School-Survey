"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { InStatement } from "@libsql/client";
import { TAG, type SchoolData } from "@/lib/data";
import { db } from "@/lib/db";
import { meta, PRIORITY, question, section, STATUS } from "@/lib/meta";
import { isAdmin } from "@/lib/session";
import type { Result } from "./actions";

class Bad extends Error {}
const text = (f: FormData, k: string, max = 1500) => {
  const v = String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim();
  if (v.length > max) throw new Bad(`লেখা খুব বড়, সর্বোচ্চ ${max} অক্ষর।`);
  return v || null;
};
/** Accepts Bangla or English digits. */
const num = (f: FormData, k: string, label: string, max: number, decimals = false) => {
  const v = String(f.get(k) ?? "").trim().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "");
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max || (!decimals && !Number.isInteger(n))) throw new Bad(`${label}: ০ থেকে ${max} এর মধ্যে সংখ্যা দিন।`);
  return n;
};

type Change = { item: string; old: unknown; now: unknown };
const show = (v: unknown) => (v === null || v === undefined || v === "" ? null : typeof v === "string" ? v : JSON.stringify(v));

/** Checks the login, runs the edit, records what changed and refreshes the site. */
async function edit(form: FormData, work: (id: string) => Promise<{ run: InStatement[]; changes: Change[]; note?: string }>): Promise<Result> {
  if (!(await isAdmin())) redirect("/admin");
  const id = String(form.get("id") ?? "");
  try {
    if (!(await db().execute({ sql: "SELECT 1 FROM schools WHERE id=?", args: [id] })).rows.length) throw new Bad("বিদ্যালয় পাওয়া যায়নি।");
    const { run, changes, note } = await work(id);
    const real = changes.filter((c) => show(c.old) !== show(c.now));
    if (!real.length) return { ok: "কিছু বদলায়নি।" };
    await db().batch([...run, ...real.map((c) => ({ sql: "INSERT INTO edits (school_id, item, old, new) VALUES (?,?,?,?)", args: [id, c.item, show(c.old), show(c.now)] }))], "write");
    updateTag(TAG);
    return { ok: `সংরক্ষণ হয়েছে। ওয়েবসাইটে এখনই দেখা যাবে।${note ? ` ${note}` : ""}` };
  } catch (e) {
    if (e instanceof Bad) return { error: e.message };
    throw e;
  }
}
const load = async (id: string) => {
  const r = (await db().execute({ sql: "SELECT name, union_code, emis, data FROM schools WHERE id=?", args: [id] })).rows[0];
  return { name: String(r.name), union: String(r.union_code), emis: String(r.emis ?? ""), data: JSON.parse(String(r.data)) as SchoolData };
};

const IND: [keyof SchoolData["ind"], string][] = [["students", "মোট শিক্ষার্থী"], ["girls", "ছাত্রী"], ["boys", "ছাত্র"], ["specialNeeds", "বিশেষ চাহিদাসম্পন্ন"], ["poor", "সহায়তা প্রয়োজন"], ["dropout", "ঝরে পড়ার ঝুঁকি"], ["orphan", "এতিম বা এক অভিভাবক"], ["ethnic", "ক্ষুদ্র নৃগোষ্ঠী বা প্রান্তিক"], ["posts", "শিক্ষকের পদ"], ["teachers", "কর্মরত শিক্ষক"], ["femaleTeachers", "নারী শিক্ষক"], ["maleTeachers", "পুরুষ শিক্ষক"], ["trained", "প্রশিক্ষিত শিক্ষক"]];

export async function saveBasics(form: FormData) {
  return edit(form, async (id) => {
    const s = await load(id), d = s.data, changes: Change[] = [];
    const name = text(form, "name", 200), union = String(form.get("union")), emis = text(form, "emis", 30) ?? "";
    if (!name) throw new Bad("বিদ্যালয়ের নাম দিন।");
    if (!meta.unions.some((u) => u.code === union)) throw new Bad("ইউনিয়ন বেছে নিন।");
    changes.push({ item: "নাম", old: s.name, now: name }, { item: "ইউনিয়ন", old: s.union, now: union }, { item: "ইএমআইএস", old: s.emis, now: emis });
    const next: SchoolData = { ...d, ward: text(form, "ward", 200), address: text(form, "address", 400), headTeacher: text(form, "headTeacher", 200), established: num(form, "established", "প্রতিষ্ঠার বছর", 2100), nationalized: num(form, "nationalized", "জাতীয়করণের বছর", 2100), cleaner: form.get("cleaner") === "1", guard: form.get("guard") === "1", ind: { ...d.ind } };
    for (const [k, l] of [["ward", "ওয়ার্ড"], ["address", "ঠিকানা"], ["headTeacher", "প্রধান শিক্ষক"], ["established", "প্রতিষ্ঠা"], ["nationalized", "জাতীয়করণ"], ["cleaner", "পরিচ্ছন্নতাকর্মী"], ["guard", "নৈশপ্রহরী"]] as const) changes.push({ item: l, old: d[k], now: next[k] });
    for (const [k, l] of IND) { next.ind[k] = num(form, k, l, 20000) ?? 0; changes.push({ item: l, old: d.ind[k], now: next.ind[k] }); }
    const note = next.ind.girls + next.ind.boys !== next.ind.students ? "খেয়াল করুন: ছাত্রী ও ছাত্র যোগ করলে মোট শিক্ষার্থীর সমান হয় না।" : undefined;
    return { run: [{ sql: "UPDATE schools SET name=?, union_code=?, emis=?, data=? WHERE id=?", args: [name, union, emis, JSON.stringify(next), id] }], changes, note };
  });
}

export async function saveCounts(form: FormData) {
  return edit(form, async (id) => {
    const { data: d } = await load(id), changes: Change[] = [], next = { ...d };
    for (const [k, l] of [["enrol", "শ্রেণিভিত্তিক শিক্ষার্থী ২০২৬"], ["enrolPrev", "শ্রেণিভিত্তিক শিক্ষার্থী ২০২৫"], ["catchment", "ক্যাচমেন্ট শিশু"], ["essentials", "সামগ্রী নেই এমন শিক্ষার্থী"]] as const) {
      next[k] = d[k].map((_, i) => [num(form, `${k}.${i}.0`, l, 20000) ?? 0, num(form, `${k}.${i}.1`, l, 20000) ?? 0]);
      changes.push({ item: l, old: d[k], now: next[k] });
    }
    next.marks = d.marks.map((g, i) => g.map((_, j) => num(form, `marks.${i}.${j}`, "গড় নম্বর", 100, true) || null));
    changes.push({ item: "গড় নম্বর", old: d.marks.map((g) => g.map((v) => v || null)), now: next.marks });
    return { run: [{ sql: "UPDATE schools SET data=? WHERE id=?", args: [JSON.stringify(next), id] }], changes };
  });
}

export async function saveSection(form: FormData) {
  return edit(form, async (id) => {
    const sec = section(String(form.get("section")));
    if (!sec) throw new Bad("বিষয় পাওয়া যায়নি।");
    const old = new Map((await db().execute({ sql: "SELECT question_id, status, condition, priority, details, comment FROM answers WHERE school_id=?", args: [id] })).rows.map((r) => [String(r.question_id), r]));
    const run: InStatement[] = [], changes: Change[] = [];
    for (const q of meta.questions.filter((x) => x.section === sec.id && !x.tally)) {
      if (!form.has(`${q.id}.details`)) continue;
      const pick = (k: string, all: object) => { const v = String(form.get(`${q.id}.${k}`) ?? ""); if (v && !(v in all)) throw new Bad("তালিকা থেকে উত্তর বেছে নিন।"); return v || null; };
      const now = { status: pick("status", STATUS), condition: num(form, `${q.id}.condition`, "অবস্থা", 5) || null, priority: pick("priority", PRIORITY), details: text(form, `${q.id}.details`), comment: text(form, `${q.id}.comment`) };
      const o = old.get(q.id), was = { status: o?.status ?? null, condition: o?.condition ?? null, priority: o?.priority ?? null, details: o?.details ?? null, comment: o?.comment ?? null };
      if (JSON.stringify(now) === JSON.stringify(was)) continue;
      changes.push({ item: question(q.id)!.bn, old: was, now });
      run.push({ sql: "INSERT INTO answers (school_id, question_id, status, condition, priority, details, comment) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET status=excluded.status, condition=excluded.condition, priority=excluded.priority, details=excluded.details, comment=excluded.comment", args: [id, q.id, now.status, now.condition, now.priority, now.details, now.comment] });
    }
    return { run, changes };
  });
}

/** Needs are saved as one list: an emptied row is removed, a filled new row is added. */
export async function saveNeeds(form: FormData) {
  return edit(form, async (id) => {
    const old = (await db().execute({ sql: "SELECT rank, need, reason, cost, body FROM needs WHERE school_id=? ORDER BY rank", args: [id] })).rows;
    const run: InStatement[] = [], changes: Change[] = [];
    for (let rank = 1; rank <= 15; rank++) {
      if (!form.has(`${rank}.need`)) continue;
      const now = { need: text(form, `${rank}.need`), reason: text(form, `${rank}.reason`), cost: text(form, `${rank}.cost`, 200), body: text(form, `${rank}.body`, 300) };
      const o = old.find((r) => Number(r.rank) === rank), was = o ? { need: o.need, reason: o.reason, cost: o.cost, body: o.body } : null, empty = !Object.values(now).some(Boolean);
      if (empty && !was) continue;
      if (JSON.stringify(was) === JSON.stringify(now)) continue;
      changes.push({ item: `চাহিদা ${rank}`, old: was, now: empty ? null : now });
      run.push(empty ? { sql: "DELETE FROM needs WHERE school_id=? AND rank=?", args: [id, rank] }
        : { sql: "INSERT INTO needs (school_id, rank, need, reason, cost, body) VALUES (?,?,?,?,?,?) ON CONFLICT DO UPDATE SET need=excluded.need, reason=excluded.reason, cost=excluded.cost, body=excluded.body", args: [id, rank, now.need, now.reason, now.cost, now.body] });
    }
    return { run, changes };
  });
}

const NOTE_TITLES: Record<string, string> = { "15": "চূড়ান্ত মন্তব্য" };
export async function saveNote(form: FormData) {
  return edit(form, async (id) => {
    const key = String(form.get("section") ?? "");
    const o = (await db().execute({ sql: "SELECT title, problems, actions, budget, timeline, body FROM notes WHERE school_id=? AND section=?", args: [id, key] })).rows[0];
    const title = o ? String(o.title) : NOTE_TITLES[key] ?? (key.startsWith("new-") ? section(key.slice(4))?.bn : undefined);
    if (!title) throw new Bad("কোন বিষয়ের মন্তব্য, তা বেছে নিন।");
    const now = { problems: text(form, "problems"), actions: text(form, "actions"), budget: num(form, "budget", "বাজেট", 1e10), timeline: text(form, "timeline", 200), body: text(form, "body", 300) };
    const was = o ? { problems: o.problems, actions: o.actions, budget: o.budget, timeline: o.timeline, body: o.body } : null, empty = !Object.values(now).some((v) => v !== null);
    if (empty && !was) throw new Bad("অন্তত একটি ঘর পূরণ করুন।");
    return {
      changes: [{ item: `মন্তব্য: ${title}`, old: was, now: empty ? null : now }],
      run: [empty ? { sql: "DELETE FROM notes WHERE school_id=? AND section=?", args: [id, key] }
        : { sql: "INSERT INTO notes (school_id, section, title, problems, actions, budget, timeline, body) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET problems=excluded.problems, actions=excluded.actions, budget=excluded.budget, timeline=excluded.timeline, body=excluded.body", args: [id, key, title, now.problems, now.actions, now.budget, now.timeline, now.body] }],
    };
  });
}
