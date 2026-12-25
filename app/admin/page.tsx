import type { Metadata } from "next";
import Link from "next/link";
import { LocationForm, LoginForm, PhotoUpload } from "@/components/AdminForms";
import { getSchools } from "@/lib/data";
import { db } from "@/lib/db";
import { bn, LOC, meta, question, section, unionName } from "@/lib/meta";
import { adminReady, isAdmin } from "@/lib/session";
import { approveAll, reviewPhoto, signOut, toggleText } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "প্রশাসন", robots: { index: false } };
const ORDER: Record<string, number> = { missing: 0, approx: 1, search: 2, survey: 3, admin: 4 };

export default async function Admin({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  if (!(await isAdmin())) return (
    <div className="wrap narrow"><h1>প্রশাসন লগইন</h1>
      {adminReady() ? <LoginForm /> : <p className="warn">এখনো পাসওয়ার্ড ঠিক করা হয়নি। .env.local ফাইলে (বা Vercel-এর Environment Variables-এ) ADMIN_PASSWORD দিন, অন্তত ১০ অক্ষর।</p>}</div>);
  const { school = "" } = await searchParams;
  const schools = await getSchools(), s = schools.find((x) => x.id === school);
  const pending = new Map((await db().execute("SELECT school_id, count(*) AS n FROM photos WHERE approved=0 GROUP BY 1")).rows.map((r) => [String(r.school_id), Number(r.n)]));
  const list = [...schools].sort((a, b) => ORDER[a.loc] - ORDER[b.loc] || a.id.localeCompare(b.id));
  if (!s) return (
    <div className="wrap"><div className="split"><h1>প্রশাসন</h1><form action={signOut}><button className="btn ghost">লগআউট</button></form></div>
      <p className="lead">যেসব বিদ্যালয়ের অবস্থান ঠিক করা দরকার, সেগুলো আগে আছে। {[...pending.values()].reduce((a, b) => a + b, 0) > 0 && `${bn([...pending.values()].reduce((a, b) => a + b, 0))}টি ছবি অনুমোদনের অপেক্ষায়।`}</p>
      <div className="scroll"><table><thead><tr><th scope="col">বিদ্যালয়</th><th scope="col">ইউনিয়ন</th><th scope="col">অবস্থান</th><th scope="col">অপেক্ষমাণ ছবি</th></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}><th scope="row"><Link href={`/admin?school=${x.id}`}>{x.name}</Link></th><td>{unionName(x.union)}</td><td><span className={`loc ${x.loc}`}>{LOC[x.loc]}</span></td><td className="n">{bn(pending.get(x.id) ?? 0)}</td></tr>)}</tbody></table></div></div>);

  const q = (sql: string) => db().execute({ sql, args: [s.id] }).then((r) => r.rows);
  const [photos, answers, needs, notes] = await Promise.all([
    q("SELECT id, question_id, section, approved FROM photos WHERE school_id=? ORDER BY approved, id"),
    q("SELECT question_id AS k, details, comment, hidden FROM answers WHERE school_id=? AND (details IS NOT NULL OR comment IS NOT NULL)"),
    q("SELECT rank AS k, need, reason, hidden FROM needs WHERE school_id=?"),
    q("SELECT section AS k, title, problems, actions, hidden FROM notes WHERE school_id=?")]);
  const texts = [...needs.map((r) => ({ kind: "need", k: String(r.k), head: `চাহিদা ${bn(Number(r.k))}`, body: [r.need, r.reason], hidden: !!r.hidden })),
    ...notes.map((r) => ({ kind: "note", k: String(r.k), head: String(r.title), body: [r.problems, r.actions], hidden: !!r.hidden })),
    ...answers.map((r) => ({ kind: "answer", k: String(r.k), head: question(String(r.k))?.bn ?? String(r.k), body: [r.details, r.comment], hidden: !!r.hidden }))];
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/admin">প্রশাসন</Link></p>
      <h1>{s.name}</h1><p className="lead">{s.address}. <Link href={`/schools/${s.id}`}>ওয়েবসাইটে দেখুন</Link></p>
      <section><h2>অবস্থান</h2><p className="count">এখন: {LOC[s.loc]}</p><LocationForm id={s.id} name={s.name} union={s.union} lat={s.lat} lng={s.lng} /></section>
      <section><h2>ছবি</h2><p className="lead">শিশুদের মুখ চেনা যায় এমন ছবি প্রকাশের আগে অভিভাবকের সম্মতি আছে কি না দেখুন।</p>
        <PhotoUpload id={s.id} sections={meta.sections.map((x) => [x.id, x.bn])} />
        {photos.some((p) => !p.approved) && <form action={approveAll}><input type="hidden" name="id" value={s.id} /><button className="btn ghost">সব ছবি অনুমোদন করুন</button></form>}
        <div className="gallery">{photos.map((p) => <figure key={String(p.id)} className={p.approved ? "" : "wait"}><img src={`/api/photo/${p.id}`} alt="" loading="lazy" /><figcaption>{question(String(p.question_id))?.bn ?? section(String(p.section))?.bn ?? "সাধারণ ছবি"}</figcaption>
          <form action={reviewPhoto}><input type="hidden" name="photo" value={String(p.id)} /><button name="act" value={p.approved ? "hide" : "show"}>{p.approved ? "লুকান" : "অনুমোদন"}</button><button name="act" value="delete">মুছুন</button></form></figure>)}</div></section>
      <section><h2>লেখা</h2><p className="lead">কোনো লেখা প্রকাশের উপযুক্ত না হলে লুকান। তথ্য মুছে যাবে না।</p>
        <ul className="texts">{texts.map((t) => <li key={t.kind + t.k} className={t.hidden ? "off" : ""}><div><b>{t.head}</b>{t.body.filter(Boolean).map((b, i) => <span key={i}>{String(b)}</span>)}</div>
          <form action={toggleText}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="kind" value={t.kind} /><input type="hidden" name="key" value={t.k} /><button name="hide" value={t.hidden ? "0" : "1"}>{t.hidden ? "দেখান" : "লুকান"}</button></form></li>)}</ul></section>
    </div>
  );
}
