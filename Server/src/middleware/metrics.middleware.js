const SLOW_REQUEST_THRESHOLD_MS =
  Number(process.env.SLOW_REQUEST_THRESHOLD_MS) || 1000;
const MAX_ENDPOINT_ENTRIES = 200;
const MAX_RECENT_ERRORS = 100;

const metricsStore = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  totalDurationMs: 0,
  minDurationMs: null,
  maxDurationMs: 0,
  slowRequestCount: 0,
  statusCodes: {
    "2xx": 0,
    "3xx": 0,
    "4xx": 0,
    "5xx": 0,
  },
  endpoints: new Map(),
  recentErrors: [],
};

function shouldSkipPath(path) {
  return (
    path.startsWith("/api/v1/health") ||
    path.startsWith("/api/super-admin/system") ||
    path.startsWith("/api/v1/super-admin/system")
  );
}

function getRoutePattern(req) {
  if (req.route?.path) {
    return `${req.baseUrl || ""}${req.route.path}`;
  }
  return req.baseUrl || req.path || "unknown";
}

function metricsMiddleware(req, res, next) {
  if (shouldSkipPath(req.originalUrl || req.url || "")) {
    return next();
  }

  const startNs = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs =
      Number(process.hrtime.bigint() - startNs) / 1_000_000;
    const status = res.statusCode || 200;

    metricsStore.totalRequests += 1;
    metricsStore.totalDurationMs += durationMs;
    if (
      metricsStore.minDurationMs === null ||
      durationMs < metricsStore.minDurationMs
    ) {
      metricsStore.minDurationMs = durationMs;
    }
    if (durationMs > metricsStore.maxDurationMs) {
      metricsStore.maxDurationMs = durationMs;
    }
    if (durationMs >= SLOW_REQUEST_THRESHOLD_MS) {
      metricsStore.slowRequestCount += 1;
    }

    if (status >= 200 && status < 300) metricsStore.statusCodes["2xx"] += 1;
    else if (status >= 300 && status < 400) metricsStore.statusCodes["3xx"] += 1;
    else if (status >= 400 && status < 500) metricsStore.statusCodes["4xx"] += 1;
    else if (status >= 500) metricsStore.statusCodes["5xx"] += 1;

    const pattern = `${req.method} ${getRoutePattern(req)}`;
    if (
      metricsStore.endpoints.has(pattern) ||
      metricsStore.endpoints.size < MAX_ENDPOINT_ENTRIES
    ) {
      const existing = metricsStore.endpoints.get(pattern) || {
        count: 0,
        totalDurationMs: 0,
        errorCount: 0,
      };
      existing.count += 1;
      existing.totalDurationMs += durationMs;
      if (status >= 400) existing.errorCount += 1;
      metricsStore.endpoints.set(pattern, existing);
    }

    if (status >= 400) {
      if (metricsStore.recentErrors.length >= MAX_RECENT_ERRORS) {
        metricsStore.recentErrors.shift();
      }
      metricsStore.recentErrors.push({
        timestamp: new Date().toISOString(),
        statusCode: status,
        category: status >= 500 ? "SERVER_ERROR" : "CLIENT_ERROR",
        endpoint: pattern,
      });
    }
  });

  return next();
}

function getApiPerformanceSnapshot() {
  const avg =
    metricsStore.totalRequests > 0
      ? Math.round(
          (metricsStore.totalDurationMs / metricsStore.totalRequests) * 100
        ) / 100
      : 0;

  const endpoints = [];
  for (const [endpoint, data] of metricsStore.endpoints.entries()) {
    endpoints.push({
      endpoint,
      count: data.count,
      avgResponseTimeMs:
        data.count > 0
          ? Math.round((data.totalDurationMs / data.count) * 100) / 100
          : 0,
      errorCount: data.errorCount,
    });
  }
  endpoints.sort((a, b) => b.count - a.count);

  return {
    inMemoryNotice: "In-memory metrics reset when the server restarts.",
    startedAt: metricsStore.startedAt,
    slowRequestThresholdMs: SLOW_REQUEST_THRESHOLD_MS,
    totalRequests: metricsStore.totalRequests,
    statusDistribution: { ...metricsStore.statusCodes },
    responseTimeMs: {
      avg: avg,
      min:
        metricsStore.minDurationMs !== null
          ? Math.round(metricsStore.minDurationMs * 100) / 100
          : 0,
      max: Math.round(metricsStore.maxDurationMs * 100) / 100,
    },
    slowRequestCount: metricsStore.slowRequestCount,
    endpoints: endpoints.slice(0, 50),
  };
}

function getErrorSnapshot() {
  const total4xx = metricsStore.statusCodes["4xx"];
  const total5xx = metricsStore.statusCodes["5xx"];
  return {
    inMemoryNotice:
      "Persistent error log collection is not configured; returning bounded in-memory error metadata.",
    totalErrors: total4xx + total5xx,
    distribution: {
      "4xx": total4xx,
      "5xx": total5xx,
    },
    recentErrors: [...metricsStore.recentErrors].reverse(),
  };
}

module.exports = {
  metricsMiddleware,
  getApiPerformanceSnapshot,
  getErrorSnapshot,
};
