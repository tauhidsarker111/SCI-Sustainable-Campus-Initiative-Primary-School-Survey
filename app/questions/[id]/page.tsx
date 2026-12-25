import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerBar, emptyTally, PriorityTag, StatusTag } from "@/components/bits";
import { getQuestionAnswers, getSchools } from "@/lib/data";
import { bn, CONDITION, meta, question, section, STATUS, unionName, type Status } from "@/lib/meta";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ union?: string; status?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: question((await params).id)?.bn }; }

export default async function QuestionPage({ params, searchParams }: P) {
  const { id } = await params;
  const { union = "", status = "" } = await searchParams;
  const q = question(id);
  if (!q || q.tally) notFound();
  const [answers, schools] = await Promise.all([getQuestionAnswers(id), getSchools()]);
  const by = new Map(schools.map((s) => [s.id, s]));
  const tally = (code: string) => answers.reduce((t, a) => { if (a.status && (!code || by.get(a.school)?.union === code)) t[a.status]++; return t; }, emptyTally());
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  const list = answers.filter((a) => (!union || by.get(a.school)?.union === union) && (!status || a.status === status)).sort((a, b) => (order[a.priority ?? "low"] - order[b.priority ?? "low"]) || a.school.localeCompare(b.school));
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/parts">বিষয়ভিত্তিক তথ্য</Link> / <Link href={`/parts/${q.section}`}>{section(q.section)?.bn}</Link></p>
      <h1>{q.bn}</h1><p className="lead">{q.en}</p>
      {id !== "6-Q20" && <><AnswerBar t={tally("")} negative={q.negative} />
        <section><h2>ইউনিয়ন অনুযায়ী</h2><div className="ubars">{meta.unions.map((u) => <div key={u.code}><span>{u.bn}</span><AnswerBar t={tally(u.code)} negative={q.negative} compact /></div>)}</div>
          <p className="links"><Link href={`/?q=${id}#map`}>মানচিত্রে দেখুন</Link></p></section></>}
      <section><h2>বিদ্যালয়ের উত্তর</h2>
        <form className="filters">
          <label className="field"><span>ইউনিয়ন</span><select name="union" defaultValue={union}><option value="">সব ইউনিয়ন</option>{meta.unions.map((u) => <option key={u.code} value={u.code}>{u.bn}</option>)}</select></label>
          <label className="field"><span>উত্তর</span><select name="status" defaultValue={status}><option value="">সব উত্তর</option>{(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}</select></label>
          <button className="btn">দেখুন</button>
        </form>
        <p className="count">{bn(list.length)}টি বিদ্যালয়, জরুরি আগে</p>
        <div className="scroll"><table className="answers"><thead><tr><th scope="col">বিদ্যালয়</th><th scope="col">উত্তর</th><th scope="col">অবস্থা</th><th scope="col">অগ্রাধিকার</th><th scope="col">বিস্তারিত ও মন্তব্য</th></tr></thead>
          <tbody>{list.map((a) => <tr key={a.school}><th scope="row"><Link href={`/schools/${a.school}`}>{by.get(a.school)?.name}</Link><small>{unionName(by.get(a.school)?.union ?? "")}</small></th>
            <td>{id === "6-Q20" ? "–" : <StatusTag status={a.status} negative={q.negative} />}</td><td>{CONDITION[a.condition ?? 0]}</td><td><PriorityTag p={a.priority} /></td><td>{a.details}{a.comment && a.comment !== a.details && <q>{a.comment}</q>}</td></tr>)}</tbody></table></div></section>
    </div>
  );
}
