import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";

@Injectable()
export class AuditService {
  constructor(private readonly db: DatabaseService) {}

  async write(params: {
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.db.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata_json)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        params.actorUserId ?? null,
        params.action,
        params.entityType,
        params.entityId ?? null,
        JSON.stringify(params.metadata ?? {})
      ]
    );
  }
}
