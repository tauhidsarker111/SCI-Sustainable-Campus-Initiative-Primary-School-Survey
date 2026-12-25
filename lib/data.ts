import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./db";
import type { Priority, Status } from "./meta";

export const TAG = "site";
type Pair = [number, number];
export type SchoolData = {
  ward: string | null; address: string | null; established: number | null; nationalized: number | null; headTeacher: string | null;
  ind: Record<"students" | "girls" | "boys" | "specialNeeds" | "poor" | "dropout" | "orphan" | "ethnic" | "posts" | "teachers" | "femaleTeachers" | "maleTeachers" | "trained", number>;
  cleaner: boolean; guard: boolean; enrol: Pair[]; enrolPrev: Pair[]; catchment: Pair[]; essentials: Pair[]; marks: (number | null)[][];
};
export type School = SchoolData & { id: string; name: string; union: string; emis: string; lat: number | null; lng: number | null; loc: string; critical: number; high: number; photos: number };
export type Answer = { school: string; q: string; status: Status | null; condition: number | null; priority: Priority | null; details: string | null; comment: string | null };
export type Need = { school: string; rank: number; need: string | null; reason: string | null; cost: string | null; body: string | null };
export type Note = { school: string; section: string; title: string; problems: string | null; actions: string | null; budget: number | null; timeline: string | null; body: string | null };
export type Tally = Record<Status, number> & { critical: number; high: number };

// Results are cached until an admin changes something (updateTag) or an hour passes.
// Each deployment has its own cache, because a deploy may load new data into the database.
const release = process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local";
const cached = <A extends unknown[], R>(name: string, fn: (...a: A) => Promise<R>) =>
  unstable_cache(fn, [name, release], { tags: [TAG], revalidate: 3600 });
const rows = async <T>(sql: string, args: (string | number)[] = []) => (await db().execute({ sql, args })).rows.map((r) => ({ ...r })) as T[];

const SCHOOL = `SELECT s.*, (SELECT count(*) FROM photos p WHERE p.school_id=s.id AND p.approved=1) AS photos,
  (SELECT count(*) FROM answers a WHERE a.school_id=s.id AND a.priority='critical') AS critical,
  (SELECT count(*) FROM answers a WHERE a.school_id=s.id AND a.priority='high') AS high FROM schools s`;
type Row = { id: string; name: string; union_code: string; emis: string; lat: number | null; lng: number | null; loc: string; data: string; critical: number; high: number; photos: number };
const toSchool = ({ data, union_code, ...r }: Row): School => ({ ...(JSON.parse(data) as SchoolData), ...r, union: union_code });

export const getSchools = cached("schools", async () => (await rows<Row>(`${SCHOOL} ORDER BY s.id`)).map(toSchool));
export const getSchool = cached("school", async (id: string) => {
  const [r] = await rows<Row>(`${SCHOOL} WHERE s.id=?`, [id]);
  return r ? toSchool(r) : null;
});
const ANSWER = `SELECT school_id AS school, question_id AS q, status, condition, priority,
  CASE WHEN hidden THEN NULL ELSE details END AS details, CASE WHEN hidden THEN NULL ELSE comment END AS comment FROM answers`;
export const getSchoolAnswers = cached("school-answers", (id: string) => rows<Answer>(`${ANSWER} WHERE school_id=?`, [id]));
export const getQuestionAnswers = cached("question-answers", (q: string) => rows<Answer>(`${ANSWER} WHERE question_id=? ORDER BY school_id`, [q]));
/** One letter per school (in id order) for each question: enough to colour the map. */
export const getStatusStrings = cached("status-strings", async () => {
  const ids = new Map((await rows<{ id: string }>("SELECT id FROM schools ORDER BY id")).map((r, i) => [r.id, i]));
  const list = await rows<{ q: string; school: string; status: string | null }>("SELECT question_id AS q, school_id AS school, status FROM answers");
  const code: Record<string, string> = { yes: "y", partial: "p", no: "n", na: "x", not_observed: "o" };
  const out: Record<string, string[]> = {};
  for (const r of list) (out[r.q] ??= Array(ids.size).fill("-"))[ids.get(r.school)!] = code[r.status ?? ""] ?? "-";
  return Object.fromEntries(Object.entries(out).map(([q, letters]) => [q, letters.join("")]));
});
export const getTallies = cached("tallies", async () => {
  const list = await rows<{ q: string; status: Status | null; priority: string | null; n: number }>(
    "SELECT question_id AS q, status, priority, count(*) AS n FROM answers GROUP BY 1,2,3");
  const out: Record<string, Tally> = {};
  for (const r of list) {
    const t = (out[r.q] ??= { yes: 0, partial: 0, no: 0, not_observed: 0, na: 0, critical: 0, high: 0 });
    if (r.status) t[r.status] += r.n;
    if (r.priority === "critical" || r.priority === "high") t[r.priority] += r.n;
  }
  return out;
});
export const getNeeds = cached("needs", (id: string) =>
  rows<Need>("SELECT school_id AS school, rank, need, reason, cost, body FROM needs WHERE hidden=0 AND (?1='' OR school_id=?1) ORDER BY school_id, rank", [id]));
export const getNotes = cached("notes", (id: string) =>
  rows<Note>("SELECT school_id AS school, section, title, problems, actions, budget, timeline, body FROM notes WHERE hidden=0 AND (?1='' OR school_id=?1) ORDER BY school_id", [id]));
export const getComments = cached("comments", (section: string) =>
  rows<{ school: string; q: string; priority: Priority | null; text: string }>(
    `SELECT school_id AS school, question_id AS q, priority, comment AS text FROM answers
     WHERE hidden=0 AND comment IS NOT NULL AND question_id LIKE ? ORDER BY school_id, question_id`, [`${section}-Q%`]));
export const getPhotos = cached("photos", (id: string) =>
  rows<{ id: number; question_id: string | null; section: string | null }>("SELECT id, question_id, section FROM photos WHERE school_id=? AND approved=1 ORDER BY section, id", [id]));
