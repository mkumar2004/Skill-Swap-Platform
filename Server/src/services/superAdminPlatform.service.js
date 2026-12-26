const crypto = require("crypto");
const mongoose = require("mongoose");
const { Organization } = require("../model/auth");
const {
  CrossOrganizationEnquiry,
  PlatformAnnouncement,
  PlatformIncident,
  PlatformNotification,
  PlatformAuditLog,
} = require("../model/Platform_Management");

const PERIOD_DAYS = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };
const ANNOUNCEMENT_STATUSES = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"];
const ANNOUNCEMENT_TYPES = ["INFO", "MAINTENANCE", "UPDATE", "ALERT"];
const ANNOUNCEMENT_AUDIENCES = ["ALL", "INDIVIDUAL", "ORGANIZATION"];
const INCIDENT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const INCIDENT_STATUSES = ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"];
const NOTIFICATION_TYPES = ["INFO", "WARNING", "ERROR", "SUCCESS"];
const NOTIFICATION_CATEGORIES = ["SECURITY", "SYSTEM", "USER", "ORGANIZATION", "PAYMENT"];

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

function assertValidObjectId(id, label = "id") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function buildPagination(page, limit, total) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function getPeriodRange(period = "30d") {
  const key = PERIOD_DAYS[period] ? period : "30d";
  const end = new Date();
  const start = new Date(end.getTime() - PERIOD_DAYS[key] * 24 * 60 * 60 * 1000);
  return { period: key, start, end };
}

// --- Cross-Organization Enquiries ---
async function listEnquiries(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const filter = {};
  if (query.status) filter.status = String(query.status).trim().toUpperCase();
  if (query.priority) filter.priority = String(query.priority).trim().toUpperCase();

  const [total, items] = await Promise.all([
    CrossOrganizationEnquiry.countDocuments(filter),
    CrossOrganizationEnquiry.find(filter)
      .populate("fromOrganization", "name slug")
      .populate("toOrganization", "name slug")
      .select("enquiryId fromOrganization toOrganization subject category priority status respondedAt completedAt createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return { enquiries: items, pagination: buildPagination(page, limit, total) };
}

async function getEnquiryById(enquiryId) {
  const id = assertValidObjectId(enquiryId, "enquiryId");
  const doc = await CrossOrganizationEnquiry.findById(id)
    .populate("fromOrganization", "name slug")
    .populate("toOrganization", "name slug")
    .select("enquiryId fromOrganization toOrganization subject category priority status respondedAt completedAt createdAt updatedAt")
    .lean();
  if (!doc) throw createHttpError("Enquiry not found.", 404);
  return doc;
}

async function getEnquiriesOverview() {
  const [total, byStatus] = await Promise.all([
    CrossOrganizationEnquiry.countDocuments({}),
    CrossOrganizationEnquiry.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
  ]);
  return { total, byStatus };
}

async function getEnquiriesTrends(period = "30d") {
  const { period: validPeriod, start, end } = getPeriodRange(period);
  const trends = await CrossOrganizationEnquiry.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", count: 1 } },
  ]);
  return { period: validPeriod, trends };
}

// --- Platform Announcements ---
async function createAnnouncement({ body, actor }) {
  const title = String(body?.title || "").trim();
  const content = String(body?.content || "").trim();
  if (!title || !content) {
    throw createHttpError("Title and content are required.", 400);
  }
  const type = String(body?.type || "INFO").toUpperCase();
  if (!ANNOUNCEMENT_TYPES.includes(type)) {
    throw createHttpError(`Invalid type. Allowed: ${ANNOUNCEMENT_TYPES.join(", ")}.`, 400);
  }
  const targetAudience = String(body?.targetAudience || "ALL").toUpperCase();
  if (!ANNOUNCEMENT_AUDIENCES.includes(targetAudience)) {
    throw createHttpError(`Invalid targetAudience. Allowed: ${ANNOUNCEMENT_AUDIENCES.join(", ")}.`, 400);
  }
  const status = String(body?.status || "DRAFT").toUpperCase();
  if (!ANNOUNCEMENT_STATUSES.includes(status)) {
    throw createHttpError(`Invalid status. Allowed: ${ANNOUNCEMENT_STATUSES.join(", ")}.`, 400);
  }

  const doc = await PlatformAnnouncement.create({
    title,
    content,
    type,
    targetAudience,
    targetOrganizations: Array.isArray(body?.targetOrganizations) ? body.targetOrganizations : [],
    status,
    publishedAt: status === "PUBLISHED" ? new Date() : null,
    scheduledAt: body?.scheduledAt ? new Date(body.scheduledAt) : null,
    createdBy: actor._id || actor.id,
  });

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "ANNOUNCEMENT_CREATED",
    resourceType: "PlatformAnnouncement",
    resourceId: doc._id,
    description: `Created announcement: ${title}`,
    status: "SUCCESS",
  });

  return doc;
}

async function listAnnouncements(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const filter = {};
  if (query.status) filter.status = String(query.status).trim().toUpperCase();
  if (query.targetAudience) filter.targetAudience = String(query.targetAudience).trim().toUpperCase();

  const [total, announcements] = await Promise.all([
    PlatformAnnouncement.countDocuments(filter),
    PlatformAnnouncement.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return { announcements, pagination: buildPagination(page, limit, total) };
}

async function getAnnouncementById(id) {
  const objId = assertValidObjectId(id, "announcementId");
  const doc = await PlatformAnnouncement.findById(objId)
    .populate("createdBy", "name email")
    .lean();
  if (!doc) throw createHttpError("Announcement not found.", 404);
  return doc;
}

async function updateAnnouncement({ id, body, actor }) {
  const objId = assertValidObjectId(id, "announcementId");
  const update = {};
  if (body?.title !== undefined) update.title = String(body.title).trim();
  if (body?.content !== undefined) update.content = String(body.content).trim();
  if (body?.type !== undefined) {
    const type = String(body.type).toUpperCase();
    if (!ANNOUNCEMENT_TYPES.includes(type)) throw createHttpError("Invalid type.", 400);
    update.type = type;
  }
  if (body?.targetAudience !== undefined) {
    const aud = String(body.targetAudience).toUpperCase();
    if (!ANNOUNCEMENT_AUDIENCES.includes(aud)) throw createHttpError("Invalid targetAudience.", 400);
    update.targetAudience = aud;
  }

  const doc = await PlatformAnnouncement.findByIdAndUpdate(
    objId,
    { $set: update },
    { returnDocument: "after" }
  ).lean();
  if (!doc) throw createHttpError("Announcement not found.", 404);

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "ANNOUNCEMENT_UPDATED",
    resourceType: "PlatformAnnouncement",
    resourceId: objId,
    changes: update,
    status: "SUCCESS",
  });

  return doc;
}

async function updateAnnouncementStatus({ id, status, actor }) {
  const objId = assertValidObjectId(id, "announcementId");
  const nextStatus = String(status || "").trim().toUpperCase();
  if (!ANNOUNCEMENT_STATUSES.includes(nextStatus)) {
    throw createHttpError(`Invalid status. Allowed: ${ANNOUNCEMENT_STATUSES.join(", ")}.`, 400);
  }

  const update = { status: nextStatus };
  if (nextStatus === "PUBLISHED") update.publishedAt = new Date();

  const doc = await PlatformAnnouncement.findByIdAndUpdate(
    objId,
    { $set: update },
    { returnDocument: "after" }
  ).lean();
  if (!doc) throw createHttpError("Announcement not found.", 404);

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: `ANNOUNCEMENT_${nextStatus}`,
    resourceType: "PlatformAnnouncement",
    resourceId: objId,
    changes: { status: nextStatus },
    status: "SUCCESS",
  });

  return doc;
}

// --- Platform Incidents ---
async function createIncident({ body, actor }) {
  const title = String(body?.title || "").trim();
  const description = String(body?.description || "").trim();
  const service = String(body?.service || "").trim();
  if (!title || !description || !service) {
    throw createHttpError("title, description, and service are required.", 400);
  }
  const severity = String(body?.severity || "MEDIUM").toUpperCase();
  if (!INCIDENT_SEVERITIES.includes(severity)) {
    throw createHttpError(`Invalid severity. Allowed: ${INCIDENT_SEVERITIES.join(", ")}.`, 400);
  }

  const incidentId = `INC-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const doc = await PlatformIncident.create({
    incidentId,
    title,
    description,
    service,
    severity,
    status: "INVESTIGATING",
    startedAt: body?.startedAt ? new Date(body.startedAt) : new Date(),
    assignedTo: body?.assignedTo || null,
  });

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "INCIDENT_CREATED",
    resourceType: "PlatformIncident",
    resourceId: doc._id,
    description: `Created incident ${incidentId}: ${title}`,
    status: "SUCCESS",
  });

  return doc;
}

async function listIncidents(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const filter = {};
  if (query.status) filter.status = String(query.status).trim().toUpperCase();
  if (query.severity) filter.severity = String(query.severity).trim().toUpperCase();

  const [total, incidents] = await Promise.all([
    PlatformIncident.countDocuments(filter),
    PlatformIncident.find(filter)
      .sort({ startedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return { incidents, pagination: buildPagination(page, limit, total) };
}

async function getIncidentById(id) {
  const objId = assertValidObjectId(id, "incidentId");
  const doc = await PlatformIncident.findById(objId).lean();
  if (!doc) throw createHttpError("Incident not found.", 404);
  return doc;
}

async function updateIncident({ id, body, actor }) {
  const objId = assertValidObjectId(id, "incidentId");
  const update = {};
  if (body?.title !== undefined) update.title = String(body.title).trim();
  if (body?.description !== undefined) update.description = String(body.description).trim();
  if (body?.service !== undefined) update.service = String(body.service).trim();
  if (body?.severity !== undefined) {
    const sev = String(body.severity).toUpperCase();
    if (!INCIDENT_SEVERITIES.includes(sev)) throw createHttpError("Invalid severity.", 400);
    update.severity = sev;
  }
  if (body?.status !== undefined) {
    const st = String(body.status).toUpperCase();
    if (!INCIDENT_STATUSES.includes(st)) throw createHttpError("Invalid status.", 400);
    update.status = st;
  }

  const doc = await PlatformIncident.findByIdAndUpdate(
    objId,
    { $set: update },
    { returnDocument: "after" }
  ).lean();
  if (!doc) throw createHttpError("Incident not found.", 404);

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "INCIDENT_UPDATED",
    resourceType: "PlatformIncident",
    resourceId: objId,
    changes: update,
    status: "SUCCESS",
  });

  return doc;
}

async function resolveIncident({ id, resolution = "", actor }) {
  const objId = assertValidObjectId(id, "incidentId");
  const doc = await PlatformIncident.findByIdAndUpdate(
    objId,
    {
      $set: {
        status: "RESOLVED",
        resolvedAt: new Date(),
        resolution: String(resolution || "").trim(),
      },
    },
    { returnDocument: "after" }
  ).lean();
  if (!doc) throw createHttpError("Incident not found.", 404);

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "INCIDENT_RESOLVED",
    resourceType: "PlatformIncident",
    resourceId: objId,
    description: `Resolved incident ${doc.incidentId}`,
    status: "SUCCESS",
  });

  return doc;
}

// --- Platform Notifications ---
async function listNotifications(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const filter = {};
  if (query.category) filter.category = String(query.category).trim().toUpperCase();
  if (query.severity) filter.severity = String(query.severity).trim().toUpperCase();
  if (query.isRead !== undefined) filter.isRead = String(query.isRead) === "true";

  const [total, notifications] = await Promise.all([
    PlatformNotification.countDocuments(filter),
    PlatformNotification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return { notifications, pagination: buildPagination(page, limit, total) };
}

async function broadcastNotification({ body, actor }) {
  const title = String(body?.title || "").trim();
  const message = String(body?.message || "").trim();
  if (!title || !message) {
    throw createHttpError("title and message are required.", 400);
  }
  const type = String(body?.type || "INFO").toUpperCase();
  if (!NOTIFICATION_TYPES.includes(type)) throw createHttpError("Invalid type.", 400);
  const category = String(body?.category || "SYSTEM").toUpperCase();
  if (!NOTIFICATION_CATEGORIES.includes(category)) throw createHttpError("Invalid category.", 400);
  const severity = String(body?.severity || "LOW").toUpperCase();
  if (!INCIDENT_SEVERITIES.includes(severity)) throw createHttpError("Invalid severity.", 400);

  const doc = await PlatformNotification.create({
    title,
    message,
    type,
    category,
    severity,
  });

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: "NOTIFICATION_BROADCAST",
    resourceType: "PlatformNotification",
    resourceId: doc._id,
    description: `Broadcast notification: ${title}`,
    status: "SUCCESS",
  });

  return doc;
}

async function getNotificationsOverview() {
  const [total, unread, byCategory] = await Promise.all([
    PlatformNotification.countDocuments({}),
    PlatformNotification.countDocuments({ isRead: false }),
    PlatformNotification.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $project: { _id: 0, category: "$_id", count: 1 } },
    ]),
  ]);
  return { total, unread, byCategory };
}

// --- Platform Management Overview ---
async function getPlatformManagementOverview() {
  const [
    pendingVerifications,
    verifiedOrgs,
    rejectedOrgs,
    totalEnquiries,
    publishedAnnouncements,
    activeIncidents,
    totalNotifications,
    unreadNotifications,
  ] = await Promise.all([
    Organization.countDocuments({ verificationStatus: "PENDING" }),
    Organization.countDocuments({ verificationStatus: "VERIFIED" }),
    Organization.countDocuments({ verificationStatus: "REJECTED" }),
    CrossOrganizationEnquiry.countDocuments({}),
    PlatformAnnouncement.countDocuments({ status: "PUBLISHED" }),
    PlatformIncident.countDocuments({ status: { $ne: "RESOLVED" } }),
    PlatformNotification.countDocuments({}),
    PlatformNotification.countDocuments({ isRead: false }),
  ]);

  return {
    verification: {
      pending: pendingVerifications,
      verified: verifiedOrgs,
      rejected: rejectedOrgs,
    },
    enquiries: { total: totalEnquiries },
    announcements: { published: publishedAnnouncements },
    incidents: { active: activeIncidents },
    notifications: { total: totalNotifications, unread: unreadNotifications },
  };
}

module.exports = {
  listEnquiries,
  getEnquiryById,
  getEnquiriesOverview,
  getEnquiriesTrends,
  createAnnouncement,
  listAnnouncements,
  getAnnouncementById,
  updateAnnouncement,
  updateAnnouncementStatus,
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  resolveIncident,
  listNotifications,
  broadcastNotification,
  getNotificationsOverview,
  getPlatformManagementOverview,
};

