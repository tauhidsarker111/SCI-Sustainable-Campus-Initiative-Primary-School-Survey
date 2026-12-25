// Copies survey photos from KoboToolbox into the database. Needs KOBO_TOKEN in .env.local.
// Signatures, team photos and special-needs photos are skipped. New photos stay hidden
// until they are approved in /admin. Safe to stop and run again: finished photos are skipped.
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { openDb } from "./db.mjs";

const { KOBO_TOKEN: token, KOBO_ASSET: asset = "aqwtonRWf2VVPdCjF3DU73" } = process.env;
const base = new URL(process.env.KOBO_BASE || "https://kf.kobotoolbox.org").origin;
if (!token) { console.error("KOBO_TOKEN is empty. Put your token in .env.local (see "Import photos" in README)."); process.exit(1); }
const { schoolIdField, fields } = JSON.parse(await readFile(new URL("../data/photo-fields.json", import.meta.url), "utf8"));
const db = openDb();
const known = new Set((await db.execute("SELECT id FROM schools")).rows.map((r) => r.id));
const done = new Set((await db.execute("SELECT source FROM photos WHERE source IS NOT NULL")).rows.map((r) => r.source));

/** The token is only ever sent to the Kobo server itself. */
async function kobo(url) {
  const u = new URL(url, base);
  if (u.origin !== base) throw new Error(`Unexpected address: ${u.origin}`);
  for (let i = 0; ; i++) {
    const r = await fetch(u, { headers: { Authorization: `Token ${token}` }, signal: AbortSignal.timeout(60_000) });
    if (r.ok) return r;
    if (r.status === 401 || r.status === 403) throw new Error("Kobo did not accept the token. Check KOBO_TOKEN and that this account can open the project.");
    if (i === 3) throw new Error(`Kobo answered ${r.status}`);
    await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i));
  }
}

const jobs = []; let unknown = 0;
for (let url = `/api/v2/assets/${asset}/data/?format=json&limit=100`; url; ) {
  const page = await (await kobo(url)).json();
  for (const s of page.results) {
    const id = String(s[schoolIdField] ?? "").trim().toLowerCase();
    if (!known.has(id)) { unknown++; continue; }
    for (const a of s._attachments ?? []) {
      const f = fields[a.question_xpath];
      if (!f || !String(a.mimetype).startsWith("image/") || a.is_deleted) continue;
      const source = `kobo:${s._id}:${a.question_xpath}`;
      if (!done.has(source)) jobs.push({ id, f, source, url: a.download_large_url || a.download_url });
    }
  }
  url = page.next;
}
console.log(`${jobs.length} new photos${unknown ? `, ${unknown} submissions without a known Survey ID` : ""}`);
let ok = 0, failed = 0;
async function worker() {
  for (let j; (j = jobs.shift()); ) {
    try {
      const raw = Buffer.from(await (await kobo(j.url)).arrayBuffer());
      // Re-encoding also removes GPS and camera details stored in the photo.
      const bytes = await sharp(raw).rotate().resize(1100, 1100, { fit: "inside", withoutEnlargement: true }).webp({ quality: 62 }).toBuffer();
      await db.execute({ sql: "INSERT INTO photos (school_id,question_id,section,source,mime,bytes) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING", args: [j.id, j.f.question, j.f.section, j.source, "image/webp", bytes] });
      ok++;
    } catch (e) { failed++; if (failed <= 5) console.error(`\n${j.source}: ${e.message}`); }
    process.stdout.write(`\rsaved ${ok}, failed ${failed}, left ${jobs.length}   `);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log("\nDone. Approve the photos in /admin."); db.close();
process.exitCode = failed ? 1 : 0;
