const metricsState = {
  ingestAccepted: 0,
  ingestRejected: 0,
  workerSuccess: 0,
  workerFailed: 0
};

export function incMetric(name: keyof typeof metricsState): void {
  metricsState[name] += 1;
}

export function getMetricsSnapshot(): Record<string, number> {
  return { ...metricsState };
}
