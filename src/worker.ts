import { query } from "./db.js";
import { appendMessageRow } from "./services/sheets.js";
import { writeAuditLog } from "./services/audit.js";
import { incMetric } from "./services/metrics.js";
import { env } from "./common/config/env.js";

const MAX_RETRIES = env.WORKER_MAX_RETRIES;

function retryDelaySeconds(retryCount: number): number {
  return Math.min(300, 2 ** retryCount);
}

async function processPendingJobs(): Promise<void> {
  const jobs = await query<{
    id: string;
    retry_count: number;
    discord_message_id: string;
    discord_channel_id: string;
    discord_guild_id: string;
    author_name: string;
    content: string;
    message_created_at: string;
    attachments_json: Array<{ url: string; name: string }>;
    channel_name: string;
  }>(
    `
    SELECT
      sj.id,
      sj.retry_count,
      mr.discord_message_id,
      mr.discord_channel_id,
      mr.discord_guild_id,
      mr.author_name,
      mr.content,
      mr.message_created_at,
      mr.attachments_json,
      csc.channel_name
    FROM sync_jobs sj
    JOIN messages_raw mr ON mr.id = sj.message_id
    JOIN discord_guilds dg ON dg.discord_guild_id = mr.discord_guild_id
    JOIN channels_sync_config csc ON csc.guild_id = dg.id
      AND csc.discord_channel_id = mr.discord_channel_id
      AND csc.is_enabled = TRUE
    WHERE sj.status IN ('pending', 'failed')
      AND (sj.next_retry_at IS NULL OR sj.next_retry_at <= NOW())
    ORDER BY sj.created_at ASC
    LIMIT ${env.WORKER_BATCH_SIZE}
    `
  );

  for (const job of jobs) {
    try {
      await query(`UPDATE sync_jobs SET status = 'processing', updated_at = NOW() WHERE id = $1`, [job.id]);

      const attachments = (job.attachments_json ?? []).map((item) => item.url).join(", ");
      await appendMessageRow({
        sheetName: "Messages",
        row: [
          job.discord_guild_id,
          job.discord_channel_id,
          job.channel_name,
          job.discord_message_id,
          job.author_name,
          job.content,
          attachments,
          job.message_created_at
        ]
      });

      await query(
        `UPDATE sync_jobs
         SET status = 'success', error_message = NULL, updated_at = NOW()
         WHERE id = $1`,
        [job.id]
      );
      incMetric("workerSuccess");
    } catch (error) {
      const nextRetryCount = job.retry_count + 1;
      const shouldFail = nextRetryCount >= MAX_RETRIES;
      const nextRetryAt = shouldFail ? null : new Date(Date.now() + retryDelaySeconds(nextRetryCount) * 1000);
      const errorMessage = error instanceof Error ? error.message : "Unknown worker error";

      await query(
        `UPDATE sync_jobs
         SET status = 'failed',
             retry_count = $2,
             error_message = $3,
             next_retry_at = $4,
             updated_at = NOW()
         WHERE id = $1`,
        [job.id, nextRetryCount, errorMessage, nextRetryAt]
      );

      await writeAuditLog({
        action: "sync_job_failed",
        entityType: "sync_job",
        entityId: job.id,
        metadata: {
          retryCount: nextRetryCount,
          errorMessage
        }
      });
      incMetric("workerFailed");
    }
  }
}

async function runWorker(): Promise<void> {
  // Lightweight polling loop for MVP. Replace with dedicated queue infra in scale phase.
  setInterval(() => {
    processPendingJobs().catch((error) => {
      console.error("worker loop failed", error);
    });
  }, env.WORKER_POLL_INTERVAL_MS);

  console.log("Sync worker is running...");
}

runWorker().catch((error) => {
  console.error("worker crashed", error);
  process.exit(1);
});
