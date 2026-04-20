import { Global, Module } from "@nestjs/common";
import { AuditService } from "./audit.service.js";
import { MetricsService } from "./metrics.service.js";
import { MessageService } from "./message.service.js";
import { SheetsService } from "./sheets.service.js";

@Global()
@Module({
  providers: [AuditService, MetricsService, MessageService, SheetsService],
  exports: [AuditService, MetricsService, MessageService, SheetsService]
})
export class CoreModule {}
