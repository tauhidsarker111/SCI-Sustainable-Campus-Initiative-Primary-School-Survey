// Creates the tables and loads data/schools.json once. After that the website's own data is
// the original: edits made in /admin are never overwritten, unless you run it with --force.
import { readFile } from "node:fs/promises";
import { openDb } from "./db.mjs";

const db = openDb();
const schema = await readFile(new URL("../lib/schema.sql", import.meta.url), "utf8");
const schools = JSON.parse(await readFile(new URL("../data/schools.json", import.meta.url), "utf8"));
await db.executeMultiple(schema);
if (!(await db.execute("PRAGMA table_info(schools)")).rows.some((c) => c.name === "hidden")) await db.execute("ALTER TABLE schools ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0");

const loaded = async () => (await db.execute("SELECT 1 FROM settings WHERE key='loaded'")).rows.length > 0;
const markLoaded = () => db.execute("INSERT INTO settings (key, value) VALUES ('loaded', datetime('now')) ON CONFLICT DO NOTHING");
if (!process.argv.includes("--force")) {
  if (!(await loaded())) {
    // Databases filled before this mark existed: complete ones are marked, not loaded again.
    const sum = (f) => schools.reduce((n, s) => n + f(s), 0);
    const want = [schools.length, sum((s) => Object.keys(s.answers).length), sum((s) => s.needs.length), sum((s) => s.notes.length)];
    const { rows } = await db.execute("SELECT (SELECT count(*) FROM schools) a, (SELECT count(*) FROM answers) b, (SELECT count(*) FROM needs) c, (SELECT count(*) FROM notes) d");
    if ([rows[0].a, rows[0].b, rows[0].c, rows[0].d].every((n, i) => Number(n) >= want[i])) await markLoaded();
  }
  if (await loaded()) { console.log("Survey data is already in the database, nothing changed."); db.close(); process.exit(0); }
}

const statements = [];
for (const s of schools) {
  const { id, name, union, emis, lat, lng, loc, answers, needs, notes, ...data } = s;
  statements.push({
    sql: `INSERT INTO schools (id,name,union_code,emis,lat,lng,loc,data) VALUES (?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name, union_code=excluded.union_code, emis=excluded.emis, data=excluded.data,
            lat=CASE WHEN loc='admin' THEN lat ELSE excluded.lat END,
            lng=CASE WHEN loc='admin' THEN lng ELSE excluded.lng END,
            loc=CASE WHEN loc='admin' THEN loc ELSE excluded.loc END`,
    args: [id, name, union, emis, lat, lng, loc, JSON.stringify(data)],
  });
  for (const [qid, a] of Object.entries(answers))
    statements.push({
      sql: `INSERT INTO answers (school_id,question_id,status,condition,priority,details,comment) VALUES (?,?,?,?,?,?,?)
            ON CONFLICT DO UPDATE SET status=excluded.status, condition=excluded.condition, priority=excluded.priority, details=excluded.details, comment=excluded.comment`,
      args: [id, qid, ...a],
    });
  for (const n of needs)
    statements.push({
      sql: `INSERT INTO needs (school_id,rank,need,reason,cost,body) VALUES (?,?,?,?,?,?)
            ON CONFLICT DO UPDATE SET need=excluded.need, reason=excluded.reason, cost=excluded.cost, body=excluded.body`,
      args: [id, ...n],
    });
  for (const n of notes)
    statements.push({
      sql: `INSERT INTO notes (school_id,section,title,problems,actions,budget,timeline,body) VALUES (?,?,?,?,?,?,?,?)
            ON CONFLICT DO UPDATE SET title=excluded.title, problems=excluded.problems, actions=excluded.actions, budget=excluded.budget, timeline=excluded.timeline, body=excluded.body`,
      args: [id, ...n],
    });
}
for (let i = 0; i < statements.length; i += 1000) {
  await db.batch(statements.slice(i, i + 1000), "write");
  process.stdout.write(`\r${Math.min(i + 1000, statements.length)} / ${statements.length}`);
}
await markLoaded();
const count = async (t) => (await db.execute(`SELECT count(*) AS n FROM ${t}`)).rows[0].n;
console.log(`\nDone: ${await count("schools")} schools, ${await count("answers")} answers, ${await count("needs")} needs, ${await count("notes")} notes`);
db.close();
