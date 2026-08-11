import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { env } from "./env.js";

const isLocal =
  env.DATABASE_URL.includes("localhost") ||
  env.DATABASE_URL.includes("127.0.0.1");

// Singleton untuk Pool & Prisma Client agar tidak re-create pool di Serverless
const globalForPrisma = globalThis as unknown as {
  pool?: pg.Pool;
  prisma?: any;
};

const pool =
  globalForPrisma.pool ||
  new pg.Pool({
    connectionString: env.DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    // 💡 OPSI KRUSIAL UNTUK VERCEL SERVERLESS:
    connectionTimeoutMillis: 5000, // Maksimal 5 detik coba konek, kalau gagal langsung throw error (bukan timeout 504)
    idleTimeoutMillis: 30000,
    max: 10, // Batasi jumlah koneksi per instance
  });

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

if (process.env.NODE_ENV !== "production") globalForPrisma.pool = pool;

const adapter = new PrismaPg(pool);

const basePrisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

export const prisma =
  globalForPrisma.prisma ||
  basePrisma.$extends({
    query: {
      user: {
        async findMany({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
        async findFirst({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
      },
      project: {
        async findMany({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
        async findFirst({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
      },
      task: {
        async findMany({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
        async findFirst({ args, query }) {
          args.where = { deletedAt: null, ...(args.where || {}) };
          return query(args);
        },
      },
    },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export type ExtendedPrismaClient = typeof prisma;
