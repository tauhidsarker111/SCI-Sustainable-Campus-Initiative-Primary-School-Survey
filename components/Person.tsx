"use client";
import { useEffect, useId, useRef, useState } from "react";

/**
 * A footer person. Pointing at the photo or name shows a large photo and their website.
 * The card stays while the mouse is on it. On phones, and with the keyboard, a tap or Enter opens it.
 */
export default function Person({ label, name, line, url, small, large, dev }: { label: string; name: string; line?: string; url: string; small: string; large: string; dev?: boolean }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), id = useId();
  const size = dev ? 36 : 52;
  const later = (show: boolean, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(show), ms); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("pointerdown", away); addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div ref={wrap} className={`who-wrap${dev ? " dev" : ""}`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") later(true, 80); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") later(false, 220); }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" className={`who${dev ? " dev" : ""}`} aria-expanded={open} aria-controls={id} onClick={() => { clearTimeout(timer.current); setOpen(true); }}>
        <img src={small} alt="" width={size} height={size} /><span className="who-text"><small>{label}</small><b>{name}</b>{line && <span>{line}</span>}</span>
      </button>
      {open && <div id={id} className="person-hold"><div className="person">
        <button type="button" className="x" onClick={() => setOpen(false)} aria-label="বন্ধ করুন">×</button>
        <img src={large} alt={name} width={720} height={900} />
        <div className="person-text"><small>{label}</small><strong>{name}</strong>{line && <p>{line}</p>}
          {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">ব্যক্তিগত ওয়েবসাইট দেখুন<span className="person-url">{url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span></a>}</div>
      </div></div>}
    </div>
  );
}
