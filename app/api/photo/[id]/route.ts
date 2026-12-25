import { db } from "@/lib/db";
import { isAdmin } from "@/lib/session";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const row = Number.isInteger(id) ? (await db().execute({ sql: "SELECT mime, bytes, approved FROM photos WHERE id=?", args: [id] })).rows[0] : undefined;
  if (!row || (!row.approved && !(await isAdmin()))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.bytes as ArrayBuffer), {
    headers: { "Content-Type": String(row.mime), "Cache-Control": row.approved ? "public, max-age=3600, s-maxage=86400" : "private, no-store" },
  });
}
