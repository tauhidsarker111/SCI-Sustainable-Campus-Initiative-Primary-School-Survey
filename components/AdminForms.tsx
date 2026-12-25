"use client";
import { useActionState, useMemo, useState } from "react";
import { addPhoto, saveLocation, signIn, type Result } from "@/app/admin/actions";
import { bn } from "@/lib/meta";
import { inKaliganj, parsePlace } from "@/lib/place";
import { savePassword, savePortrait } from "@/app/admin/site-actions";
import EditForm from "./EditForm";
import SchoolMap from "./SchoolMap";

const Say = ({ r }: { r: Result }) => <p aria-live="polite" className={r.error ? "warn" : r.ok ? "okay" : "none"}>{r.error ?? r.ok}</p>;

/** Password field with a show/hide button. */
function Secret({ name, label, auto }: { name: string; label: string; auto: string }) {
  const [shown, setShown] = useState(false);
  return <div className="field"><label htmlFor={name}>{label}</label><div className="secret"><input id={name} type={shown ? "text" : "password"} name={name} required autoComplete={auto} autoCapitalize="none" autoCorrect="off" spellCheck={false} /><button type="button" aria-pressed={shown} aria-controls={name} aria-label={`${label} ${shown ? "লুকান" : "দেখান"}`} onClick={() => setShown(!shown)}>{shown ? "লুকান" : "দেখান"}</button></div></div>;
}
export function LoginForm() {
  const [r, act, busy] = useActionState(signIn, {});
  return <form action={act} className="stack"><Secret name="password" label="পাসওয়ার্ড" auto="current-password" /><button className="btn" disabled={busy}>লগইন</button><Say r={r} /></form>;
}
export function PasswordForm() {
  const [done, setDone] = useState(0);
  return <EditForm id="site" button="পাসওয়ার্ড বদলান" action={async (f) => { const r = await savePassword(f); if (r.ok) setDone(done + 1); return r; }}><div className="stack narrow-form" key={done}><Secret name="current" label="বর্তমান পাসওয়ার্ড" auto="current-password" /><Secret name="next" label="নতুন পাসওয়ার্ড, অন্তত ১০ অক্ষর" auto="new-password" /><Secret name="again" label="নতুন পাসওয়ার্ড আবার লিখুন" auto="new-password" /></div></EditForm>;
}
export function Portrait({ k, label, src }: { k: string; label: string; src: string }) {
  const [r, setR] = useState<Result>({});
  const send = async (f?: File) => {
    if (!f) return;
    try { const form = new FormData(); form.set("key", k); form.set("photo", await shrink(f, true), "photo.jpg"); setR(await savePortrait(form)); }
    catch { setR({ error: "ছবিটি পড়া যায়নি।" }); }
  };
  return <div className="portrait"><img src={src} alt="" width={96} height={96} /><div><b>{label}</b><label className="field"><span>নতুন ছবি বাছুন</span><input type="file" accept="image/*" onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} /></label><Say r={r} /></div></div>;
}

export function LocationForm({ id, name, union, lat, lng }: { id: string; name: string; union: string; lat: number | null; lng: number | null }) {
  const [r, act, busy] = useActionState(saveLocation, {});
  const [at, setAt] = useState<[number, number] | null>(lat !== null && lng !== null ? [lat, lng] : null);
  const [text, setText] = useState("");
  const [say, setSay] = useState("");
  const none = useMemo(() => [], []);
  const pick = (a: number, b: number, from = "") => { if (inKaliganj(a, b)) { setAt([a, b]); setSay(from); } else setSay("এই অবস্থান কালীগঞ্জ উপজেলার বাইরে।"); };
  const read = (t: string) => { setText(t); const p = parsePlace(t); if (p) pick(p[0], p[1], "লেখা থেকে অবস্থান নেওয়া হয়েছে। মানচিত্রে মিলিয়ে সংরক্ষণ করুন।"); else setSay(t.trim() ? "লিংক বা সংখ্যায় অবস্থান পাওয়া যায়নি। ছোট লিংক (maps.app.goo.gl) হলে আগে খুলে পুরো ঠিকানাটি কপি করুন।" : ""); };
  const here = () => navigator.geolocation.getCurrentPosition((p) => pick(+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6), `আপনার বর্তমান অবস্থান, প্রায় ${Math.round(p.coords.accuracy)} মিটার নির্ভুলতা।`), () => setSay("ফোন বা কম্পিউটারের অবস্থান পাওয়া যায়নি।"), { enableHighAccuracy: true });
  return (
    <form action={act} className="locate">
      <div className="stack">
        <p>নিচের যেকোনো একটি উপায় বেছে নিন। তারপর সংরক্ষণ করুন।</p>
        <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/${encodeURIComponent(`${name} কালীগঞ্জ গাজীপুর`)}`}>১. গুগল ম্যাপে এই বিদ্যালয় খুঁজুন</a>
        <label className="field"><span>২. গুগল ম্যাপের লিংক বা জিপিএস সংখ্যা বসান</span><input value={text} onChange={(e) => read(e.target.value)} placeholder="23.9500, 90.5600" /></label>
        <button type="button" className="btn ghost" onClick={here}>৩. বিদ্যালয়ে দাঁড়িয়ে আমার অবস্থান নিন</button>
        <p>৪. অথবা মানচিত্রে সঠিক জায়গায় চাপ দিন। মানচিত্র বড় করতে + চাপুন, বা Ctrl ধরে স্ক্রল করুন।</p>
        <input type="hidden" name="id" value={id} /><input type="hidden" name="lat" value={at?.[0] ?? ""} /><input type="hidden" name="lng" value={at?.[1] ?? ""} />
        <p className="coords">{at ? `${at[0]}, ${at[1]}` : "এখনো কোনো জায়গা বাছাই হয়নি"}</p>
        {say && <p className="count">{say}</p>}
        <button className="btn" disabled={!at || busy}>অবস্থান সংরক্ষণ করুন</button><Say r={r} />
      </div>
      <SchoolMap pins={none} union={union} base="satellite" picked={at} onPick={(a, b) => pick(a, b)} />
    </form>
  );
}

/** Shrinks the photo in the browser, which also removes GPS and camera details from it. */
async function shrink(file: File, portrait = false): Promise<Blob> {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = portrait ? 720 : Math.round(bmp.width * k); c.height = portrait ? 900 : Math.round(bmp.height * k);
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  if (portrait) { // 4:5, from the upper middle, where the face usually is
    const w = Math.min(bmp.width, bmp.height * 0.8), h = w * 1.25;
    g.drawImage(bmp, (bmp.width - w) / 2, (bmp.height - h) * 0.2, w, h, 0, 0, 720, 900);
  } else g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), "image/jpeg", 0.78));
}
export function PhotoUpload({ id, sections }: { id: string; sections: string[][] }) {
  const [section, setSection] = useState("");
  const [r, setR] = useState<Result>({});
  const [busy, setBusy] = useState(false);
  const send = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true); let done = 0;
    for (const f of files) {
      try { const form = new FormData(); form.set("id", id); form.set("section", section); form.set("photo", await shrink(f), "photo.jpg"); const x = await addPhoto(form); if (x.error) { setR(x); break; } done++; setR({ ok: `${bn(done)}টি ছবি যোগ হয়েছে।` }); }
      catch { setR({ error: `${bn(done)}টি ছবি যোগ হয়েছে। ${f.name} পড়া যায়নি।` }); break; }
    }
    setBusy(false);
  };
  return <div className="filters"><label className="field"><span>কোন বিষয়ের ছবি</span><select value={section} onChange={(e) => setSection(e.target.value)}><option value="">সাধারণ ছবি</option>{sections.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    <label className="field"><span>ছবি বাছুন</span><input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { void send([...(e.target.files ?? [])]); e.target.value = ""; }} /></label><Say r={busy ? { ok: "ছবি পাঠানো হচ্ছে…" } : r} /></div>;
}
