import { createClient } from "@libsql/client";

export function openDb() {
  const url = (process.env.TURSO_DATABASE_URL || "file:local.db").trim().replace(/^turso:/, "libsql:");
  if (!url.startsWith("file:") && !process.env.TURSO_AUTH_TOKEN?.trim()) {
    console.error("TURSO_AUTH_TOKEN is empty. In Turso, open this database, create a token (read and write), paste it in .env.local and save.");
    process.exit(1);
  }
  process.on("uncaughtException", (e) => {
    console.error(/400|401|403/.test(e.message) ? "\nTurso did not accept the token. Create a new one for this database (read and write) and paste all of it in .env.local." : `\nStopped: ${e.message}`);
    process.exit(1);
  });
  console.log(url.startsWith("file:") ? `Database: ${url} (this computer)` : "Database: Turso (online)");
  return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined });
}
