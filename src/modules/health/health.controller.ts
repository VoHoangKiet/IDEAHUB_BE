import { Controller, Get } from "@nestjs/common";
import { MetricsService } from "../core/metrics.service.js";

@Controller()
export class HealthController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get("health")
  health() {
    return { ok: true, service: "discord-admin-sync-server-nest" };
  }

  @Get("metrics")
  metrics() {
    return this.metricsService.getSnapshot();
  }
}
