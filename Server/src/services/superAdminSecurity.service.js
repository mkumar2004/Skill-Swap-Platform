const mongoose = require("mongoose");
const { User } = require("../model/auth");
const {
  SecurityEvent,
  PlatformAuditLog,
} = require("../model/Platform_Management");

const PERIOD_DAYS = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };
const ALLOWED_EVENT_TYPES = [
  "LOGIN",
  "LOGOUT",
  "FAILED_LOGIN",
  "PASSWORD_RESET",
  "ACCOUNT_LOCKED",
];
const ALLOWED_STATUSES = ["SUCCESS", "FAILED"];

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

function parseDateParam(raw, label) {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(`Invalid ${label} date.`, 400);
  }
  return date;
}

function assertValidObjectId(id, label = "id") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function getPeriodRange(period = "30d") {
  const key = PERIOD_DAYS[period] ? period : "30d";
  const end = new Date();
  const start = new Date(end.getTime() - PERIOD_DAYS[key] * 24 * 60 * 60 * 1000);
  return { period: key, start, end };
}

async function getSecurityOverview(period = "30d") {
  const { period: validPeriod, start, end } = getPeriodRange(period);

  const [
    totalEvents,
    failedLogins,
    successfulLogins,
    accountLockouts,
    passwordResets,
    suspendedUsers,
    recentEvents,
    trendRows,
  ] = await Promise.all([
    SecurityEvent.countDocuments({ createdAt: { $gte: start, $lte: end } }),
    SecurityEvent.countDocuments({
      eventType: "FAILED_LOGIN",
      createdAt: { $gte: start, $lte: end },
    }),
    SecurityEvent.countDocuments({
      eventType: "LOGIN",
      status: "SUCCESS",
      createdAt: { $gte: start, $lte: end },
    }),
    SecurityEvent.countDocuments({
      eventType: "ACCOUNT_LOCKED",
      createdAt: { $gte: start, $lte: end },
    }),
    SecurityEvent.countDocuments({
      eventType: "PASSWORD_RESET",
      createdAt: { $gte: start, $lte: end },
    }),
    User.countDocuments({
      deletedAt: null,
      $or: [{ status: "SUSPENDED" }, { isActive: false }],
    }),
    SecurityEvent.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("user", "name email")
      .select("eventType status email user ipAddress failureReason createdAt")
      .lean(),
    SecurityEvent.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: 1 },
          failedLogins: {
            $sum: { $cond: [{ $eq: ["$eventType", "FAILED_LOGIN"] }, 1, 0] },
          },
          successfulLogins: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$eventType", "LOGIN"] },
                    { $eq: ["$status", "SUCCESS"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          total: 1,
          failedLogins: 1,
          successfulLogins: 1,
        },
      },
    ]),
  ]);

  return {
    period: validPeriod,
    metrics: {
      totalSecurityEvents: totalEvents,
      failedLoginAttempts: failedLogins,
      successfulLogins,
      accountLockouts,
      passwordResetActivity: passwordResets,
      suspendedUserAccounts: suspendedUsers,
    },
    recentEvents: recentEvents.map((ev) => ({
      id: ev._id,
      eventType: ev.eventType,
      status: ev.status,
      email: ev.email || ev.user?.email || "",
      user: ev.user
        ? { id: ev.user._id, name: ev.user.name, email: ev.user.email }
        : null,
      ipAddress: ev.ipAddress || "",
      failureReason: ev.failureReason || "",
      createdAt: ev.createdAt,
    })),
    trends: trendRows,
  };
}

async function listSecurityEvents(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortOrder = query.sort === "oldest" ? 1 : -1;

  const filter = {};
  if (query.eventType) {
    const et = String(query.eventType).trim().toUpperCase();
    if (!ALLOWED_EVENT_TYPES.includes(et)) {
      throw createHttpError(
        `Invalid eventType. Allowed values: ${ALLOWED_EVENT_TYPES.join(", ")}.`,
        400
      );
    }
    filter.eventType = et;
  }
  if (query.status) {
    const st = String(query.status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.includes(st)) {
      throw createHttpError("Invalid status. Allowed values: SUCCESS, FAILED.", 400);
    }
    filter.status = st;
  }
  if (query.userId) {
    filter.user = assertValidObjectId(query.userId, "userId");
  }
  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    filter.$or = [
      { email: { $regex: safe, $options: "i" } },
      { failureReason: { $regex: safe, $options: "i" } },
      { ipAddress: { $regex: safe, $options: "i" } },
    ];
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = startDate;
    if (endDate) filter.createdAt.$lte = endDate;
  }

  const [total, events] = await Promise.all([
    SecurityEvent.countDocuments(filter),
    SecurityEvent.find(filter)
      .populate("user", "name email")
      .select("eventType status email user ipAddress userAgent failureReason createdAt")
      .sort({ createdAt: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    events: events.map((ev) => ({
      id: ev._id,
      eventType: ev.eventType,
      status: ev.status,
      email: ev.email || ev.user?.email || "",
      user: ev.user
        ? { id: ev.user._id, name: ev.user.name, email: ev.user.email }
        : null,
      ipAddress: ev.ipAddress || "",
      userAgent: ev.userAgent || "",
      failureReason: ev.failureReason || "",
      createdAt: ev.createdAt,
    })),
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

async function getSecurityEventById(eventId) {
  const id = assertValidObjectId(eventId, "eventId");
  const ev = await SecurityEvent.findById(id)
    .populate("user", "name email")
    .lean();
  if (!ev) {
    throw createHttpError("Security event not found.", 404);
  }
  return {
    id: ev._id,
    eventType: ev.eventType,
    status: ev.status,
    email: ev.email || ev.user?.email || "",
    user: ev.user
      ? { id: ev.user._id, name: ev.user.name, email: ev.user.email }
      : null,
    ipAddress: ev.ipAddress || "",
    userAgent: ev.userAgent || "",
    failureReason: ev.failureReason || "",
    metadata: ev.metadata || {},
    createdAt: ev.createdAt,
  };
}

async function listAuditLogs(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortOrder = query.sort === "oldest" ? 1 : -1;

  const filter = {};
  if (query.action && String(query.action).trim()) {
    filter.action = {
      $regex: escapeRegex(String(query.action).trim()),
      $options: "i",
    };
  }
  if (query.resourceType && String(query.resourceType).trim()) {
    filter.resourceType = String(query.resourceType).trim();
  }
  if (query.actorId) {
    filter.actor = assertValidObjectId(query.actorId, "actorId");
  }
  if (query.status) {
    const st = String(query.status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.includes(st)) {
      throw createHttpError("Invalid status. Allowed values: SUCCESS, FAILED.", 400);
    }
    filter.status = st;
  }
  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    filter.$or = [
      { action: { $regex: safe, $options: "i" } },
      { description: { $regex: safe, $options: "i" } },
      { resourceType: { $regex: safe, $options: "i" } },
    ];
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = startDate;
    if (endDate) filter.createdAt.$lte = endDate;
  }

  const [total, logs] = await Promise.all([
    PlatformAuditLog.countDocuments(filter),
    PlatformAuditLog.find(filter)
      .populate("actor", "name email")
      .sort({ createdAt: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    logs: logs.map((l) => ({
      id: l._id,
      actor: l.actor
        ? { id: l.actor._id, name: l.actor.name, email: l.actor.email }
        : null,
      action: l.action,
      resourceType: l.resourceType,
      resourceId: l.resourceId || null,
      description: l.description || "",
      status: l.status,
      ipAddress: l.ipAddress || "",
      requestId: l.requestId || "",
      createdAt: l.createdAt,
    })),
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

async function getAuditLogById(logId) {
  const id = assertValidObjectId(logId, "logId");
  const log = await PlatformAuditLog.findById(id)
    .populate("actor", "name email")
    .lean();
  if (!log) {
    throw createHttpError("Audit log not found.", 404);
  }
  return {
    id: log._id,
    actor: log.actor
      ? { id: log.actor._id, name: log.actor.name, email: log.actor.email }
      : null,
    action: log.action,
    resourceType: log.resourceType,
    resourceId: log.resourceId || null,
    description: log.description || "",
    changes: log.changes || null,
    status: log.status,
    ipAddress: log.ipAddress || "",
    userAgent: log.userAgent || "",
    requestId: log.requestId || "",
    metadata: log.metadata || {},
    createdAt: log.createdAt,
  };
}

async function getSecurityTrends(period = "30d") {
  const { period: validPeriod, start, end } = getPeriodRange(period);

  const byDate = await SecurityEvent.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        failedLogins: {
          $sum: { $cond: [{ $eq: ["$eventType", "FAILED_LOGIN"] }, 1, 0] },
        },
        successfulLogins: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ["$eventType", "LOGIN"] },
                  { $eq: ["$status", "SUCCESS"] },
                ],
              },
              1,
              0,
            ],
          },
        },
        passwordResets: {
          $sum: { $cond: [{ $eq: ["$eventType", "PASSWORD_RESET"] }, 1, 0] },
        },
        accountLockouts: {
          $sum: { $cond: [{ $eq: ["$eventType", "ACCOUNT_LOCKED"] }, 1, 0] },
        },
        total: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        failedLogins: 1,
        successfulLogins: 1,
        passwordResets: 1,
        accountLockouts: 1,
        total: 1,
      },
    },
  ]);

  return {
    period: validPeriod,
    trends: byDate,
  };
}

module.exports = {
  getSecurityOverview,
  listSecurityEvents,
  getSecurityEventById,
  listAuditLogs,
  getAuditLogById,
  getSecurityTrends,
  PERIOD_DAYS,
};

