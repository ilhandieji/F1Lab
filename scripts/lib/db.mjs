import pg from "pg";
import { requireEnv } from "./args.mjs";

/** Postgres pool for scripts. Uses DATABASE_URL unless a URL is passed. */
export function createPool(connectionString = requireEnv("DATABASE_URL")) {
  return new pg.Pool({ connectionString, max: 4 });
}

export async function withTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Resume bookkeeping in f1lab.sync_state (prisma/manual/f1lab_schema.sql).
 * A scope marked "done" is skipped next run unless `force` is set.
 */
export function createSyncState(pool, source) {
  async function set(scope, status, { rows = 0, message = null } = {}) {
    await pool.query(
      `INSERT INTO f1lab.sync_state (source, scope, status, rows_written, message, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (source, scope) DO UPDATE
       SET status = EXCLUDED.status, rows_written = EXCLUDED.rows_written,
           message = EXCLUDED.message, updated_at = now()`,
      [source, scope, status, rows, message],
    );
  }

  return {
    async isDone(scope) {
      const { rows } = await pool.query(
        "SELECT status FROM f1lab.sync_state WHERE source = $1 AND scope = $2",
        [source, scope],
      );
      return rows[0]?.status === "done";
    },
    running: (scope) => set(scope, "running"),
    done: (scope, rows, message) => set(scope, "done", { rows, message }),
    skipped: (scope, message) => set(scope, "skipped", { message }),
    failed: (scope, error) =>
      set(scope, "failed", { message: String(error instanceof Error ? error.message : error).slice(0, 2000) }),
  };
}
