import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "./db";

const NAME = "admin_session", HOURS = 12, WINDOW = 15 * 60_000, TRIES = 8;
const password = () => { const p = process.env.ADMIN_PASSWORD ?? ""; return p.length >= 10 ? p : null; };
const hash = (s: string) => createHash("sha256").update(s).digest();
const sign = (exp: string, key: string) => createHmac("sha256", `session:${key}`).update(exp).digest("hex");

export const adminReady = () => password() !== null;
export async function isAdmin() {
  const key = password(), [exp, mac] = ((await cookies()).get(NAME)?.value ?? "").split(".");
  if (!key || !exp || !mac || Number(exp) < Date.now()) return false;
  return timingSafeEqual(hash(sign(exp, key)), hash(mac));
}
export async function login(given: string): Promise<"ok" | "wrong" | "wait"> {
  const key = password();
  if (!key) return "wrong";
  const ip = createHash("sha256").update(((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim()).digest("hex").slice(0, 16);
  const since = Date.now() - WINDOW;
  await db().execute({ sql: "DELETE FROM login_attempts WHERE at < ?", args: [since] });
  const { rows } = await db().execute({ sql: "SELECT count(*) AS n FROM login_attempts WHERE ip = ?", args: [ip] });
  if (Number(rows[0].n) >= TRIES) return "wait";
  if (!timingSafeEqual(hash(given), hash(key))) {
    await db().execute({ sql: "INSERT INTO login_attempts (ip, at) VALUES (?, ?)", args: [ip, Date.now()] });
    return "wrong";
  }
  const exp = String(Date.now() + HOURS * 3_600_000);
  (await cookies()).set(NAME, `${exp}.${sign(exp, key)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600 });
  return "ok";
}
export async function logout() { (await cookies()).delete(NAME); }
