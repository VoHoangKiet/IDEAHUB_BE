import { Injectable } from "@nestjs/common";
import { Pool, type QueryResultRow } from "pg";
import { env } from "../../common/config/env.js";

@Injectable()
export class DatabaseService {
  private readonly pool = new Pool({ connectionString: env.DATABASE_URL });

  async query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query<T>(text, values);
    return result.rows;
  }

  getPool(): Pool {
    return this.pool;
  }
}
