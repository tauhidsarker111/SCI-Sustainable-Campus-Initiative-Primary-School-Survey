import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GirlsBoys, PriorityTag, StatusTag } from "@/components/bits";
import PinMap from "@/components/PinMap";
import { getNeeds, getNotes, getPhotos, getSchool, getSchoolAnswers } from "@/lib/data";
import { bn, CONDITION, LOC, meta, question, section, tone, unionName } from "@/lib/meta";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await getSchool((await params).id))?.name }; }

export default async function SchoolPage({ params }: P) {
  const { id } = await params;
  const s = await getSchool(id);
  if (!s) notFound();
  const [answers, needs, notes, photos] = await Promise.all([getSchoolAnswers(id), getNeeds(id), getNotes(id), getPhotos(id)]);
  const by = new Map(answers.map((a) => [a.q, a]));
  const urgent = answers.filter((a) => a.priority === "critical" && question(a.q));
  const facts: [string, string | number | null][] = [["ইউনিয়ন", unionName(s.union)], ["ঠিকানা", s.address], ["ইএমআইএস কোড", s.emis], ["প্রতিষ্ঠা", s.established && bn(String(s.established))], ["জাতীয়করণ", s.nationalized && bn(String(s.nationalized))], ["প্রধান শিক্ষক", s.headTeacher], ["পরিচ্ছন্নতাকর্মী", s.cleaner ? "আছে" : "নেই"], ["নৈশপ্রহরী", s.guard ? "আছে" : "নেই"], ["অবস্থান", LOC[s.loc]]];
  const marks = s.marks.map((g) => g.map((v) => v || null));
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/schools">সব বিদ্যালয়</Link></p>
      <h1>{s.name}</h1>
      <nav className="jump" aria-label="এই পাতায়"><a href="#students">শিক্ষার্থী</a><a href="#parts">বিষয়ভিত্তিক অবস্থা</a><a href="#needs">চাহিদা</a><a href="#notes">মন্তব্য</a>{photos.length > 0 && <a href="#photos">ছবি</a>}</nav>
      <div className="intro">
        <dl className="facts">{facts.map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {s.lat !== null && s.lng !== null
          ? <div><PinMap pin={{ id: s.id, name: s.name, union: s.union, lat: s.lat, lng: s.lng, tone: "plain" }} /><a className="ext" href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">গুগল ম্যাপে পথ দেখুন</a></div>
          : <p className="warn">এই বিদ্যালয়ের সঠিক অবস্থান এখনো যোগ করা হয়নি। প্রশাসন লগইন থেকে যোগ করা যাবে।</p>}
      </div>
      <dl className="glance">
        <div><dt>শিক্ষার্থী</dt><dd>{bn(s.ind.students)}</dd><span>ছাত্রী {bn(s.ind.girls)}, ছাত্র {bn(s.ind.boys)}</span></div>
        <div><dt>শিক্ষক</dt><dd>{bn(s.ind.teachers)}</dd><span>পদ {bn(s.ind.posts)}, নারী {bn(s.ind.femaleTeachers)}, প্রশিক্ষিত {bn(s.ind.trained)}</span></div>
        <div><dt>সংকটজনক বিষয়</dt><dd>{bn(s.critical)}</dd><span>উচ্চ অগ্রাধিকার আরও {bn(s.high)}</span></div>
        <div><dt>সহায়তা প্রয়োজন</dt><dd>{bn(s.ind.poor)}</dd><span>ঝরে পড়ার ঝুঁকি {bn(s.ind.dropout)}, বিশেষ চাহিদা {bn(s.ind.specialNeeds)}</span></div>
      </dl>
      {urgent.length > 0 && <section><h2>এখনই নজর দেওয়া দরকার</h2>
        <ul className="alerts">{urgent.slice(0, 12).map((a) => { const q = question(a.q)!; return <li key={a.q}><Link href={`/questions/${a.q}`}>{q.bn}</Link><StatusTag status={a.status} negative={q.negative} />{(a.comment || a.details) && <q>{a.comment || a.details}</q>}</li>; })}</ul>
        {urgent.length > 12 && <p className="count">আরও {bn(urgent.length - 12)}টি বিষয় নিচের বিষয়ভিত্তিক তালিকায় আছে।</p>}</section>}
      <section id="students"><h2>শিক্ষার্থী</h2><GirlsBoys labels={meta.grades} now={s.enrol} before={s.enrolPrev} />
        <details><summary>ক্যাচমেন্ট এলাকার শিশু ও প্রয়োজনীয় সামগ্রী</summary><h3>ক্যাচমেন্ট এলাকার শিশু</h3><GirlsBoys labels={meta.catchment} now={s.catchment} /><h3>সামগ্রী নেই এমন শিক্ষার্থী</h3><GirlsBoys labels={meta.essentials} now={s.essentials} /></details>
        {marks.some((g) => g.some(Boolean)) && <details><summary>শীর্ষ ১০ শিক্ষার্থীর গড় নম্বর</summary><p className="lead">কোনো শিক্ষার্থীর নাম বা আলাদা নম্বর দেখানো হয় না। পূর্ণমান বিদ্যালয়ভেদে আলাদা হতে পারে।</p>
          <div className="scroll"><table className="nums"><thead><tr><th scope="col">শ্রেণি</th>{meta.subjects.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{marks.map((g, i) => <tr key={i}><th scope="row">{meta.grades[i + 2]}</th>{g.map((v, j) => <td key={j} className="n">{v ? bn(v, 1) : "–"}</td>)}</tr>)}</tbody></table></div></details>}
      </section>
      <section id="parts"><h2>বিষয়ভিত্তিক অবস্থা</h2>
        {meta.sections.map((sec) => { const qs = meta.questions.filter((q) => q.section === sec.id && by.has(q.id)); if (!qs.length) return null;
          const n = { good: 0, mid: 0, bad: 0, none: 0 }; qs.forEach((q) => n[tone(by.get(q.id)!.status, q.negative)]++);
          return <details key={sec.id} className="part"><summary><b>{sec.bn}</b><span className="mini"><span className="tag good"><i>✓</i>{bn(n.good)}</span><span className="tag mid"><i>~</i>{bn(n.mid)}</span><span className="tag bad"><i>!</i>{bn(n.bad)}</span></span></summary>
            <div className="scroll"><table className="answers"><thead><tr><th scope="col">প্রশ্ন</th><th scope="col">উত্তর</th><th scope="col">অবস্থা</th><th scope="col">অগ্রাধিকার</th><th scope="col">বিস্তারিত ও মন্তব্য</th></tr></thead>
              <tbody>{qs.map((q) => { const a = by.get(q.id)!; return <tr key={q.id}><th scope="row"><Link href={`/questions/${q.id}`}>{q.bn}</Link></th><td>{q.id === "6-Q20" ? "–" : <StatusTag status={a.status} negative={q.negative} />}</td><td>{CONDITION[a.condition ?? 0]}</td><td><PriorityTag p={a.priority} /></td>
                <td>{a.details}{a.comment && a.comment !== a.details && <q>{a.comment}</q>}{photos.filter((p) => p.question_id === q.id).map((p) => <a key={p.id} className="thumb" href={`/api/photo/${p.id}`} target="_blank"><img src={`/api/photo/${p.id}`} alt={`${q.bn}, ছবি`} loading="lazy" /></a>)}</td></tr>; })}</tbody></table></div></details>; })}
      </section>
      <section id="needs"><h2>বিদ্যালয়ের চাহিদা, গুরুত্ব অনুযায়ী</h2>
        {needs.length ? <ol className="needs">{needs.map((n) => <li key={n.rank} value={n.rank}><b>{n.need ?? n.reason}</b>{n.need && n.reason && <span>কারণ: {n.reason}</span>}{n.cost && <span>আনুমানিক পরিমাণ বা ব্যয়: {n.cost}</span>}{n.body && <span>দায়িত্ব: {n.body}</span>}</li>)}</ol> : <p className="empty">এই বিদ্যালয় আলাদা করে কোনো চাহিদা লেখেনি।</p>}</section>
      <section id="notes"><h2>সমস্যা, করণীয় ও মন্তব্য</h2>
        {notes.length ? <div className="notes">{notes.map((n) => <article key={n.section}><h3>{n.title}</h3>{n.problems && <p>{n.problems}</p>}{n.actions && <p><b>করণীয়:</b> {n.actions}</p>}<p className="soft">{[n.budget ? `বাজেট ${bn(n.budget)} টাকা` : "", n.timeline && `সময় ${n.timeline}`, n.body].filter(Boolean).join(", ")}</p></article>)}</div> : <p className="empty">এই বিদ্যালয়ের আলাদা অংশভিত্তিক মন্তব্য নেই। প্রশ্নভিত্তিক মন্তব্য উপরের তালিকায় আছে।</p>}</section>
      {photos.length > 0 && <section id="photos"><h2>ছবি</h2><div className="gallery">{photos.map((p) => <a key={p.id} href={`/api/photo/${p.id}`} target="_blank"><img src={`/api/photo/${p.id}`} alt={question(p.question_id ?? "")?.bn ?? section(p.section ?? "")?.bn ?? s.name} loading="lazy" /><span>{question(p.question_id ?? "")?.bn ?? section(p.section ?? "")?.bn ?? "সাধারণ ছবি"}</span></a>)}</div></section>}
    </div>
  );
}
