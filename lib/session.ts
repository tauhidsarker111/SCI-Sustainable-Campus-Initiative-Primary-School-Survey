import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { db } from "./db";

const NAME = "admin_session", HOURS = 12, WINDOW = 15 * 60_000, TRIES = 8;
export const MIN_PASSWORD = 10;
const slow = promisify(scrypt) as (p: string, salt: string, n: number) => Promise<Buffer>;
const stretch = async (p: string, salt: string) => (await slow(p, salt, 64)).toString("hex");
const sha = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

const setting = () => { const p = process.env.ADMIN_PASSWORD?.trim() ?? ""; return p.length >= MIN_PASSWORD ? p : null; };
export const adminReady = () => setting() !== null;

/**
 * A password chosen on the website is stored only as a salted scrypt hash. It also remembers
 * which ADMIN_PASSWORD it replaced: change that setting in Vercel and it takes over again,
 * so a forgotten password can always be reset there.
 */
type Stored = { salt: string; hash: string; replaces: string };
let known: { id: string; valid: boolean } | null = null;
async function chosen(env: string): Promise<Stored | null> {
  const row = (await db().execute("SELECT value FROM settings WHERE key='admin_password'")).rows[0];
  if (!row) return null;
  const s = JSON.parse(String(row.value)) as Stored;
  if (known?.id !== s.salt) known = { id: s.salt, valid: same(await stretch(env, s.salt), s.replaces) };
  return known.valid ? s : null;
}
const signKey = (env: string, s: Stored | null) => `session:${env}:${s?.hash ?? ""}`;
const sign = (exp: string, key: string) => createHmac("sha256", key).update(exp).digest("hex");
const matches = async (given: string, env: string, s: Stored | null) => (s ? same(await stretch(given, s.salt), s.hash) : same(given, env));

export async function isAdmin() {
  const env = setting(), [exp, mac] = ((await cookies()).get(NAME)?.value ?? "").split(".");
  if (!env || !exp || !mac || !(Number(exp) > Date.now())) return false;
  return same(sign(exp, signKey(env, await chosen(env))), mac);
}
async function open(env: string, s: Stored | null) {
  const exp = String(Date.now() + HOURS * 3_600_000);
  (await cookies()).set(NAME, `${exp}.${sign(exp, signKey(env, s))}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600 });
}

/** Checks a password. After 8 wrong tries from one address it answers "wait" for 15 minutes. */
async function check(given: string, env: string, s: Stored | null): Promise<"ok" | "wrong" | "wait"> {
  const ip = sha(((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim()).toString("hex").slice(0, 16);
  await db().execute({ sql: "DELETE FROM login_attempts WHERE at < ?", args: [Date.now() - WINDOW] });
  const { rows } = await db().execute({ sql: "SELECT count(*) AS n FROM login_attempts WHERE ip = ?", args: [ip] });
  if (Number(rows[0].n) >= TRIES) return "wait";
  if (await matches(given, env, s)) return "ok";
  await db().execute({ sql: "INSERT INTO login_attempts (ip, at) VALUES (?, ?)", args: [ip, Date.now()] });
  return "wrong";
}
export async function login(given: string): Promise<"ok" | "wrong" | "wait"> {
  const env = setting();
  if (!env) return "wrong";
  const s = await chosen(env), r = await check(given.slice(0, 200), env, s);
  if (r === "ok") await open(env, s);
  return r;
}
export async function changePassword(current: string, next: string): Promise<"ok" | "wrong" | "wait"> {
  const env = setting();
  if (!env || !(await isAdmin())) return "wrong";
  const r = await check(current.slice(0, 200), env, await chosen(env));
  if (r !== "ok") return r;
  const salt = randomBytes(16).toString("hex"), s: Stored = { salt, hash: await stretch(next, salt), replaces: await stretch(env, salt) };
  await db().execute({ sql: "INSERT INTO settings (key, value) VALUES ('admin_password', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", args: [JSON.stringify(s)] });
  await open(env, s); // other devices are logged out, this one stays in
  return "ok";
}
export async function logout() { (await cookies()).delete(NAME); }
