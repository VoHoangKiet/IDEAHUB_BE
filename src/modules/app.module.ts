import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth.module.js";
import { IngestModule } from "./ingest.module.js";
import { AdminModule } from "./admin.module.js";
import { HealthController } from "./health.controller.js";
import { CoreModule } from "./core.module.js";
import { DatabaseModule } from "./database.module.js";

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 300 }]
    }),
    DatabaseModule,
    CoreModule,
    AuthModule,
    IngestModule,
    AdminModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
