import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../../generated/prisma/client";
import { env } from "@/server/config/env";

export type Database = PrismaClient;

const globalForPrisma = globalThis as typeof globalThis & { f1labPrisma?: PrismaClient };

function createClient(): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
}

/** One client per process; dev hot reload reuses it instead of opening a new pool each time. */
export const prisma: Database = globalForPrisma.f1labPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.f1labPrisma = prisma;
