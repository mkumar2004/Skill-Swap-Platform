const os = require("os");
const mongoose = require("mongoose");
const {
  ServiceHealthLog,
  PlatformIncident,
} = require("../model/Platform_Management");
const { getEmailConfig } = require("../Config/email.config");

const PERIOD_DAYS = { "7d": 7, "30d": 30, "90d": 90 };

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parsePositiveInt(raw, fallback, { min = 1, max = 100 } = {}) {
  if (raw === undefined || raw === "") return fallback;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw createHttpError(
      `Invalid pagination parameter. Must be an integer between ${min} and ${max}.`,
      400
    );
  }
  return num;
}

function getPeriodRange(period = "30d") {
  const key = PERIOD_DAYS[period] ? period : "30d";
  const end = new Date();
  const start = new Date(end.getTime() - PERIOD_DAYS[key] * 24 * 60 * 60 * 1000);
  return { period: key, start, end };
}

/**
 * Real MongoDB connection health check (no credentials exposed).
 */
async function getDatabaseHealth() {
  const readyState = mongoose.connection.readyState;
  const stateMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  let status = readyState === 1 ? "HEALTHY" : "DOWN";
  let pingMs = null;
  let errorMessage = "";

  if (readyState === 1 && mongoose.connection.db) {
    const start = Date.now();
    try {
      await mongoose.connection.db.admin().ping();
      pingMs = Date.now() - start;
    } catch (err) {
      status = "DEGRADED";
      errorMessage = err.message;
    }
  }

  return {
    status,
    readyState: stateMap[readyState] || "unknown",
    databaseName: mongoose.connection.name || null,
    pingMs,
    ...(errorMessage ? { errorMessage } : {}),
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Real Node.js & OS runtime metrics.
 */
function getServerMetrics() {
  const mem = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  return {
    status: "HEALTHY",
    nodeVersion: process.version,
    platform: os.platform(),
    arch: os.arch(),
    uptimeSeconds: Math.floor(process.uptime()),
    cpu: {
      cores: os.cpus().length,
      loadAvg: os.loadavg(),
      usage: process.cpuUsage(),
    },
    memory: {
      processRssBytes: mem.rss,
      heapTotalBytes: mem.heapTotal,
      heapUsedBytes: mem.heapUsed,
      externalBytes: mem.external,
      systemTotalBytes: totalMem,
      systemFreeBytes: freeMem,
      systemUsedPercent: totalMem
        ? Number((((totalMem - freeMem) / totalMem) * 100).toFixed(2))
        : 0,
    },
    checkedAt: new Date().toISOString(),
  };
}

/**
 * External service configuration & latest recorded health status.
 */
async function getExternalServicesHealth() {
  const [dbHealth, latestLogs] = await Promise.all([
    getDatabaseHealth(),
    ServiceHealthLog.aggregate([
      { $sort: { checkedAt: -1 } },
      {
        $group: {
          _id: "$serviceType",
          status: { $first: "$status" },
          responseTime: { $first: "$responseTime" },
          checkedAt: { $first: "$checkedAt" },
        },
      },
    ]),
  ]);

  const logMap = {};
  latestLogs.forEach((l) => {
    logMap[l._id] = l;
  });

  const emailConfig = getEmailConfig();
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_URL ||
      (process.env.CLOUDINARY_NAME &&
        process.env.CLOUDINARY_API &&
        process.env.CLOUDINARY_SCREAT_KEY)
  );

  return {
    database: {
      status: dbHealth.status,
      pingMs: dbHealth.pingMs,
      checkedAt: dbHealth.checkedAt,
    },
    email: {
      configured: emailConfig.isConfigured,
      status:
        logMap.EMAIL?.status ||
        (emailConfig.isConfigured ? "CONFIGURED" : "UNAVAILABLE"),
      lastCheckedAt: logMap.EMAIL?.checkedAt || null,
    },
    storage: {
      configured: cloudinaryConfigured,
      status:
        logMap.STORAGE?.status ||
        (cloudinaryConfigured ? "CONFIGURED" : "UNAVAILABLE"),
      lastCheckedAt: logMap.STORAGE?.checkedAt || null,
    },
    payment: {
      status: logMap.PAYMENT?.status || "UNAVAILABLE",
      lastCheckedAt: logMap.PAYMENT?.checkedAt || null,
    },
  };
}

/**
 * Overall system health summary.
 */
async function getSystemHealth() {
  const [database, services] = await Promise.all([
    getDatabaseHealth(),
    getExternalServicesHealth(),
  ]);

  const overallStatus =
    database.status === "DOWN"
      ? "DOWN"
      : database.status === "DEGRADED"
        ? "DEGRADED"
        : "HEALTHY";

  return {
    status: overallStatus,
    api: { status: "HEALTHY", uptimeSeconds: Math.floor(process.uptime()) },
    database,
    services,
    checkedAt: new Date().toISOString(),
  };
}

/**
 * API performance metrics from recorded ServiceHealthLog entries.
 */
async function getApiPerformance() {
  const [stats] = await ServiceHealthLog.aggregate([
    { $match: { serviceType: "API" } },
    {
      $group: {
        _id: null,
        totalChecks: { $sum: 1 },
        avgResponseTimeMs: { $avg: "$responseTime" },
        maxResponseTimeMs: { $max: "$responseTime" },
        minResponseTimeMs: { $min: "$responseTime" },
        degradedCount: {
          $sum: { $cond: [{ $eq: ["$status", "DEGRADED"] }, 1, 0] },
        },
        downCount: {
          $sum: { $cond: [{ $eq: ["$status", "DOWN"] }, 1, 0] },
        },
      },
    },
  ]);

  if (!stats || stats.totalChecks === 0) {
    return {
      available: false,
      message: "No API performance telemetry records available yet.",
    };
  }

  return {
    available: true,
    totalChecks: stats.totalChecks,
    avgResponseTimeMs: Number((stats.avgResponseTimeMs || 0).toFixed(2)),
    maxResponseTimeMs: stats.maxResponseTimeMs || 0,
    minResponseTimeMs: stats.minResponseTimeMs || 0,
    degradedCount: stats.degradedCount,
    downCount: stats.downCount,
  };
}

/**
 * Paginated system errors & incidents.
 */
async function getSystemErrors(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const [incidents, degradedLogs] = await Promise.all([
    PlatformIncident.find({})
      .sort({ startedAt: -1 })
      .select("incidentId title service severity status startedAt resolvedAt")
      .lean(),
    ServiceHealthLog.find({ status: { $in: ["DEGRADED", "DOWN"] } })
      .sort({ checkedAt: -1 })
      .select("serviceName serviceType status responseTime errorMessage checkedAt")
      .lean(),
  ]);

  const combined = [
    ...incidents.map((i) => ({
      id: String(i._id),
      source: "INCIDENT",
      title: i.title,
      service: i.service,
      severity: i.severity,
      status: i.status,
      timestamp: i.startedAt,
    })),
    ...degradedLogs.map((l) => ({
      id: String(l._id),
      source: "HEALTH_LOG",
      title: l.errorMessage || `${l.serviceName} ${l.status}`,
      service: l.serviceType,
      severity: l.status === "DOWN" ? "HIGH" : "MEDIUM",
      status: l.status,
      timestamp: l.checkedAt,
    })),
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const total = combined.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const startIdx = (page - 1) * limit;

  return {
    errors: combined.slice(startIdx, startIdx + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Historical system health trends from ServiceHealthLog.
 */
async function getSystemTrends(period = "30d") {
  const { period: validPeriod, start, end } = getPeriodRange(period);

  const trends = await ServiceHealthLog.aggregate([
    { $match: { checkedAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: "%Y-%m-%d", date: "$checkedAt" } },
          serviceType: "$serviceType",
        },
        avgResponseTimeMs: { $avg: "$responseTime" },
        checks: { $sum: 1 },
        healthyCount: {
          $sum: { $cond: [{ $eq: ["$status", "HEALTHY"] }, 1, 0] },
        },
        degradedCount: {
          $sum: { $cond: [{ $eq: ["$status", "DEGRADED"] }, 1, 0] },
        },
        downCount: {
          $sum: { $cond: [{ $eq: ["$status", "DOWN"] }, 1, 0] },
        },
      },
    },
    { $sort: { "_id.date": 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id.date",
        serviceType: "$_id.serviceType",
        avgResponseTimeMs: { $round: ["$avgResponseTimeMs", 2] },
        checks: 1,
        healthyCount: 1,
        degradedCount: 1,
        downCount: 1,
      },
    },
  ]);

  return {
    period: validPeriod,
    trends,
  };
}

module.exports = {
  getSystemHealth,
  getDatabaseHealth,
  getServerMetrics,
  getApiPerformance,
  getSystemErrors,
  getExternalServicesHealth,
  getSystemTrends,
  PERIOD_DAYS,
};

