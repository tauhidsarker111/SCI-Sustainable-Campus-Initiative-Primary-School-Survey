import type { Metadata } from "next";
import SchoolTable from "@/components/SchoolTable";
import { getSchools } from "@/lib/data";
import { meta } from "@/lib/meta";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "সব বিদ্যালয়" };
export default async function Schools({ searchParams }: { searchParams: Promise<{ union?: string }> }) {
  const { union = "" } = await searchParams;
  const rows = (await getSchools()).map((s) => ({ id: s.id, name: s.name, union: s.union, emis: s.emis, students: s.ind.students, girls: s.ind.girls, boys: s.ind.boys, teachers: s.ind.teachers, vacant: Math.max(0, s.ind.posts - s.ind.teachers), ratio: s.ind.teachers ? s.ind.students / s.ind.teachers : 0, special: s.ind.specialNeeds, poor: s.ind.poor, dropout: s.ind.dropout, critical: s.critical, high: s.high, loc: s.loc }));
  return <div className="wrap wide"><h1>সব বিদ্যালয়</h1><SchoolTable rows={rows} initialUnion={meta.unions.some((u) => u.code === union) ? union : ""} /></div>;
}
