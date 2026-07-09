import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

loadEnvConfig(process.cwd());

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postpilot:postpilot@localhost:5432/postpilot_x?schema=public";

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
