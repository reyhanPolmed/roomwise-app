import pg from "pg";
import { attachDatabasePool } from "@vercel/functions";
const globalDB = globalThis as unknown as { roomwisePool?: pg.Pool };
export const pool =
  globalDB.roomwisePool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 5000,
  });
if (process.env.NODE_ENV !== "production") globalDB.roomwisePool = pool;
if (process.env.VERCEL === "1") attachDatabasePool(pool);
export type DB = Pick<pg.PoolClient, "query">;
