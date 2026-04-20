import { Injectable } from "@nestjs/common";

@Injectable()
export class MetricsService {
  private readonly values = {
    ingestAccepted: 0,
    ingestRejected: 0,
    workerSuccess: 0,
    workerFailed: 0
  };

  inc(name: keyof typeof this.values): void {
    this.values[name] += 1;
  }

  getSnapshot(): Record<string, number> {
    return { ...this.values };
  }
}
