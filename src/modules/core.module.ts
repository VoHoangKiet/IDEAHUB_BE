import { Global, Module } from "@nestjs/common";
import { AuditService } from "../nest/audit.service.js";
import { MetricsService } from "../nest/metrics.service.js";
import { MessageService } from "../nest/message.service.js";
import { SheetsService } from "../nest/sheets.service.js";

@Global()
@Module({
  providers: [AuditService, MetricsService, MessageService, SheetsService],
  exports: [AuditService, MetricsService, MessageService, SheetsService]
})
export class CoreModule {}
