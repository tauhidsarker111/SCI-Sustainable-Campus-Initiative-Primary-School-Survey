"use client";
import { useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/app/admin/actions";

/** Keeps what was typed when saving fails, and warns before leaving with unsaved changes. */
export default function EditForm({ action, id, button = "সংরক্ষণ করুন", children }: { action: (f: FormData) => Promise<Result>; id: string; button?: string; children: ReactNode }) {
  const [r, setR] = useState<Result>({});
  const [busy, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  return (
    <form className="edit" onChange={() => { setDirty(true); setR({}); }} onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        try { const x = await action(data); setR(x ?? {}); if (x?.ok) setDirty(false); }
        catch (e) {
          if (String((e as { digest?: string })?.digest).startsWith("NEXT_REDIRECT")) throw e; // the server is opening another page
          setR({ error: "সংরক্ষণ হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" });
        }
      });
    }}>
      <input type="hidden" name="id" value={id} />
      {children}
      <div className="save"><button className="btn" disabled={busy}>{busy ? "সংরক্ষণ হচ্ছে…" : button}</button>{dirty && !busy && <span className="soft">সংরক্ষণ করা হয়নি</span>}<p aria-live="polite" className={r.error ? "warn" : r.ok ? "okay" : "none"}>{r.error ?? r.ok}</p></div>
    </form>
  );
}
