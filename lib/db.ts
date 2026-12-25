import "server-only";
import { createClient, type Client } from "@libsql/client";

const g = globalThis as unknown as { __db?: Client };
export const db = (): Client =>
  (g.__db ??= createClient({
    url: (process.env.TURSO_DATABASE_URL || "file:local.db").trim().replace(/^turso:/, "libsql:"),
    authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
  }));
