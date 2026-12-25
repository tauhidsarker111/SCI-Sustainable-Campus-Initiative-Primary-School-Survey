import { db } from "@/lib/db";

/** Footer photos chosen in /admin/settings. The address changes with each new photo, so it can be cached. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const row = (await db().execute({ sql: "SELECT mime, bytes FROM assets WHERE key=?", args: [(await params).key] })).rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.bytes as ArrayBuffer), { headers: { "Content-Type": String(row.mime), "Cache-Control": "public, max-age=31536000, immutable" } });
}
