import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { IngestModule } from "../ingest/ingest.module.js";
import { AdminModule } from "../admin/admin.module.js";
import { CoreModule } from "../core/core.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { HealthModule } from "../health/health.module.js";
import { BotModule } from "../bot/bot.module.js";
import { AuthModule } from "../auth/auth.module.js";

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 300 }]
    }),
    DatabaseModule,
    CoreModule,
    AuthModule,
    IngestModule, 
    AdminModule,
    HealthModule,
    BotModule
  ]
})
export class AppModule {}
