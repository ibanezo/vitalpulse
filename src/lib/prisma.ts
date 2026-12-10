import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

// Prisma 7 requires a driver adapter. The SQLite path in DATABASE_URL is
// resolved relative to the process cwd (the project root), which matches
// where the Prisma CLI created dev.db.
const connectionString = process.env.DATABASE_URL ?? "file:./dev.db";

// Reuse a single PrismaClient across hot-reloads in development to avoid
// exhausting connections / re-opening the SQLite file on every request.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaBetterSqlite3({ url: connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
