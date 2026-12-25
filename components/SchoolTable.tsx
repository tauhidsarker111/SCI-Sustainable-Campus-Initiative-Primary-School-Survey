"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { bn, LOC, meta, unionName } from "@/lib/meta";

export type Row = { id: string; name: string; union: string; emis: string; students: number; girls: number; boys: number; teachers: number; vacant: number; ratio: number; special: number; poor: number; dropout: number; critical: number; high: number; loc: string };
const COLS: [keyof Row, string][] = [["students", "শিক্ষার্থী"], ["girls", "ছাত্রী"], ["boys", "ছাত্র"], ["teachers", "শিক্ষক"], ["vacant", "শূন্য পদ"], ["ratio", "শিক্ষকপ্রতি শিক্ষার্থী"], ["special", "বিশেষ চাহিদা"], ["poor", "সহায়তা প্রয়োজন"], ["dropout", "ঝরে পড়ার ঝুঁকি"], ["critical", "সংকটজনক বিষয়"], ["high", "উচ্চ অগ্রাধিকার"]];

export default function SchoolTable({ rows, initialUnion }: { rows: Row[]; initialUnion: string }) {
  const [text, setText] = useState("");
  const [union, setUnion] = useState(initialUnion);
  const [sort, setSort] = useState<{ key: keyof Row; down: boolean }>({ key: "id", down: false });
  const list = useMemo(() => {
    const t = text.normalize("NFC").trim().toLowerCase();
    const out = rows.filter((r) => (!union || r.union === union) && (!t || `${r.name} ${r.emis} ${r.id}`.normalize("NFC").toLowerCase().includes(t)));
    return out.sort((a, b) => { const x = a[sort.key], y = b[sort.key]; return (typeof x === "number" ? x - (y as number) : String(x).localeCompare(String(y), "bn")) * (sort.down ? -1 : 1); });
  }, [rows, text, union, sort]);
  const by = (key: keyof Row) => setSort((s) => ({ key, down: s.key === key ? !s.down : typeof rows[0]?.[key] === "number" }));
  const Head = ({ k, l }: { k: keyof Row; l: string }) => <th scope="col" aria-sort={sort.key === k ? (sort.down ? "descending" : "ascending") : "none"}><button type="button" onClick={() => by(k)}>{l}<span aria-hidden="true">{sort.key === k ? (sort.down ? " ↓" : " ↑") : ""}</span></button></th>;
  const download = () => {
    const cell = (v: unknown) => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    const csv = [["ID", "বিদ্যালয়", "ইউনিয়ন", "EMIS", ...COLS.map((c) => c[1])], ...list.map((r) => [r.id, r.name, unionName(r.union), r.emis, ...COLS.map((c) => r[c[0]])])].map((r) => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "kaliganj-schools.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  const sum = (k: keyof Row) => list.reduce((n, r) => n + (r[k] as number), 0);
  return (
    <>
      <div className="filters">
        <label className="field"><span>খুঁজুন</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="বিদ্যালয়ের নাম বা কোড" /></label>
        <label className="field"><span>ইউনিয়ন</span><select value={union} onChange={(e) => setUnion(e.target.value)}><option value="">সব ইউনিয়ন</option>{meta.unions.map((u) => <option key={u.code} value={u.code}>{u.bn}</option>)}</select></label>
        <button type="button" className="btn ghost" onClick={download}>এক্সেলের জন্য নামান (CSV)</button>
      </div>
      <p className="count" aria-live="polite">{bn(list.length)}টি বিদ্যালয়। কলামের নামে চাপ দিলে সেই অনুযায়ী সাজবে।</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="সব বিদ্যালয়ের তালিকা">
        <table className="big"><thead><tr><Head k="name" l="বিদ্যালয়" /><Head k="union" l="ইউনিয়ন" />{COLS.map(([k, l]) => <Head key={k} k={k} l={l} />)}<Head k="loc" l="অবস্থান" /></tr></thead>
          <tbody>{list.map((r) => <tr key={r.id}><th scope="row"><Link href={`/schools/${r.id}`}>{r.name}</Link></th><td>{unionName(r.union)}</td>
            {COLS.map(([k]) => <td key={k} className="n">{bn(r[k] as number, 1)}</td>)}<td className="soft">{LOC[r.loc]}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row">মোট</th><td />{COLS.map(([k]) => <td key={k} className="n">{k === "ratio" ? bn(sum("teachers") ? sum("students") / sum("teachers") : 0, 1) : bn(sum(k))}</td>)}<td /></tr></tfoot></table>
      </div>
    </>
  );
}
