import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

function getSqlitePath() {
  const databaseUrl = process.env.DATABASE_URL ?? "file:./dev.db";
  return databaseUrl.startsWith("file:") ? databaseUrl.replace("file:", "") : databaseUrl;
}

export function createSqliteAdapter() {
  return new PrismaBetterSqlite3({ url: getSqlitePath() });
}
