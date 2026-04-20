import bcrypt from "bcryptjs";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import jwt from "jsonwebtoken";
import { env } from "../../common/config/env.js";
import { DatabaseService } from "../database/database.service.js";
import { AuditService } from "../core/audit.service.js";
import type { RoleCode } from "../../types.js";

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService
  ) {}

  async seedOwner(email: string, password: string): Promise<{ userId: string }> {
    const existing = await this.db.query<{ id: string }>("SELECT id FROM admin_users WHERE email = $1", [email]);
    if (existing.length > 0) {
      throw new Error("User already exists");
    }
    const hash = await bcrypt.hash(password, 10);
    const users = await this.db.query<{ id: string }>(
      `INSERT INTO admin_users (email, password_hash) VALUES ($1, $2) RETURNING id`,
      [email, hash]
    );
    const userId = users[0].id;
    await this.db.query(
      `INSERT INTO user_roles (user_id, role_id)
       SELECT $1, id FROM roles WHERE code = 'owner'
       ON CONFLICT DO NOTHING`,
      [userId]
    );
    await this.audit.write({ actorUserId: userId, action: "owner_seeded", entityType: "admin_user", entityId: userId });
    return { userId };
  }

  async login(email: string, password: string): Promise<{ token: string; user: { id: string; email: string; roles: RoleCode[] } }> {
    const users = await this.db.query<{ id: string; email: string; password_hash: string; is_active: boolean }>(
      `SELECT id, email, password_hash, is_active FROM admin_users WHERE email = $1`,
      [email]
    );
    const user = users[0];
    if (!user || !user.is_active) throw new UnauthorizedException("Invalid credentials");
    const matched = await bcrypt.compare(password, user.password_hash);
    if (!matched) throw new UnauthorizedException("Invalid credentials");
    const roleRows = await this.db.query<{ code: RoleCode }>(
      `SELECT r.code
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1`,
      [user.id]
    );
    const roles = roleRows.map((item) => item.code);
    const token = jwt.sign({ userId: user.id, email: user.email, roles }, env.JWT_SECRET, { expiresIn: "12h" });
    await this.audit.write({ actorUserId: user.id, action: "admin_login", entityType: "admin_user", entityId: user.id });
    return { token, user: { id: user.id, email: user.email, roles } };
  }
}
