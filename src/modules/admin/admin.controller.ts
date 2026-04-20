import {
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards
} from "@nestjs/common";
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { DatabaseService } from "../database/database.service.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { AuditService } from "../core/audit.service.js";

class UpsertGuildDto {
  @IsString()
  discordGuildId!: string;
  @IsString()
  guildName!: string;
}

class UpsertChannelDto {
  @IsString()
  discordGuildId!: string;
  @IsString()
  discordChannelId!: string;
  @IsString()
  channelName!: string;
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;
}

class CreateAdminUserDto {
  @IsEmail()
  email!: string;
  @IsString()
  @MinLength(8)
  password!: string;
  @IsString()
  @IsIn(["owner", "admin", "viewer"])
  role!: "owner" | "admin" | "viewer";
}

@Controller("api/admin")
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService
  ) {}

  @Get("connections")
  async getConnections() {
    const rows = await this.db.query(
      `SELECT
         dg.id AS guild_id,
         dg.discord_guild_id,
         dg.guild_name,
         dg.bot_connected,
         COALESCE(SUM(CASE WHEN csc.is_enabled THEN 1 ELSE 0 END), 0)::int AS channels_enabled
       FROM discord_guilds dg
       LEFT JOIN channels_sync_config csc ON csc.guild_id = dg.id
       GROUP BY dg.id
       ORDER BY dg.created_at DESC`
    );
    return { data: rows };
  }

  @Post("connections/guild")
  @Roles("owner", "admin")
  async upsertGuild(@Body() body: UpsertGuildDto, @Req() req: { auth?: { userId: string } }) {
    const rows = await this.db.query<{ id: string }>(
      `INSERT INTO discord_guilds (discord_guild_id, guild_name)
       VALUES ($1, $2)
       ON CONFLICT (discord_guild_id)
       DO UPDATE SET guild_name = EXCLUDED.guild_name, updated_at = NOW()
       RETURNING id`,
      [body.discordGuildId, body.guildName]
    );
    await this.audit.write({
      actorUserId: req.auth?.userId,
      action: "guild_upserted",
      entityType: "guild",
      entityId: rows[0].id
    });
    return { guildId: rows[0].id };
  }

  @Post("connections/channel")
  @Roles("owner", "admin")
  async upsertChannel(@Body() body: UpsertChannelDto, @Req() req: { auth?: { userId: string } }) {
    const guilds = await this.db.query<{ id: string }>(
      "SELECT id FROM discord_guilds WHERE discord_guild_id = $1",
      [body.discordGuildId]
    );
    if (guilds.length === 0) throw new NotFoundException("Guild not found");
    const rows = await this.db.query<{ id: string }>(
      `INSERT INTO channels_sync_config (guild_id, discord_channel_id, channel_name, is_enabled)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (guild_id, discord_channel_id)
       DO UPDATE SET channel_name = EXCLUDED.channel_name, is_enabled = EXCLUDED.is_enabled, updated_at = NOW()
       RETURNING id`,
      [guilds[0].id, body.discordChannelId, body.channelName, body.isEnabled ?? true]
    );
    await this.audit.write({
      actorUserId: req.auth?.userId,
      action: "channel_sync_upserted",
      entityType: "channel",
      entityId: rows[0].id
    });
    return { channelConfigId: rows[0].id };
  }

  @Get("dashboard")
  async getDashboard() {
    const [ingest24h] = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM messages_raw WHERE ingested_at >= NOW() - INTERVAL '24 hours'`
    );
    const [jobs] = await this.db.query<{ total: string; failed: string }>(
      `SELECT COUNT(*)::text AS total,
              SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)::text AS failed
       FROM sync_jobs`
    );
    const channels = await this.db.query<{ discord_channel_id: string; count: string }>(
      `SELECT discord_channel_id, COUNT(*)::text AS count
       FROM messages_raw
       WHERE ingested_at >= NOW() - INTERVAL '7 days'
       GROUP BY discord_channel_id
       ORDER BY COUNT(*) DESC
       LIMIT 5`
    );
    return {
      ingest24h: Number(ingest24h?.count ?? 0),
      syncJobsTotal: Number(jobs?.total ?? 0),
      syncJobsFailed: Number(jobs?.failed ?? 0),
      topChannels7d: channels.map((item) => ({
        channelId: item.discord_channel_id,
        messageCount: Number(item.count)
      }))
    };
  }

  @Get("logs")
  async getLogs(@Query("limit", new ParseIntPipe({ optional: true })) limit = 50) {
    const rows = await this.db.query(
      `SELECT id, action, entity_type, entity_id, metadata_json, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT $1`,
      [Math.min(limit, 200)]
    );
    return { data: rows };
  }

  @Post("logs/retry/:jobId")
  @Roles("owner", "admin")
  async retryJob(@Param("jobId") jobId: string, @Req() req: { auth?: { userId: string } }) {
    const updated = await this.db.query<{ id: string }>(
      `UPDATE sync_jobs
       SET status = 'pending', next_retry_at = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [jobId]
    );
    if (updated.length === 0) throw new NotFoundException("Job not found");
    await this.audit.write({
      actorUserId: req.auth?.userId,
      action: "sync_job_retry_requested",
      entityType: "sync_job",
      entityId: jobId
    });
    return { ok: true };
  }

  @Post("users")
  @Roles("owner")
  async createUser(@Body() body: CreateAdminUserDto, @Req() req: { auth?: { userId: string } }) {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash(body.password, 10);
    const created = await this.db.query<{ id: string }>(
      `INSERT INTO admin_users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [body.email, hash]
    );
    if (created.length === 0) {
      throw new ConflictException("Email already exists");
    }
    await this.db.query(
      `INSERT INTO user_roles (user_id, role_id)
       SELECT $1, id FROM roles WHERE code = $2`,
      [created[0].id, body.role]
    );
    await this.audit.write({
      actorUserId: req.auth?.userId,
      action: "admin_user_created",
      entityType: "admin_user",
      entityId: created[0].id,
      metadata: { role: body.role }
    });
    return { userId: created[0].id };
  }
}
