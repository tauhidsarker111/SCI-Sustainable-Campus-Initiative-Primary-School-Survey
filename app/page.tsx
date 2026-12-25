import Link from "next/link";
import Explorer from "@/components/Explorer";
import { AnswerBar, emptyTally } from "@/components/bits";
import { getSchools, getStatusStrings, getTallies, getUpazila } from "@/lib/data";
import { bn, meta, pct } from "@/lib/meta";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q = "" }, schools, status, tallies, whole] = await Promise.all([searchParams, getSchools(), getStatusStrings(), getTallies(), getUpazila()]);
  const sum = (f: (s: (typeof schools)[number]) => number) => schools.reduce((n, s) => n + f(s), 0);
  const students = sum((s) => s.ind.students), teachers = sum((s) => s.ind.teachers), posts = sum((s) => s.ind.posts);
  const urgent = meta.questions.filter((x) => tallies[x.id]).sort((a, b) => tallies[b.id].critical - tallies[a.id].critical).slice(0, 6);
  return (
    <>
      <Explorer initialQ={q} status={status} schools={schools.map((s) => ({ id: s.id, name: s.name, emis: s.emis, union: s.union, lat: s.lat, lng: s.lng, loc: s.loc, students: s.ind.students, teachers: s.ind.teachers, critical: s.critical }))} />
      <div className="wrap">
        <section>
          <h2>এক নজরে উপজেলা</h2>
          <dl className="glance">
            <div><dt>শিক্ষার্থী</dt><dd>{bn(students)}</dd><span>ছাত্রী {bn(sum((s) => s.ind.girls))}, ছাত্র {bn(sum((s) => s.ind.boys))}</span></div>
            <div><dt>কর্মরত শিক্ষক</dt><dd>{bn(teachers)}</dd><span>অনুমোদিত পদ {bn(posts)}</span></div>
            <div><dt>শিক্ষকপ্রতি শিক্ষার্থী</dt><dd>{bn(teachers ? students / teachers : 0, 1)}</dd><span>উপজেলার গড়</span></div>
            <div><dt>সহায়তা প্রয়োজন</dt><dd>{bn(sum((s) => s.ind.poor))}</dd><span>দরিদ্র বা সহায়তাপ্রয়োজন শিক্ষার্থী</span></div>
          </dl>
        </section>
        <section>
          <h2>ইউনিয়ন অনুযায়ী</h2>
          <div className="scroll"><table className="nums"><thead><tr><th scope="col">ইউনিয়ন</th><th scope="col">বিদ্যালয়</th><th scope="col">শিক্ষার্থী</th><th scope="col">শিক্ষক</th><th scope="col">শিক্ষকপ্রতি শিক্ষার্থী</th><th scope="col">সংকটজনক বিষয়, বিদ্যালয়প্রতি গড়</th></tr></thead>
            <tbody>{meta.unions.map((u) => { const l = schools.filter((s) => s.union === u.code); const st = l.reduce((n, s) => n + s.ind.students, 0), te = l.reduce((n, s) => n + s.ind.teachers, 0); return (
              <tr key={u.code}><th scope="row">{u.bn}</th><td className="n">{bn(l.length)}</td><td className="n">{bn(st)}</td><td className="n">{bn(te)}</td><td className="n">{bn(te ? st / te : 0, 1)}</td><td className="n">{bn(l.length ? l.reduce((n, s) => n + s.critical, 0) / l.length : 0, 1)}</td></tr>); })}</tbody></table></div>
        </section>
        <section>
          <h2>সবচেয়ে বেশি বিদ্যালয় যেগুলোকে সংকটজনক বলেছে</h2>
          <ol className="urgent">{urgent.map((x) => <li key={x.id}><Link href={`/questions/${x.id}`}>{x.bn}</Link><b>{bn(tallies[x.id].critical)}টি বিদ্যালয়</b><AnswerBar t={tallies[x.id]} negative={x.negative} compact /></li>)}</ol>
        </section>
        <section>
          <h2>বিষয় ধরে দেখুন</h2>
          <div className="parts">{meta.sections.map((s) => {
            const qs = meta.questions.filter((x) => x.section === s.id && x.id !== "6-Q20");
            const t = qs.reduce((n, x) => { const y = whole.tallies[x.id] ?? tallies[x.id] ?? emptyTally(); const good = x.negative ? y.no : y.yes; return { good: n.good + good, all: n.all + y.yes + y.no + y.partial }; }, { good: 0, all: 0 });
            return <Link key={s.id} href={`/parts/${s.id}`}><b>{s.bn}</b><span>{bn(qs.length)}টি প্রশ্ন</span><span className="meter" aria-hidden="true"><i style={{ width: `${pct(t.good, t.all)}%` }} /></span><small>{bn(pct(t.good, t.all))}% উত্তর সন্তোষজনক</small></Link>; })}</div>
        </section>
      </div>
    </>
  );
}
