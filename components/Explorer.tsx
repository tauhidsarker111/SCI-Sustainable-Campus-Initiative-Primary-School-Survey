"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import SchoolMap, { type Pin } from "./SchoolMap";
import { bn, meta, question, SIGN, STATUS, tone, unionName, type Status, type Tone } from "@/lib/meta";

export type MapSchool = { id: string; name: string; emis: string; union: string; lat: number | null; lng: number | null; loc: string; students: number; teachers: number; critical: number };
const LETTER: Record<string, Status | undefined> = { y: "yes", p: "partial", n: "no", x: "na", o: "not_observed" };
const QUICK: [string, string][] = [["3-Q1", "শ্রেণিকক্ষ"], ["4-Q1", "নিরাপদ পানি"], ["4-Q6", "আলাদা টয়লেট"], ["5-Q1", "সীমানা প্রাচীর"], ["6-Q1", "খেলার মাঠ"], ["7-Q16", "বিদ্যুৎ"], ["7-Q4", "ইন্টারনেট"], ["8-Q6", "লাইব্রেরি"]];
const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/ী/g, "ি").replace(/ূ/g, "ু").replace(/ঙ্গ/g, "ংগ").replace(/[\s.,।\-]+/g, " ").trim();

export default function Explorer({ schools, status, initialQ }: { schools: MapSchool[]; status: Record<string, string>; initialQ: string }) {
  const [text, setText] = useState("");
  const [union, setUnion] = useState("");
  const [q, setQ] = useState(status[initialQ] ? initialQ : "");
  const [picked, setPicked] = useState("");
  const chosen = question(q);

  const all = useMemo(() => schools.map((s, i) => {
    const st = q ? LETTER[status[q]?.[i] ?? "-"] : undefined;
    return { ...s, st, tone: (q ? tone(st, chosen?.negative ?? false) : "plain") as Tone | "plain", key: clean(`${s.name} ${s.emis} ${s.id} ${unionName(s.union)}`) };
  }), [schools, status, q, chosen]);
  const list = useMemo(() => {
    const words = clean(text).split(" ").filter(Boolean);
    return all.filter((s) => (!union || s.union === union) && words.every((w) => s.key.includes(w)));
  }, [all, text, union]);
  const pins: Pin[] = useMemo(() => list.filter((s) => s.lat !== null).map((s) => ({ id: s.id, name: s.name, union: s.union, lat: s.lat!, lng: s.lng!, tone: s.tone, label: q ? (s.st ? STATUS[s.st] : "উত্তর নেই") : undefined })), [list, q]);
  const count = (t: Tone) => list.filter((s) => s.tone === t).length;
  const sel = all.find((s) => s.id === picked);
  const lost = list.filter((s) => s.lat === null).length;

  return (
    <section className="explorer" id="map">
      <div className="panel">
        <h1>কালীগঞ্জের <b>{bn(schools.length)}টি</b> সরকারি প্রাথমিক বিদ্যালয়</h1>
        <p className="lead">মানচিত্রে বিদ্যালয় বা ইউনিয়নে চাপ দিন। ছাত্রসংখ্যা, ভবন, পানি, নিরাপত্তা, চাহিদা ও মন্তব্য দেখুন।</p>
        <label className="field"><span>বিদ্যালয় খুঁজুন</span>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="নাম বা ইএমআইএস কোড" /></label>
        <div className="field-row">
          <label className="field"><span>ইউনিয়ন</span>
            <select value={union} onChange={(e) => { setUnion(e.target.value); setPicked(""); }}>
              <option value="">সব ইউনিয়ন</option>{meta.unions.map((u) => <option key={u.code} value={u.code}>{u.bn}</option>)}
            </select></label>
          <label className="field"><span>মানচিত্রে কোন তথ্য</span>
            <select value={q} onChange={(e) => setQ(e.target.value)}>
              <option value="">শুধু অবস্থান</option>
              {meta.sections.map((s) => <optgroup key={s.id} label={s.bn}>{meta.questions.filter((x) => x.section === s.id && x.id !== "6-Q20" && !x.tally).map((x) => <option key={x.id} value={x.id}>{x.bn}</option>)}</optgroup>)}
            </select></label>
        </div>
        <div className="chips" role="group" aria-label="দ্রুত বাছাই">
          {QUICK.map(([id, l]) => <button key={id} type="button" aria-pressed={q === id} onClick={() => setQ(q === id ? "" : id)}>{l}</button>)}
        </div>
        {chosen && <div className="now"><p>{chosen.bn}</p>
          <ul className="legend">
            <li><i className="pin good">{SIGN.good}</i>{chosen.negative ? "না" : "আছে"} <b>{bn(count("good"))}</b></li>
            <li><i className="pin mid">{SIGN.mid}</i>আংশিক <b>{bn(count("mid"))}</b></li>
            <li><i className="pin bad">{SIGN.bad}</i>{chosen.negative ? "হ্যাঁ, সমস্যা" : "নেই"} <b>{bn(count("bad"))}</b></li>
            <li><i className="pin none">{SIGN.none}</i>প্রযোজ্য নয় <b>{bn(count("none"))}</b></li>
          </ul>
          <Link href={`/questions/${chosen.id}`}>সব বিদ্যালয়ের উত্তর দেখুন</Link></div>}
        <p className="count" aria-live="polite">{bn(list.length)}টি বিদ্যালয়{lost > 0 && `, এর ${bn(lost)}টির অবস্থান মানচিত্রে নেই`}</p>
        <ul className="results">
          {list.map((s) => <li key={s.id}><button type="button" aria-current={s.id === picked || undefined} onClick={() => setPicked(s.id)}>
            <span className={`pin ${s.tone}`} aria-hidden="true">{s.tone === "plain" ? "" : SIGN[s.tone]}</span>
            <span><b>{s.name}</b><small>{unionName(s.union)}, শিক্ষার্থী {bn(s.students)}{s.lat === null && ", অবস্থান নেই"}</small></span></button></li>)}
          {!list.length && <li className="empty">এই নামে কোনো বিদ্যালয় পাওয়া যায়নি। নামের একটি অংশ লিখে দেখুন।</li>}
        </ul>
      </div>
      <div className="stage">
        <SchoolMap pins={pins} union={union} selected={picked} zoomTo={picked} onSelect={setPicked} onUnion={(u) => { setUnion(u === union ? "" : u); setPicked(""); }} />
        {sel && <article className="card-pop" aria-live="polite">
          <button type="button" className="x" onClick={() => setPicked("")} aria-label="বন্ধ করুন">×</button>
          <h2>{sel.name}</h2><p>{unionName(sel.union)}</p>
          <dl><div><dt>শিক্ষার্থী</dt><dd>{bn(sel.students)}</dd></div><div><dt>শিক্ষক</dt><dd>{bn(sel.teachers)}</dd></div><div><dt>সংকটজনক বিষয়</dt><dd>{bn(sel.critical)}</dd></div></dl>
          {chosen && <p className="ans"><span className={`pin ${sel.tone}`}>{sel.tone !== "plain" && SIGN[sel.tone]}</span>{sel.st ? STATUS[sel.st] : "উত্তর নেই"}</p>}
          {sel.lat === null && <p className="warn">এই বিদ্যালয়ের সঠিক অবস্থান এখনো যোগ করা হয়নি।</p>}
          <Link className="btn" href={`/schools/${sel.id}`}>সব তথ্য দেখুন</Link>
        </article>}
      </div>
    </section>
  );
}
