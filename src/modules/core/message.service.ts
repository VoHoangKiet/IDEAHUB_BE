import crypto from "node:crypto";
import { Injectable } from "@nestjs/common";
import { env } from "../../common/config/env.js";
import { DatabaseService } from "../database/database.service.js";
import type { NormalizedMessageEvent } from "../../types.js";

@Injectable()
export class MessageService {
  constructor(private readonly db: DatabaseService) {}

  buildSignature(payload: string): string {
    return crypto.createHmac("sha256", env.BOT_INGEST_SHARED_SECRET).update(payload).digest("hex");
  }

  async ingest(event: NormalizedMessageEvent): Promise<{ messageId: string; inserted: boolean }> {
    const client = await this.db.getPool().connect();
    try {
      await client.query("BEGIN");
      const result = await client.query<{ id: string; inserted: boolean }>(
        `WITH upserted AS (
           INSERT INTO messages_raw (
             discord_message_id, discord_channel_id, discord_guild_id,
             author_id, author_name, content, attachments_json, message_created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
           ON CONFLICT (discord_message_id)
           DO UPDATE SET
             content = EXCLUDED.content,
             attachments_json = EXCLUDED.attachments_json
           RETURNING id, (xmax = 0) AS inserted
         )
         SELECT id, inserted FROM upserted`,
        [
          event.discordMessageId,
          event.discordChannelId,
          event.discordGuildId,
          event.authorId,
          event.authorName,
          event.content,
          JSON.stringify(event.attachments),
          event.messageCreatedAt
        ]
      );

      const row = result.rows[0];
      await client.query(
        `INSERT INTO sync_jobs (message_id, status)
         VALUES ($1, 'pending')
         ON CONFLICT (message_id) DO NOTHING`,
        [row.id]
      );
      await client.query("COMMIT");
      return { messageId: row.id, inserted: row.inserted };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
