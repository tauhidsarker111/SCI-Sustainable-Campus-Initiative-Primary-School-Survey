import type { Metadata } from "next";
import Link from "next/link";
import { LocationForm, LoginForm, PhotoUpload } from "@/components/AdminForms";
import { getAllSchools } from "@/lib/data";
import { db } from "@/lib/db";
import { bn, CONDITION, LOC, meta, PRIORITY, question, section, STATUS, unionName } from "@/lib/meta";
import { adminReady, isAdmin } from "@/lib/session";
import EditForm from "@/components/EditForm";
import { saveBasics, saveCounts, saveNeeds, saveNote, saveSection } from "./edit-actions";
import { addSchool, showSchool } from "./site-actions";
import { approveAll, reviewPhoto, signOut, toggleText } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "প্রশাসন", robots: { index: false } };
const IND = [["students", "মোট শিক্ষার্থী"], ["girls", "ছাত্রী"], ["boys", "ছাত্র"], ["specialNeeds", "বিশেষ চাহিদাসম্পন্ন"], ["poor", "সহায়তা প্রয়োজন"], ["dropout", "ঝরে পড়ার ঝুঁকি"], ["orphan", "এতিম বা এক অভিভাবক"], ["ethnic", "ক্ষুদ্র নৃগোষ্ঠী বা প্রান্তিক"], ["posts", "শিক্ষকের পদ"], ["teachers", "কর্মরত শিক্ষক"], ["femaleTeachers", "নারী শিক্ষক"], ["maleTeachers", "পুরুষ শিক্ষক"], ["trained", "প্রশিক্ষিত শিক্ষক"]] as const;
type V = string | number | null | undefined;
const F = ({ n, l, v, wide }: { n: string; l: string; v: V; wide?: boolean }) => <label className={`field${wide ? " wide" : ""}`}><span>{l}</span><input name={n} defaultValue={v ?? ""} /></label>;
const N = ({ n, l, v }: { n: string; l: string; v: V }) => <label className="field"><span>{l}</span><input name={n} inputMode="decimal" defaultValue={v ?? ""} /></label>;
const T = ({ n, l, v }: { n: string; l: string; v: V }) => <label className="field"><span>{l}</span><textarea name={n} defaultValue={v ?? ""} /></label>;
const S = ({ n, l, v, o, none }: { n: string; l: string; v: V; o: [string, string][]; none?: string }) => <label className="field"><span>{l}</span><select name={n} defaultValue={v ?? ""}>{none !== undefined && <option value="">{none}</option>}{o.map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></label>;
/** A new key gives the fields the saved values again after each save. */
const keyOf = (v: unknown) => JSON.stringify(v);
const ORDER: Record<string, number> = { missing: 0, approx: 1, search: 2, survey: 3, admin: 4 };

export default async function Admin({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  if (!(await isAdmin())) return (
    <div className="wrap narrow"><h1>প্রশাসন লগইন</h1>
      {adminReady() ? <LoginForm /> : <p className="warn">এখনো পাসওয়ার্ড ঠিক করা হয়নি। .env.local ফাইলে (বা Vercel-এর Environment Variables-এ) ADMIN_PASSWORD দিন, অন্তত ১০ অক্ষর।</p>}</div>);
  const { school = "" } = await searchParams;
  const schools = await getAllSchools(), s = schools.find((x) => x.id === school);
  const pending = new Map((await db().execute("SELECT school_id, count(*) AS n FROM photos WHERE approved=0 GROUP BY 1")).rows.map((r) => [String(r.school_id), Number(r.n)]));
  const list = [...schools].sort((a, b) => ORDER[a.loc] - ORDER[b.loc] || a.id.localeCompare(b.id));
  if (!s) return (
    <div className="wrap"><div className="split"><h1>প্রশাসন</h1><div className="acts"><Link className="btn" href="/admin/settings">ওয়েবসাইটের তথ্য ও পাসওয়ার্ড</Link><form action={signOut}><button className="btn ghost">লগআউট</button></form></div></div>
      <p className="lead">বিদ্যালয়ের নামে চাপ দিয়ে যেকোনো তথ্য বদলান। যাদের অবস্থান ঠিক করা দরকার, তারা আগে আছে। {[...pending.values()].reduce((a, b) => a + b, 0) > 0 && `${bn([...pending.values()].reduce((a, b) => a + b, 0))}টি ছবি অনুমোদনের অপেক্ষায়।`}</p>
      <details><summary>নতুন বিদ্যালয় যোগ করুন</summary><EditForm action={addSchool} id="new" button="যোগ করে তথ্য লিখুন"><div className="grid"><F n="name" l="বিদ্যালয়ের নাম" v="" wide /><S n="union" l="ইউনিয়ন" v="" none="বেছে নিন" o={meta.unions.map((u) => [u.code, u.bn])} /><F n="emis" l="ইএমআইএস কোড" v="" /></div></EditForm></details>
      <div className="scroll"><table><thead><tr><th scope="col">বিদ্যালয়</th><th scope="col">ইউনিয়ন</th><th scope="col">অবস্থান</th><th scope="col">অপেক্ষমাণ ছবি</th></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}><th scope="row"><Link href={`/admin?school=${x.id}`}>{x.name}</Link>{x.hidden && <small>ওয়েবসাইট থেকে সরানো</small>}</th><td>{unionName(x.union)}</td><td><span className={`loc ${x.loc}`}>{LOC[x.loc]}</span></td><td className="n">{bn(pending.get(x.id) ?? 0)}</td></tr>)}</tbody></table></div></div>);

  const q = (sql: string) => db().execute({ sql, args: [s.id] }).then((r) => r.rows);
  const [photos, answers, needs, notes, log] = await Promise.all([
    q("SELECT id, question_id, section, approved FROM photos WHERE school_id=? ORDER BY approved, id"),
    q("SELECT question_id AS k, status, condition, priority, details, comment, hidden FROM answers WHERE school_id=?"),
    q("SELECT rank AS k, need, reason, cost, body, hidden FROM needs WHERE school_id=? ORDER BY rank"),
    q("SELECT section AS k, title, problems, actions, budget, timeline, body, hidden FROM notes WHERE school_id=?"),
    q("SELECT id, item, old, new, at FROM edits WHERE school_id=? ORDER BY id DESC LIMIT 15")]);
  const ans = new Map(answers.map((r) => [String(r.k), r]));
  const pairs = (name: "enrol" | "enrolPrev" | "catchment" | "essentials", title: string, labels: string[]) => <div className="scroll"><table className="pairs"><thead><tr><th scope="col">{title}</th><th scope="col">ছাত্র</th><th scope="col">ছাত্রী</th></tr></thead><tbody>{labels.map((l, i) => <tr key={l}><th scope="row">{l}</th>{[0, 1].map((j) => <td key={j}><input name={`${name}.${i}.${j}`} inputMode="numeric" aria-label={`${title}, ${l}, ${j ? "ছাত্রী" : "ছাত্র"}`} defaultValue={s[name][i][j]} /></td>)}</tr>)}</tbody></table></div>;
  const texts = [...needs.map((r) => ({ kind: "need", k: String(r.k), head: `চাহিদা ${bn(Number(r.k))}`, body: [r.need, r.reason], hidden: !!r.hidden })),
    ...notes.map((r) => ({ kind: "note", k: String(r.k), head: String(r.title), body: [r.problems, r.actions], hidden: !!r.hidden })),
    ...answers.filter((r) => r.details || r.comment).map((r) => ({ kind: "answer", k: String(r.k), head: question(String(r.k))?.bn ?? String(r.k), body: [r.details, r.comment], hidden: !!r.hidden }))];
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/admin">প্রশাসন</Link></p>
      <h1>{s.name}</h1><p className="lead">{s.address}. <Link href={`/schools/${s.id}`}>ওয়েবসাইটে দেখুন</Link></p>
      <nav className="jump" aria-label="এই পাতায়"><a href="#basics">মূল তথ্য</a><a href="#counts">শ্রেণি ও সংখ্যা</a><a href="#answers">প্রশ্নের উত্তর</a><a href="#needs">চাহিদা</a><a href="#notes">মন্তব্য</a><a href="#place">অবস্থান</a><a href="#photos">ছবি</a><a href="#hide">লেখা লুকানো</a><a href="#log">পরিবর্তনের তালিকা</a></nav>
      {s.hidden && <p className="warn">এই বিদ্যালয়টি এখন ওয়েবসাইটে দেখানো হচ্ছে না।</p>}
      <p className="warn">এখানে যা লিখবেন তা সবার জন্য প্রকাশিত হবে। শিক্ষার্থীর নাম, ফোন নম্বর বা ব্যক্তিগত তথ্য লিখবেন না।</p>
      <section id="basics"><h2>মূল তথ্য</h2><EditForm action={saveBasics} id={s.id}><div className="grid" key={keyOf([s.name, s.union, s.emis, s.ward, s.address, s.headTeacher, s.established, s.nationalized, s.cleaner, s.guard, s.ind])}>
        <F n="name" l="বিদ্যালয়ের নাম" v={s.name} wide /><S n="union" l="ইউনিয়ন" v={s.union} o={meta.unions.map((u) => [u.code, u.bn])} /><F n="emis" l="ইএমআইএস কোড" v={s.emis} /><F n="ward" l="ওয়ার্ড" v={s.ward} /><F n="headTeacher" l="প্রধান শিক্ষক" v={s.headTeacher} /><N n="established" l="প্রতিষ্ঠার বছর" v={s.established} /><N n="nationalized" l="জাতীয়করণের বছর" v={s.nationalized} />
        <S n="cleaner" l="পরিচ্ছন্নতাকর্মী" v={s.cleaner ? "1" : "0"} o={[["1", "আছে"], ["0", "নেই"]]} /><S n="guard" l="নৈশপ্রহরী" v={s.guard ? "1" : "0"} o={[["1", "আছে"], ["0", "নেই"]]} /><F n="address" l="ঠিকানা" v={s.address} wide />{IND.map(([k, l]) => <N key={k} n={k} l={l} v={s.ind[k]} />)}</div></EditForm></section>
      <section id="counts"><h2>শ্রেণি ও সংখ্যা</h2><details><summary>শ্রেণিভিত্তিক শিক্ষার্থী, ক্যাচমেন্ট, সামগ্রী ও গড় নম্বর বদলান</summary><EditForm action={saveCounts} id={s.id}><div className="stack" key={keyOf([s.enrol, s.enrolPrev, s.catchment, s.essentials, s.marks])}>
        {pairs("enrol", "শিক্ষার্থী, ২০২৬", meta.grades)}{pairs("enrolPrev", "শিক্ষার্থী, ২০২৫", meta.grades)}{pairs("catchment", "ক্যাচমেন্ট এলাকার শিশু", meta.catchment)}{pairs("essentials", "সামগ্রী নেই এমন শিক্ষার্থী", meta.essentials)}
        <div className="scroll"><table className="pairs"><thead><tr><th scope="col">শীর্ষ ১০-এর গড় নম্বর</th>{meta.subjects.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{s.marks.map((g, i) => <tr key={i}><th scope="row">{meta.grades[i + 2]}</th>{g.map((v, j) => <td key={j}><input name={`marks.${i}.${j}`} inputMode="decimal" aria-label={`${meta.grades[i + 2]}, ${meta.subjects[j]}`} defaultValue={v || ""} /></td>)}</tr>)}</tbody></table></div></div></EditForm></details></section>
      <section id="answers"><h2>প্রশ্নের উত্তর</h2>{meta.sections.map((sec) => { const qs = meta.questions.filter((x) => x.section === sec.id && !x.tally); return (
        <details key={sec.id} className="part"><summary><b>{sec.bn}</b><span className="mini">{bn(qs.length)}টি প্রশ্ন</span></summary><EditForm action={saveSection} id={s.id} button={`“${sec.bn}” সংরক্ষণ করুন`}><input type="hidden" name="section" value={sec.id} />
          {qs.map((x) => { const a = ans.get(x.id); return <div className="qedit" key={x.id + keyOf(a)}><p>{x.bn}</p>
            {x.id !== "6-Q20" && <div className="grid"><S n={`${x.id}.status`} l="উত্তর" v={a?.status as V} o={Object.entries(STATUS)} none="উত্তর নেই" /><S n={`${x.id}.condition`} l="অবস্থা" v={a?.condition as V} o={CONDITION.slice(1).map((c, i) => [String(i + 1), `${bn(i + 1)}. ${c}`])} none="দেওয়া হয়নি" /><S n={`${x.id}.priority`} l="অগ্রাধিকার" v={a?.priority as V} o={Object.entries(PRIORITY)} none="দেওয়া হয়নি" /></div>}
            <div className="grid"><T n={`${x.id}.details`} l="পরিমাণ বা বিস্তারিত" v={a?.details as V} /><T n={`${x.id}.comment`} l="মন্তব্য" v={a?.comment as V} /></div></div>; })}</EditForm></details>); })}</section>
      <section id="needs"><h2>চাহিদা</h2><details><summary>{bn(needs.length)}টি চাহিদা বদলান বা নতুন যোগ করুন</summary><p className="lead">১ সবচেয়ে জরুরি। কোনো চাহিদা বাদ দিতে তার সব ঘর খালি করে সংরক্ষণ করুন।</p><EditForm action={saveNeeds} id={s.id}><div key={keyOf(needs)}>{Array.from({ length: Math.min(15, Math.max(0, ...needs.map((n) => Number(n.k))) + 2) }, (_, i) => { const n = needs.find((r) => Number(r.k) === i + 1); return <div className="qedit" key={i}><p>{bn(i + 1)}{!n && " (নতুন)"}</p><div className="grid"><F n={`${i + 1}.need`} l="চাহিদা" v={n?.need as V} /><F n={`${i + 1}.reason`} l="কারণ" v={n?.reason as V} /><F n={`${i + 1}.cost`} l="পরিমাণ বা ব্যয়" v={n?.cost as V} /><F n={`${i + 1}.body`} l="দায়িত্ব" v={n?.body as V} /></div></div>; })}</div></EditForm></details></section>
      <section id="notes"><h2>সমস্যা, করণীয় ও মন্তব্য</h2>{[...notes, null].map((n) => <details key={n ? String(n.k) : "new"} className="part"><summary><b>{n ? String(n.title) : "নতুন মন্তব্য যোগ করুন"}</b></summary><EditForm action={saveNote} id={s.id}><div className="stack" key={keyOf(n ?? notes.length)}>
        {n ? <input type="hidden" name="section" value={String(n.k)} /> : <S n="section" l="কোন বিষয়" v="" none="বিষয় বেছে নিন" o={[...meta.sections.filter((x) => !notes.some((r) => r.k === `new-${x.id}`)).map((x): [string, string] => [`new-${x.id}`, x.bn]), ...(notes.some((r) => r.k === "15") ? [] : [["15", "চূড়ান্ত মন্তব্য"] as [string, string]])]} />}
        <T n="problems" l="সমস্যা" v={n?.problems as V} /><T n="actions" l="করণীয়" v={n?.actions as V} /><div className="grid"><N n="budget" l="বাজেট (টাকা)" v={n?.budget as V} /><F n="timeline" l="সময়সীমা" v={n?.timeline as V} /><F n="body" l="দায়িত্ব" v={n?.body as V} /></div>{n && <p className="soft">মুছতে চাইলে সব ঘর খালি করে সংরক্ষণ করুন।</p>}</div></EditForm></details>)}</section>
      <section id="place"><h2>অবস্থান</h2><p className="count">এখন: {LOC[s.loc]}</p><LocationForm id={s.id} name={s.name} union={s.union} lat={s.lat} lng={s.lng} /></section>
      <section id="photos"><h2>ছবি</h2><p className="lead">শিশুদের মুখ চেনা যায় এমন ছবি প্রকাশের আগে অভিভাবকের সম্মতি আছে কি না দেখুন।</p>
        <PhotoUpload id={s.id} sections={meta.sections.map((x) => [x.id, x.bn])} />
        {photos.some((p) => !p.approved) && <form action={approveAll}><input type="hidden" name="id" value={s.id} /><button className="btn ghost">সব ছবি অনুমোদন করুন</button></form>}
        <div className="gallery">{photos.map((p) => <figure key={String(p.id)} className={p.approved ? "" : "wait"}><img src={`/api/photo/${p.id}`} alt="" loading="lazy" /><figcaption>{question(String(p.question_id))?.bn ?? section(String(p.section))?.bn ?? "সাধারণ ছবি"}</figcaption>
          <form action={reviewPhoto}><input type="hidden" name="photo" value={String(p.id)} /><button name="act" value={p.approved ? "hide" : "show"}>{p.approved ? "লুকান" : "অনুমোদন"}</button><button name="act" value="delete">মুছুন</button></form></figure>)}</div></section>
      <section id="hide"><h2>লেখা লুকানো</h2><p className="lead">কোনো লেখা প্রকাশের উপযুক্ত না হলে লুকান। তথ্য মুছে যাবে না।</p>
        <ul className="texts">{texts.map((t) => <li key={t.kind + t.k} className={t.hidden ? "off" : ""}><div><b>{t.head}</b>{t.body.filter(Boolean).map((b, i) => <span key={i}>{String(b)}</span>)}</div>
          <form action={toggleText}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="kind" value={t.kind} /><input type="hidden" name="key" value={t.k} /><button name="hide" value={t.hidden ? "0" : "1"}>{t.hidden ? "দেখান" : "লুকান"}</button></form></li>)}</ul></section>
      <section id="show"><h2>{s.hidden ? "ওয়েবসাইটে ফিরিয়ে আনুন" : "ওয়েবসাইট থেকে সরান"}</h2><p className="lead">{s.hidden ? "মানচিত্র, তালিকা ও মোট সংখ্যায় আবার যোগ হবে।" : "মানচিত্র, তালিকা ও মোট সংখ্যা থেকে বাদ যাবে। তথ্য মুছবে না, পরে ফিরিয়ে আনা যাবে।"}</p><form action={showSchool} className="stack"><input type="hidden" name="id" value={s.id} /><button className="btn ghost fit" name="hide" value={s.hidden ? "0" : "1"}>{s.hidden ? "ফিরিয়ে আনুন" : "সরান"}</button></form></section>
      <section id="log"><h2>সাম্প্রতিক পরিবর্তন</h2>{log.length ? <ul className="log">{log.map((e) => <li key={String(e.id)}><b>{String(e.item)}</b> <small className="soft">{new Date(`${String(e.at).replace(" ", "T")}Z`).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })}</small><span>আগে: <del>{e.old === null ? "খালি" : String(e.old).slice(0, 300)}</del></span><span>এখন: <ins>{e.new === null ? "খালি" : String(e.new).slice(0, 300)}</ins></span></li>)}</ul> : <p className="empty">এখনো কিছু বদলানো হয়নি।</p>}</section>
    </div>
  );
}
