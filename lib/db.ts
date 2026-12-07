import { Pool } from "pg";
import { createHash, randomBytes } from "node:crypto";

const globalForPg = globalThis as unknown as { plannerPool?: Pool };
export const pool = globalForPg.plannerPool ?? new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 10000,
});
if (process.env.NODE_ENV !== "production") globalForPg.plannerPool = pool;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function createSubmission() {
  const token = randomBytes(32).toString("hex");
  const result = await pool.query(
    "insert into planner_submissions (access_token_hash, answers, current_section, status) values ($1, '{}'::jsonb, 0, 'draft') returning id, answers, current_section, status, created_at, updated_at",
    [hashToken(token)]
  );
  return { token, submission: result.rows[0] };
}
export async function getSubmission(token: string) {
  const result = await pool.query(
    "select id, answers, current_section, status, created_at, updated_at from planner_submissions where access_token_hash = $1 limit 1",
    [hashToken(token)]
  );
  return result.rows[0] || null;
}
export async function saveSubmission(token: string, answers: Record<string,string>, section: number, submit = false) {
  const result = await pool.query(
    `update planner_submissions
       set answers = $2::jsonb, current_section = $3,
           status = case when $4 then 'submitted' else status end,
           updated_at = now()
     where access_token_hash = $1
     returning id`,
    [hashToken(token), JSON.stringify(answers), Math.max(0, Math.min(4, Number(section) || 0)), submit]
  );
  return result.rowCount === 1;
}
