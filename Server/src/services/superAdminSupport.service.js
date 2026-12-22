const mongoose = require("mongoose");
const { User, Organization } = require("../model/auth");
const {
  SupportTicket,
  PlatformAuditLog,
} = require("../model/Platform_Management");
const { isAdminEmail } = require("../Config/admin.config");

const ALLOWED_CATEGORIES = ["TECHNICAL", "BILLING", "ACCOUNT", "GENERAL"];
const ALLOWED_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const ALLOWED_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"];
const ALLOWED_SORTS = {
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
  updatedAt_desc: { updatedAt: -1 },
  updatedAt_asc: { updatedAt: 1 },
  priority_desc: { priority: -1, createdAt: -1 },
  status_asc: { status: 1, createdAt: -1 },
};
const ALLOWED_TRANSITIONS = {
  OPEN: ["IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"],
  IN_PROGRESS: ["WAITING", "RESOLVED", "CLOSED", "OPEN"],
  WAITING: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
};
const ALLOWED_TREND_RANGES = {
  "7d": { days: 7, format: "%Y-%m-%d" },
  "30d": { days: 30, format: "%Y-%m-%d" },
  "90d": { days: 90, format: "%Y-%m-%d" },
  "12m": { months: 12, format: "%Y-%m" },
};

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "ticketId") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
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

function getUtcRangeStart(rangeKey) {
  const now = new Date();
  const cfg = ALLOWED_TREND_RANGES[rangeKey];
  if (!cfg) {
    throw createHttpError(
      "Invalid range. Allowed values: 7d, 30d, 90d, 12m.",
      400
    );
  }
  if (cfg.days) {
    return {
      start: new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - (cfg.days - 1),
          0,
          0,
          0,
          0
        )
      ),
      format: cfg.format,
    };
  }
  return {
    start: new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - (cfg.months - 1),
        1,
        0,
        0,
        0,
        0
      )
    ),
    format: cfg.format,
  };
}

async function logTicketAudit({
  actorId,
  action,
  ticketObjectId,
  description,
  changes = null,
  ipAddress = "",
  userAgent = "",
  requestId = "",
}) {
  if (!actorId) return;
  await PlatformAuditLog.create({
    actor: actorId,
    action,
    resourceType: "SupportTicket",
    resourceId: ticketObjectId,
    description,
    changes,
    ipAddress,
    userAgent,
    requestId,
    status: "SUCCESS",
  });
}

function generateTicketId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TKT-${ts}-${rand}`;
}

/**
 * A. Support Overview
 */
async function getSupportOverview(query = {}) {
  const match = {};
  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }

  const [summaryAgg, resolutionAgg] = await Promise.all([
    SupportTicket.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalTickets: { $sum: 1 },
          openTickets: {
            $sum: { $cond: [{ $eq: ["$status", "OPEN"] }, 1, 0] },
          },
          inProgressTickets: {
            $sum: { $cond: [{ $eq: ["$status", "IN_PROGRESS"] }, 1, 0] },
          },
          waitingTickets: {
            $sum: { $cond: [{ $eq: ["$status", "WAITING"] }, 1, 0] },
          },
          resolvedTickets: {
            $sum: { $cond: [{ $eq: ["$status", "RESOLVED"] }, 1, 0] },
          },
          closedTickets: {
            $sum: { $cond: [{ $eq: ["$status", "CLOSED"] }, 1, 0] },
          },
          urgentTickets: {
            $sum: { $cond: [{ $eq: ["$priority", "URGENT"] }, 1, 0] },
          },
          highPriorityTickets: {
            $sum: { $cond: [{ $eq: ["$priority", "HIGH"] }, 1, 0] },
          },
        },
      },
    ]),
    SupportTicket.aggregate([
      { $match: { ...match, resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionMs: { $subtract: ["$resolvedAt", "$createdAt"] },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: "$resolutionMs" },
          resolvedCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const s = summaryAgg[0] || {};
  const r = resolutionAgg[0] || {};

  return {
    totalTickets: s.totalTickets || 0,
    openTickets: s.openTickets || 0,
    inProgressTickets: s.inProgressTickets || 0,
    waitingTickets: s.waitingTickets || 0,
    resolvedTickets: s.resolvedTickets || 0,
    closedTickets: s.closedTickets || 0,
    urgentTickets: s.urgentTickets || 0,
    highPriorityTickets: s.highPriorityTickets || 0,
    resolutionStatistics: {
      resolvedCount: r.resolvedCount || 0,
      averageResolutionHours: r.avgResolutionMs
        ? Math.round((r.avgResolutionMs / (1000 * 60 * 60)) * 100) / 100
        : 0,
    },
  };
}

/**
 * B. List Support Tickets
 */
async function listTickets(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "createdAt_desc").trim();
  const sortStage = ALLOWED_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      `Invalid sort. Allowed: ${Object.keys(ALLOWED_SORTS).join(", ")}.`,
      400
    );
  }

  const filter = {};
  if (query.status) {
    const st = String(query.status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.includes(st)) {
      throw createHttpError(
        `Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}.`,
        400
      );
    }
    filter.status = st;
  }
  if (query.priority) {
    const pr = String(query.priority).trim().toUpperCase();
    if (!ALLOWED_PRIORITIES.includes(pr)) {
      throw createHttpError(
        `Invalid priority. Allowed: ${ALLOWED_PRIORITIES.join(", ")}.`,
        400
      );
    }
    filter.priority = pr;
  }
  if (query.category) {
    const cat = String(query.category).trim().toUpperCase();
    if (!ALLOWED_CATEGORIES.includes(cat)) {
      throw createHttpError(
        `Invalid category. Allowed: ${ALLOWED_CATEGORIES.join(", ")}.`,
        400
      );
    }
    filter.category = cat;
  }
  if (query.requester) {
    filter.createdBy = assertValidObjectId(query.requester, "requester");
  }
  if (query.organizationId) {
    filter.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(query.search).trim()), "i");
    filter.$or = [{ ticketId: regex }, { subject: regex }];
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = startDate;
    if (endDate) filter.createdAt.$lte = endDate;
  }

  const [total, tickets] = await Promise.all([
    SupportTicket.countDocuments(filter),
    SupportTicket.find(filter)
      .select(
        "ticketId subject category priority status createdBy organization assignedTo resolvedAt closedAt createdAt updatedAt"
      )
      .populate("createdBy", "name email")
      .populate("organization", "name status")
      .populate("assignedTo", "name email")
      .sort(sortStage)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * C. Ticket Details
 */
async function getTicketDetails(ticketId) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const ticket = await SupportTicket.findById(id)
    .populate("createdBy", "name email status")
    .populate("organization", "name slug status")
    .populate("assignedTo", "name email")
    .lean();

  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }

  return ticket;
}

/**
 * D. Create Support Ticket
 */
async function createTicket(payload = {}, actorMeta = {}) {
  const { subject, description, category, priority, requester, organization } =
    payload;

  if (!subject || !String(subject).trim()) {
    throw createHttpError("subject is required.", 400);
  }
  if (!description || !String(description).trim()) {
    throw createHttpError("description is required.", 400);
  }

  const cat = category ? String(category).trim().toUpperCase() : "GENERAL";
  if (!ALLOWED_CATEGORIES.includes(cat)) {
    throw createHttpError(
      `Invalid category. Allowed: ${ALLOWED_CATEGORIES.join(", ")}.`,
      400
    );
  }

  const prio = priority ? String(priority).trim().toUpperCase() : "MEDIUM";
  if (!ALLOWED_PRIORITIES.includes(prio)) {
    throw createHttpError(
      `Invalid priority. Allowed: ${ALLOWED_PRIORITIES.join(", ")}.`,
      400
    );
  }

  const requesterId = requester
    ? assertValidObjectId(requester, "requester")
    : actorMeta.actorId;
  const reqUser = await User.findOne({ _id: requesterId, deletedAt: null })
    .select("_id")
    .lean();
  if (!reqUser) {
    throw createHttpError("Requester user not found.", 404);
  }

  let orgId = null;
  if (organization) {
    orgId = assertValidObjectId(organization, "organization");
    const org = await Organization.findById(orgId).select("_id").lean();
    if (!org) {
      throw createHttpError("Organization not found.", 404);
    }
  }

  const ticket = await SupportTicket.create({
    ticketId: generateTicketId(),
    createdBy: requesterId,
    organization: orgId,
    category: cat,
    subject: String(subject).trim(),
    description: String(description).trim(),
    priority: prio,
    status: "OPEN",
  });

  await logTicketAudit({
    actorId: actorMeta.actorId,
    action: "SUPPORT_TICKET_CREATED",
    ticketObjectId: ticket._id,
    description: `Created support ticket ${ticket.ticketId}`,
    ipAddress: actorMeta.ipAddress,
    userAgent: actorMeta.userAgent,
    requestId: actorMeta.requestId,
  });

  return ticket.toObject();
}

/**
 * E. Update Support Ticket
 */
async function updateTicket(ticketId, payload = {}, actorMeta = {}) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }

  const changes = {};

  if (payload.subject !== undefined) {
    if (!String(payload.subject).trim()) {
      throw createHttpError("subject cannot be empty.", 400);
    }
    changes.subject = { from: ticket.subject, to: String(payload.subject).trim() };
    ticket.subject = String(payload.subject).trim();
  }

  if (payload.description !== undefined) {
    if (!String(payload.description).trim()) {
      throw createHttpError("description cannot be empty.", 400);
    }
    ticket.description = String(payload.description).trim();
    changes.descriptionUpdated = true;
  }

  if (payload.category !== undefined) {
    const cat = String(payload.category).trim().toUpperCase();
    if (!ALLOWED_CATEGORIES.includes(cat)) {
      throw createHttpError(
        `Invalid category. Allowed: ${ALLOWED_CATEGORIES.join(", ")}.`,
        400
      );
    }
    changes.category = { from: ticket.category, to: cat };
    ticket.category = cat;
  }

  if (payload.priority !== undefined) {
    const prio = String(payload.priority).trim().toUpperCase();
    if (!ALLOWED_PRIORITIES.includes(prio)) {
      throw createHttpError(
        `Invalid priority. Allowed: ${ALLOWED_PRIORITIES.join(", ")}.`,
        400
      );
    }
    changes.priority = { from: ticket.priority, to: prio };
    ticket.priority = prio;
  }

  if (payload.status !== undefined) {
    const nextStatus = String(payload.status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.includes(nextStatus)) {
      throw createHttpError(
        `Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}.`,
        400
      );
    }
    if (nextStatus !== ticket.status) {
      const allowed = ALLOWED_TRANSITIONS[ticket.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw createHttpError(
          `Invalid status transition from ${ticket.status} to ${nextStatus}.`,
          400
        );
      }
      changes.status = { from: ticket.status, to: nextStatus };
      ticket.status = nextStatus;
      if (nextStatus === "RESOLVED" && !ticket.resolvedAt) {
        ticket.resolvedAt = new Date();
      }
      if (nextStatus === "CLOSED" && !ticket.closedAt) {
        ticket.closedAt = new Date();
      }
    }
  }

  await ticket.save();

  await logTicketAudit({
    actorId: actorMeta.actorId,
    action: "SUPPORT_TICKET_UPDATED",
    ticketObjectId: ticket._id,
    description: `Updated support ticket ${ticket.ticketId}`,
    changes,
    ipAddress: actorMeta.ipAddress,
    userAgent: actorMeta.userAgent,
    requestId: actorMeta.requestId,
  });

  return ticket.toObject();
}

/**
 * F. Assign Support Ticket (validated against ADMIN_EMAILS)
 */
async function assignTicket(ticketId, assignedToId, actorMeta = {}) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const assigneeId = assertValidObjectId(assignedToId, "assignedTo");

  const [ticket, assignee] = await Promise.all([
    SupportTicket.findById(id),
    User.findOne({ _id: assigneeId, deletedAt: null })
      .select("_id name email")
      .lean(),
  ]);

  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }
  if (!assignee || !isAdminEmail(assignee.email)) {
    throw createHttpError(
      "Assignee must be an authorized Super Admin user.",
      400
    );
  }

  const prevAssignee = ticket.assignedTo;
  ticket.assignedTo = assignee._id;
  await ticket.save();

  await logTicketAudit({
    actorId: actorMeta.actorId,
    action: "SUPPORT_TICKET_ASSIGNED",
    ticketObjectId: ticket._id,
    description: `Assigned ticket ${ticket.ticketId} to ${assignee.email}`,
    changes: { assignedTo: { from: prevAssignee, to: assignee._id } },
    ipAddress: actorMeta.ipAddress,
    userAgent: actorMeta.userAgent,
    requestId: actorMeta.requestId,
  });

  return ticket.toObject();
}

/**
 * G. Resolve Support Ticket
 */
async function resolveTicket(ticketId, resolutionSummary, actorMeta = {}) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    throw createHttpError(
      `Ticket is already ${ticket.status.toLowerCase()}.`,
      400
    );
  }

  const prevStatus = ticket.status;
  ticket.status = "RESOLVED";
  ticket.resolvedAt = new Date();
  if (resolutionSummary && String(resolutionSummary).trim()) {
    ticket.internalNotes.push({
      author: actorMeta.actorId,
      note: `Resolution: ${String(resolutionSummary).trim()}`,
    });
  }

  await ticket.save();

  await logTicketAudit({
    actorId: actorMeta.actorId,
    action: "SUPPORT_TICKET_RESOLVED",
    ticketObjectId: ticket._id,
    description: `Resolved support ticket ${ticket.ticketId}`,
    changes: { status: { from: prevStatus, to: "RESOLVED" } },
    ipAddress: actorMeta.ipAddress,
    userAgent: actorMeta.userAgent,
    requestId: actorMeta.requestId,
  });

  return ticket.toObject();
}

/**
 * H. Close Support Ticket
 */
async function closeTicket(ticketId, actorMeta = {}) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }
  if (ticket.status === "CLOSED") {
    throw createHttpError("Ticket is already closed.", 400);
  }

  const allowed = ALLOWED_TRANSITIONS[ticket.status] || [];
  if (!allowed.includes("CLOSED")) {
    throw createHttpError(
      `Cannot close ticket from ${ticket.status} status.`,
      400
    );
  }

  const prevStatus = ticket.status;
  ticket.status = "CLOSED";
  ticket.closedAt = new Date();
  await ticket.save();

  await logTicketAudit({
    actorId: actorMeta.actorId,
    action: "SUPPORT_TICKET_CLOSED",
    ticketObjectId: ticket._id,
    description: `Closed support ticket ${ticket.ticketId}`,
    changes: { status: { from: prevStatus, to: "CLOSED" } },
    ipAddress: actorMeta.ipAddress,
    userAgent: actorMeta.userAgent,
    requestId: actorMeta.requestId,
  });

  return ticket.toObject();
}

/**
 * I. Support Ticket Activity
 */
async function getTicketActivity(ticketId, query = {}) {
  const id = assertValidObjectId(ticketId, "ticketId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const ticket = await SupportTicket.findById(id).select("_id ticketId").lean();
  if (!ticket) {
    throw createHttpError("Support ticket not found.", 404);
  }

  const filter = { resourceType: "SupportTicket", resourceId: id };
  const [total, logs] = await Promise.all([
    PlatformAuditLog.countDocuments(filter),
    PlatformAuditLog.find(filter)
      .select("actor action description changes status createdAt")
      .populate("actor", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    ticketId: ticket.ticketId,
    activities: logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * J. Support Trends
 */
async function getSupportTrends(query = {}) {
  const rangeKey = String(query.range || "30d").trim().toLowerCase();
  const { start, format } = getUtcRangeStart(rangeKey);

  const [createdOverTime, resolvedOverTime, byCategory, byPriority, byStatus] =
    await Promise.all([
      SupportTicket.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: {
              $dateToString: { format, date: "$createdAt", timezone: "UTC" },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
      SupportTicket.aggregate([
        { $match: { resolvedAt: { $gte: start } } },
        {
          $group: {
            _id: {
              $dateToString: { format, date: "$resolvedAt", timezone: "UTC" },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
      SupportTicket.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $project: { _id: 0, category: "$_id", count: 1 } },
      ]),
      SupportTicket.aggregate([
        { $group: { _id: "$priority", count: { $sum: 1 } } },
        { $project: { _id: 0, priority: "$_id", count: 1 } },
      ]),
      SupportTicket.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $project: { _id: 0, status: "$_id", count: 1 } },
      ]),
    ]);

  return {
    range: rangeKey,
    startDateUtc: start.toISOString(),
    createdOverTime,
    resolvedOverTime,
    byCategory,
    byPriority,
    byStatus,
  };
}

module.exports = {
  getSupportOverview,
  listTickets,
  getTicketDetails,
  createTicket,
  updateTicket,
  assignTicket,
  resolveTicket,
  closeTicket,
  getTicketActivity,
  getSupportTrends,
};
