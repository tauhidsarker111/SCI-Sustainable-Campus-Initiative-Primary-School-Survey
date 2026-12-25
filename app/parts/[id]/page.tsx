import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerBar, emptyTally } from "@/components/bits";
import { getTallies, getUpazila } from "@/lib/data";
import { bn, meta, section } from "@/lib/meta";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: section((await params).id)?.bn }; }

export default async function Part({ params }: P) {
  const { id } = await params;
  const s = section(id);
  if (!s) notFound();
  const [tallies, whole] = await Promise.all([getTallies(), getUpazila()]);
  const i = meta.sections.indexOf(s), prev = meta.sections[i - 1], next = meta.sections[i + 1];
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/parts">বিষয়ভিত্তিক তথ্য</Link></p>
      <h1>{s.bn}</h1><p className="lead">{s.full}</p>
      <ul className="qlist">{meta.questions.filter((x) => x.section === id && x.id !== "6-Q20").map((x) => { const t = whole.tallies[x.id] ?? tallies[x.id] ?? emptyTally(); return (
        <li key={x.id} id={x.id}>
          <div><h2>{x.bn}</h2><p>{x.en}</p></div>
          <AnswerBar t={t} negative={x.negative} />
          <p className="links">{t.critical > 0 && <span className="prio critical">{bn(t.critical)}টি বিদ্যালয়ে সংকটজনক</span>}{x.tally ? <span className="soft">শিশুদের পরিচয় গোপন রাখতে শুধু উপজেলার মোট দেখানো হয়েছে</span> : <><Link href={`/questions/${x.id}`}>বিদ্যালয় ধরে দেখুন</Link><Link href={`/?q=${x.id}#map`}>মানচিত্রে দেখুন</Link></>}</p>
        </li>); })}</ul>
      <nav className="pager" aria-label="অন্য বিষয়">{prev ? <Link href={`/parts/${prev.id}`}>← {prev.bn}</Link> : <span />}{next && <Link href={`/parts/${next.id}`}>{next.bn} →</Link>}</nav>
    </div>
  );
}
