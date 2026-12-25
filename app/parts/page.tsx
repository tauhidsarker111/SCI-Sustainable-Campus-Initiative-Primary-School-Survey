import type { Metadata } from "next";
import Link from "next/link";
import { GirlsBoys } from "@/components/bits";
import { getSchools, getUpazila, type SchoolData } from "@/lib/data";
import { bn, meta } from "@/lib/meta";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "বিষয়ভিত্তিক তথ্য" };

export default async function Parts() {
  const [schools, { disability }] = await Promise.all([getSchools(), getUpazila()]);
  const add = (k: "enrol" | "enrolPrev" | "catchment" | "essentials", n: number) => Array.from({ length: n }, (_, i) => schools.reduce<[number, number]>((t, s) => [t[0] + (s as SchoolData)[k][i][0], t[1] + (s as SchoolData)[k][i][1]], [0, 0]));
  const max = Math.max(1, ...disability.slice(0, -1).map((d) => d[1]));
  return (
    <div className="wrap">
      <h1>বিষয়ভিত্তিক তথ্য</h1>
      <p className="lead">একটি বিষয় বেছে নিন। প্রতিটি প্রশ্নে কতটি বিদ্যালয় কী উত্তর দিয়েছে তা দেখা যাবে।</p>
      <nav className="parts" aria-label="বিষয়">{meta.sections.map((s) => <Link key={s.id} href={`/parts/${s.id}`}><b>{s.bn}</b><span>{bn(meta.questions.filter((x) => x.section === s.id).length)}টি প্রশ্ন</span></Link>)}</nav>
      <section><h2>শ্রেণি অনুযায়ী শিক্ষার্থী, ২০২৬</h2><GirlsBoys labels={meta.grades} now={add("enrol", 7)} before={add("enrolPrev", 7)} /></section>
      <section><h2>ক্যাচমেন্ট এলাকার শিশু জরিপ</h2><GirlsBoys labels={meta.catchment} now={add("catchment", 8)} /></section>
      <section><h2>প্রয়োজনীয় সামগ্রী নেই এমন শিক্ষার্থী</h2><GirlsBoys labels={meta.essentials} now={add("essentials", 4)} /></section>
      <section><h2>বিশেষ চাহিদাসম্পন্ন শিক্ষার্থী: {bn(disability.at(-1)![1])} জন</h2>
        <p className="lead">শিশুদের পরিচয় গোপন রাখতে ধরন অনুযায়ী সংখ্যা শুধু পুরো উপজেলার জন্য দেখানো হয়েছে।</p>
        <ul className="hbars">{disability.slice(0, -1).map(([l, n]) => <li key={l}><span>{l}</span><i style={{ width: `${(n / max) * 100}%` }} /><b>{bn(n)}</b></li>)}</ul></section>
    </div>
  );
}
