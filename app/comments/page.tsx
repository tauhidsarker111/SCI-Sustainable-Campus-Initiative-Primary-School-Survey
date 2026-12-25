import type { Metadata } from "next";
import Link from "next/link";
import { PriorityTag } from "@/components/bits";
import { getComments, getNeeds, getNotes, getSchools } from "@/lib/data";
import { bn, meta, question, section, unionName } from "@/lib/meta";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "চাহিদা ও মন্তব্য" };
const TABS = [["needs", "চাহিদার তালিকা"], ["notes", "সমস্যা ও করণীয়"], ["comments", "প্রশ্নভিত্তিক মন্তব্য"]] as const;
type Item = { school: string; key: string; body: React.ReactNode; text: string };

export default async function Comments({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const tab = TABS.some(([k]) => k === p.tab) ? p.tab! : "needs", union = p.union ?? "", text = (p.text ?? "").normalize("NFC").trim().slice(0, 80);
  const sec = section(p.section ?? "") && p.section !== "2.4.1" ? p.section! : "3";
  const schools = await getSchools();
  let items: Item[];
  if (tab === "needs") items = (await getNeeds("")).map((n) => ({ school: n.school, key: `n${n.rank}`, text: [n.need, n.reason, n.cost, n.body].join(" "), body: <><b>{bn(n.rank)}. {n.need ?? n.reason}</b>{n.need && n.reason && <span>{n.reason}</span>}{n.cost && <span className="soft">{n.cost}</span>}</> }));
  else if (tab === "notes") items = (await getNotes("")).map((n) => ({ school: n.school, key: `t${n.section}`, text: [n.problems, n.actions, n.body].join(" "), body: <><b>{n.title}</b>{n.problems && <span>{n.problems}</span>}{n.actions && <span>করণীয়: {n.actions}</span>}{n.budget ? <span className="soft">বাজেট {bn(n.budget)} টাকা</span> : null}</> }));
  else items = (await getComments(sec)).map((c) => ({ school: c.school, key: c.q, text: c.text, body: <><Link href={`/questions/${c.q}`}>{question(c.q)?.bn}</Link><span>{c.text} <PriorityTag p={c.priority} /></span></> }));
  const groups = schools.filter((s) => !union || s.union === union).map((s) => {
    const own = items.filter((i) => i.school === s.id), hit = s.name.normalize("NFC").includes(text);
    return { s, list: !text || hit ? own : own.filter((i) => i.text.normalize("NFC").includes(text)) };
  }).filter((g) => g.list.length);
  const link = (k: string) => `/comments?${new URLSearchParams({ tab: k, ...(union && { union }), ...(text && { text }) })}`;
  return (
    <div className="wrap">
      <h1>চাহিদা ও মন্তব্য</h1><p className="lead">প্রতিটি মন্তব্য কোন বিদ্যালয়ের, তা বিদ্যালয়ের নামের নিচে সাজানো।</p>
      <nav className="tabs" aria-label="মন্তব্যের ধরন">{TABS.map(([k, l]) => <Link key={k} href={link(k)} aria-current={k === tab ? "page" : undefined}>{l}</Link>)}</nav>
      <form className="filters"><input type="hidden" name="tab" value={tab} />
        <label className="field"><span>বিদ্যালয় বা শব্দ খুঁজুন</span><input type="search" name="text" defaultValue={text} placeholder="যেমন: সীমানা প্রাচীর" /></label>
        <label className="field"><span>ইউনিয়ন</span><select name="union" defaultValue={union}><option value="">সব ইউনিয়ন</option>{meta.unions.map((u) => <option key={u.code} value={u.code}>{u.bn}</option>)}</select></label>
        {tab === "comments" && <label className="field"><span>বিষয়</span><select name="section" defaultValue={sec}>{meta.sections.filter((s) => s.id !== "2.4.1").map((s) => <option key={s.id} value={s.id}>{s.bn}</option>)}</select></label>}
        <button className="btn">খুঁজুন</button></form>
      <p className="count">{bn(groups.length)}টি বিদ্যালয়ের {bn(groups.reduce((n, g) => n + g.list.length, 0))}টি লেখা</p>
      <div className="says">{groups.map(({ s, list }) => <article key={s.id}><h2><Link href={`/schools/${s.id}`}>{s.name}</Link></h2><small>{unionName(s.union)}</small>
        <ul>{list.slice(0, 4).map((i) => <li key={i.key}>{i.body}</li>)}</ul>{list.length > 4 && <details><summary>আরও {bn(list.length - 4)}টি</summary><ul>{list.slice(4).map((i) => <li key={i.key}>{i.body}</li>)}</ul></details>}</article>)}</div>
      {!groups.length && <p className="empty">কিছু পাওয়া যায়নি। অন্য শব্দ বা ইউনিয়ন বেছে দেখুন।</p>}
    </div>
  );
}
