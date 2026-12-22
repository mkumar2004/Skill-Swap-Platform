const mongoose = require("mongoose");
const { ServiceHealthLog } = require("../model/Platform_Management");
const {
  getApiPerformanceSnapshot,
  getErrorSnapshot,
} = require("../middleware/metrics.middleware");

const READY_STATE_MAP = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

async function pingDatabase() {
  const readyState = mongoose.connection.readyState;
  const stateLabel = READY_STATE_MAP[readyState] || "unknown";
  if (readyState !== 1 || !mongoose.connection.db) {
    return {
      status: "DOWN",
      connectionState: stateLabel,
      responseTimeMs: null,
      error: "MongoDB connection is not established.",
    };
  }

  const startNs = process.hrtime.bigint();
  try {
    await mongoose.connection.db.admin().ping();
    const responseTimeMs =
      Math.round((Number(process.hrtime.bigint() - startNs) / 1_000_000) * 100) /
      100;
    return {
      status: "HEALTHY",
      connectionState: stateLabel,
      responseTimeMs,
      error: null,
    };
  } catch (err) {
    return {
      status: "DOWN",
      connectionState: stateLabel,
      responseTimeMs: null,
      error: err.message || "Database ping failed.",
    };
  }
}

/**
 * A. Overall System Health
 */
async function getSystemHealth() {
  const db = await pingDatabase();
  const checkedAt = new Date().toISOString();
  const overallStatus = db.status === "HEALTHY" ? "HEALTHY" : "DEGRADED";

  return {
    status: overallStatus,
    serverStatus: "UP",
    apiServiceAvailable: true,
    database: db,
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || "development",
    lastCheckedAt: checkedAt,
  };
}

/**
 * B. Database Monitoring
 */
async function getDatabaseHealth() {
  const dbCheck = await pingDatabase();
  const checkedAt = new Date().toISOString();

  if (dbCheck.status !== "HEALTHY") {
    return {
      ...dbCheck,
      databaseName: null,
      collectionCount: null,
      lastCheckedAt: checkedAt,
    };
  }

  let databaseName = mongoose.connection.name || null;
  let collectionCount = null;
  try {
    const collections = await mongoose.connection.db.listCollections().toArray();
    collectionCount = collections.length;
  } catch {
    collectionCount = null;
  }

  return {
    ...dbCheck,
    databaseName,
    collectionCount,
    lastCheckedAt: checkedAt,
  };
}

/**
 * C. Server Monitoring
 */
function getServerMetrics() {
  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();
  const uptimeSeconds = Math.floor(process.uptime());
  const startTime = new Date(Date.now() - uptimeSeconds * 1000).toISOString();

  return {
    uptimeSeconds,
    processStartTime: startTime,
    currentServerTimestamp: new Date().toISOString(),
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || "development",
    processMemory: {
      rssBytes: mem.rss,
      heapTotalBytes: mem.heapTotal,
      heapUsedBytes: mem.heapUsed,
      externalBytes: mem.external,
      note: "Process memory usage only (not total machine memory).",
    },
    cpuUsageMicroseconds: {
      user: cpu.user,
      system: cpu.system,
    },
  };
}

/**
 * D. API Performance Monitoring
 */
function getApiPerformance() {
  return {
    ...getApiPerformanceSnapshot(),
    lastCheckedAt: new Date().toISOString(),
  };
}

/**
 * E. Error Monitoring
 */
function getErrorMonitoring() {
  return {
    ...getErrorSnapshot(),
    lastCheckedAt: new Date().toISOString(),
  };
}

/**
 * F. Service Monitoring
 */
async function getServicesStatus() {
  const checkedAt = new Date().toISOString();
  const dbCheck = await pingDatabase();

  const services = [
    {
      serviceName: "MongoDB",
      serviceType: "DATABASE",
      status: dbCheck.status,
      responseTimeMs: dbCheck.responseTimeMs,
      lastCheckedAt: checkedAt,
      error: dbCheck.error,
    },
    {
      serviceName: "Email (SMTP)",
      serviceType: "EMAIL",
      status: process.env.SMTP_HOST ? "CONFIGURED_UNVERIFIED" : "NOT_CONFIGURED",
      responseTimeMs: null,
      lastCheckedAt: checkedAt,
      error: process.env.SMTP_HOST
        ? "Live SMTP probe skipped to avoid external call overhead."
        : "SMTP_HOST is not configured.",
    },
    {
      serviceName: "Storage (Cloudinary)",
      serviceType: "STORAGE",
      status: process.env.CLOUDINARY_NAME
        ? "CONFIGURED_UNVERIFIED"
        : "NOT_CONFIGURED",
      responseTimeMs: null,
      lastCheckedAt: checkedAt,
      error: process.env.CLOUDINARY_NAME
        ? "Live Cloudinary probe skipped to avoid external call overhead."
        : "CLOUDINARY_NAME is not configured.",
    },
  ];

  return {
    services,
    lastCheckedAt: checkedAt,
  };
}

/**
 * G. System Monitoring Trends (from ServiceHealthLog if available)
 */
async function getSystemTrends() {
  const logs = await ServiceHealthLog.find({})
    .select("serviceName serviceType status responseTime checkedAt")
    .sort({ checkedAt: -1 })
    .limit(100)
    .lean();

  return {
    hasHistoricalServiceLogs: logs.length > 0,
    limitation:
      logs.length === 0
        ? "No persisted ServiceHealthLog records found; API request/error metrics are in-memory only."
        : null,
    serviceHealthHistory: logs,
    lastCheckedAt: new Date().toISOString(),
  };
}

module.exports = {
  getSystemHealth,
  getDatabaseHealth,
  getServerMetrics,
  getApiPerformance,
  getErrorMonitoring,
  getServicesStatus,
  getSystemTrends,
};
