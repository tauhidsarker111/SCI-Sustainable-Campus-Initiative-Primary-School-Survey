"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import SchoolMap, { type Pin, type Shade } from "./SchoolMap";
import { bn, meta, question, SIGN, STATUS, tone, unionName, type Status, type Tone } from "@/lib/meta";

export type MapSchool = { id: string; name: string; emis: string; union: string; lat: number | null; lng: number | null; loc: string; students: number; teachers: number; critical: number };
/** The list shows only the largest schools, so the page itself scrolls instead of a box inside it. */
const TOP = 10;
const LETTER: Record<string, Status | undefined> = { y: "yes", p: "partial", n: "no", x: "na", o: "not_observed" };
const QUICK: [string, string][] = [["3-Q1", "শ্রেণিকক্ষ"], ["4-Q1", "নিরাপদ পানি"], ["4-Q6", "আলাদা টয়লেট"], ["5-Q1", "সীমানা প্রাচীর"], ["6-Q1", "খেলার মাঠ"], ["7-Q16", "বিদ্যুৎ"], ["7-Q4", "ইন্টারনেট"], ["8-Q6", "লাইব্রেরি"]];
const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/ী/g, "ি").replace(/ূ/g, "ু").replace(/ঙ্গ/g, "ংগ").replace(/[\s.,।\-]+/g, " ").trim();

/** Counts up or down to the new number. */
function Num({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) { from.current = value; setShown(value); return; }
    const start = from.current, t0 = performance.now();
    let id = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 450), now = Math.round(start + (value - start) * (1 - (1 - k) ** 3));
      from.current = now; setShown(now);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <>{bn(shown)}</>;
}

export default function Explorer({ schools, status, initialQ }: { schools: MapSchool[]; status: Record<string, string>; initialQ: string }) {
  const [text, setText] = useState("");
  const [union, setUnion] = useState("");
  const [q, setQ] = useState(status[initialQ] ? initialQ : "");
  const [picked, setPicked] = useState("");
  const [hover, setHover] = useState("");
  const [tour, setTour] = useState(false);
  const chosen = question(q);

  const all = useMemo(() => schools.map((s, i) => {
    const st = q ? LETTER[status[q]?.[i] ?? "-"] : undefined;
    return { ...s, st, tone: (q ? tone(st, chosen?.negative ?? false) : "plain") as Tone | "plain", key: clean(`${s.name} ${s.emis} ${s.id} ${unionName(s.union)}`) };
  }), [schools, status, q, chosen]);
  const list = useMemo(() => {
    const words = clean(text).split(" ").filter(Boolean);
    return all.filter((s) => (!union || s.union === union) && words.every((w) => s.key.includes(w)));
  }, [all, text, union]);
  const pins: Pin[] = useMemo(() => list.filter((s) => s.lat !== null).map((s) => ({ id: s.id, name: s.name, union: s.union, lat: s.lat!, lng: s.lng!, tone: s.tone, size: s.students < 100 ? 0 : s.students < 200 ? 1 : 2, label: q ? (s.st ? STATUS[s.st] : "উত্তর নেই") : `${bn(s.students)} জন শিক্ষার্থী` })), [list, q]);
  const count = (t: Tone) => list.filter((s) => s.tone === t).length;
  const shade: Shade = useMemo(() => {
    const rows = meta.unions.map((u) => {
      const own = all.filter((s) => s.union === u.code), asked = own.filter((s) => s.tone !== "none"), good = asked.filter((s) => s.tone === "good").length;
      const students = own.reduce((n, s) => n + s.students, 0);
      return { code: u.code, students, share: asked.length ? good / asked.length : 0, schools: own.length };
    });
    const max = Math.max(...rows.map((r) => r.students)), min = Math.min(...rows.map((r) => r.students));
    return Object.fromEntries(rows.map((r) => [r.code, q
      ? { level: r.share, note: `${bn(Math.round(r.share * 100))}% ভালো` }
      : { level: max > min ? (r.students - min) / (max - min) : 0.5, note: `${bn(r.schools)}টি বিদ্যালয়` }]));
  }, [all, q]);
  const focus = hover || union, area = all.filter((s) => !focus || s.union === focus);
  const total = (f: (s: MapSchool) => number) => area.reduce((n, s) => n + f(s), 0);

  // The tour moves through the unions until the visitor touches anything.
  useEffect(() => {
    if (!tour) return;
    const codes = meta.unions.map((u) => u.code);
    let i = 0;
    const next = () => { if (i === codes.length) { setTour(false); setUnion(""); } else setUnion(codes[i++]); };
    setPicked(""); next();
    const id = setInterval(next, 3200), stop = () => setTour(false);
    const late = setTimeout(() => { addEventListener("pointerdown", stop); addEventListener("keydown", stop); }, 300);
    return () => { clearInterval(id); clearTimeout(late); removeEventListener("pointerdown", stop); removeEventListener("keydown", stop); };
  }, [tour]);
  const sel = all.find((s) => s.id === picked);
  const card = useRef<HTMLElement>(null);
  // On a phone the map is above the list, so the card can open off screen.
  useEffect(() => { card.current?.scrollIntoView({ block: "nearest" }); }, [picked]);
  const top = useMemo(() => [...list].sort((a, b) => b.students - a.students).slice(0, TOP), [list]);

  return (
    <section className="explorer" id="map">
      <div className="panel">
        <h1>এক নজরে কালীগঞ্জের <b>{bn(schools.length)}টি</b> প্রাথমিক বিদ্যালয়</h1>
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
        <p className="count" aria-live="polite">{list.length > TOP ? `শিক্ষার্থী সংখ্যায় শীর্ষ ${bn(TOP)}টি বিদ্যালয়` : `${bn(list.length)}টি বিদ্যালয়`}</p>
        <ul className="results">
          {top.map((s) => <li key={s.id}><button type="button" aria-current={s.id === picked || undefined} onClick={() => setPicked(s.id)}>
            <span className={`pin ${s.tone}`} aria-hidden="true">{s.tone === "plain" ? "" : SIGN[s.tone]}</span>
            <span><b>{s.name}</b><small>{unionName(s.union)}, শিক্ষার্থী {bn(s.students)}{s.lat === null && ", অবস্থান নেই"}</small></span></button></li>)}
          {!list.length && <li className="empty">এই নামে কোনো বিদ্যালয় পাওয়া যায়নি। নামের একটি অংশ লিখে দেখুন।</li>}
          {list.length > TOP && <li className="more"><Link href={union ? `/schools?union=${union}` : "/schools"}>{union && `${unionName(union)}: `}সব বিদ্যালয়ের তালিকা দেখুন</Link></li>}
        </ul>
      </div>
      <div className="stage" data-full>
        <div className="hud" aria-live={tour ? "off" : "polite"}>
          <b>{focus ? unionName(focus) : "কালীগঞ্জ উপজেলা"}</b>
          <dl><div><dt>বিদ্যালয়</dt><dd><Num value={area.length} /></dd></div><div><dt>শিক্ষার্থী</dt><dd><Num value={total((s) => s.students)} /></dd></div><div><dt>শিক্ষক</dt><dd><Num value={total((s) => s.teachers)} /></dd></div></dl>
          <button type="button" onClick={() => setTour((t) => !t)}>{tour ? "থামান" : "▶ ইউনিয়ন ঘুরে দেখুন"}</button>
        </div>
        <SchoolMap shade={shade} onHover={setHover} pins={pins} union={union} selected={picked} zoomTo={picked} onSelect={setPicked} onUnion={(u) => { setUnion(u === union ? "" : u); setPicked(""); }} />
        {!sel && <p className="scale">{q ? <><i className="ramp" />কম থেকে বেশি বিদ্যালয়ের উত্তর ভালো</> : <><i className="ramp" />কম থেকে বেশি শিক্ষার্থী<span className="sizes"><i className="pin plain s0" /><i className="pin plain s1" /><i className="pin plain s2" /></span>১০০-র কম, ১০০–১৯৯, ২০০+</>}</p>}
        {sel && <article ref={card} className="card-pop" aria-live="polite">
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
