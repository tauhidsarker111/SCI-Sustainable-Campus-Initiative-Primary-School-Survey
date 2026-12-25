import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PasswordForm, Portrait } from "@/components/AdminForms";
import EditForm from "@/components/EditForm";
import { getSite, getUpazila, SITE } from "@/lib/data";
import { db } from "@/lib/db";
import { meta, STATUS } from "@/lib/meta";
import { isAdmin } from "@/lib/session";
import { saveSite, saveUpazila } from "../site-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ওয়েবসাইটের তথ্য ও পাসওয়ার্ড", robots: { index: false } };
const LABELS: Record<keyof typeof SITE, string> = { presenter: "শিরোনামের উপরের লেখা", title: "মূল শিরোনাম", org: "দপ্তরের নাম", byLabel: "বাম পাশের পরিচয়", byName: "বাস্তবায়নকারীর নাম", byLine: "পদবি ও ঠিকানা", byUrl: "বাস্তবায়নকারীর ওয়েবসাইট", devLabel: "ডান পাশের পরিচয়", devName: "ডেভেলপারের নাম", devUrl: "ডেভেলপারের ওয়েবসাইট" };
const TALLY: [string, string][] = [...Object.entries(STATUS), ["critical", "সংকটজনক"], ["high", "উচ্চ অগ্রাধিকার"]];

export default async function Settings() {
  if (!(await isAdmin())) redirect("/admin");
  const [s, whole, log] = await Promise.all([getSite(), getUpazila(), db().execute("SELECT id, item, at FROM edits WHERE school_id='site' ORDER BY id DESC LIMIT 10").then((r) => r.rows)]);
  const photo = (k: string) => (s.photos[k] ? `/api/asset/${k}?v=${s.photos[k]}` : `/${k}.webp`);
  return (
    <div className="wrap">
      <p className="crumb"><Link href="/admin">প্রশাসন</Link></p><h1>ওয়েবসাইটের তথ্য ও পাসওয়ার্ড</h1>
      <nav className="jump" aria-label="এই পাতায়"><a href="#password">পাসওয়ার্ড</a><a href="#site">শিরোনাম ও ফুটার</a><a href="#portraits">ফুটারের ছবি</a><a href="#whole">উপজেলার মোট তথ্য</a></nav>
      <section id="password"><h2>পাসওয়ার্ড বদলান</h2><p className="lead">নতুন পাসওয়ার্ড লিখে রাখুন। ভুলে গেলে Vercel-এ ADMIN_PASSWORD বদলে আবার প্রকাশ করলে সেটি কাজ করবে।</p><PasswordForm /></section>
      <section id="site"><h2>শিরোনাম ও ফুটার</h2><EditForm action={saveSite} id="site"><div className="grid two" key={JSON.stringify(s)}>{(Object.keys(LABELS) as (keyof typeof SITE)[]).map((k) => <label className="field" key={k}><span>{LABELS[k]}</span><input name={k} defaultValue={s[k]} maxLength={160} /></label>)}</div></EditForm></section>
      <section id="portraits"><h2>ফুটারের ছবি</h2><div className="grid two"><Portrait k="uno" label={s.byName} src={photo("uno")} /><Portrait k="developer" label={s.devName} src={photo("developer")} /></div></section>
      <section id="whole"><h2>উপজেলার মোট তথ্য</h2><p className="lead">এই তথ্যগুলো বিদ্যালয় ধরে দেখানো হয় না, যাতে কোনো শিশুর পরিচয় বোঝা না যায়। তাই শুধু উপজেলার মোট বদলানো যায়।</p>
        <EditForm action={saveUpazila} id="site"><div className="stack" key={JSON.stringify(whole)}>
          <h3>বিশেষ চাহিদাসম্পন্ন শিক্ষার্থী, ধরন অনুযায়ী</h3><div className="grid two">{whole.disability.slice(0, -1).map(([l, n], i) => <label className="field" key={l}><span>{l}</span><input name={`d.${i}`} inputMode="numeric" defaultValue={n} /></label>)}</div>
          <h3>সহায়তার প্রশ্ন, কতটি বিদ্যালয় কী উত্তর দিয়েছে</h3><div className="scroll"><table className="pairs"><thead><tr><th scope="col">প্রশ্ন</th>{TALLY.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead><tbody>{meta.questions.filter((q) => q.tally).map((q) => <tr key={q.id}><th scope="row">{q.bn}</th>{TALLY.map(([k, l]) => <td key={k}><input name={`${q.id}.${k}`} inputMode="numeric" aria-label={`${q.bn}, ${l}`} defaultValue={(whole.tallies[q.id] as Record<string, number>)[k]} /></td>)}</tr>)}</tbody></table></div>
        </div></EditForm></section>
      {log.length > 0 && <section><h2>সাম্প্রতিক পরিবর্তন</h2><ul className="log">{log.map((e) => <li key={String(e.id)}><b>{String(e.item)}</b> <small className="soft">{new Date(`${String(e.at).replace(" ", "T")}Z`).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })}</small></li>)}</ul></section>}
    </div>
  );
}
