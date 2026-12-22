const mongoose = require("mongoose");
const Email = require("../model/communication/Email");
const Conversation = require("../model/communication/Coversation");
const Notification = require("../model/communication/Notification");
const Meeting = require("../model/core/Meeting");
const { Organization } = require("../model/auth");
const { CrossOrganizationEnquiry } = require("../model/Platform_Management");

const ALLOWED_EMAIL_DIRECTIONS = ["inbound", "outbound"];
const ALLOWED_EMAIL_STATUSES = [
  "draft",
  "queued",
  "sent",
  "delivered",
  "failed",
  "bounced",
];
const ALLOWED_EMAIL_PROVIDERS = ["smtp", "gmail", "outlook", "other"];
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

function assertValidObjectId(id, label = "organizationId") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function parseDateParam(raw, label) {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(`Invalid ${label} date.`, 400);
  }
  return date;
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

function buildDateRangeMatch(query = {}, field = "createdAt") {
  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) range.$gte = startDate;
  if (endDate) range.$lte = endDate;
  return { [field]: range };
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

/**
 * Platform-level communication overview across Email, Conversation, Meeting,
 * Notification, and CrossOrganizationEnquiry.
 */
async function getCommunicationOverview() {
  const [
    emailAgg,
    convAgg,
    convByChannel,
    meetingAgg,
    meetingByOrg,
    notifAgg,
    notifByType,
    enquiryAgg,
  ] = await Promise.all([
    Email.aggregate([
      {
        $group: {
          _id: null,
          totalEmails: { $sum: 1 },
          sentEmails: {
            $sum: { $cond: [{ $eq: ["$direction", "outbound"] }, 1, 0] },
          },
          receivedEmails: {
            $sum: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
          },
          failedEmails: {
            $sum: {
              $cond: [{ $in: ["$status", ["failed", "bounced"]] }, 1, 0],
            },
          },
          pendingEmails: {
            $sum: {
              $cond: [{ $in: ["$status", ["draft", "queued"]] }, 1, 0],
            },
          },
          deliveredEmails: {
            $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
          },
        },
      },
    ]),
    Conversation.aggregate([
      {
        $group: {
          _id: null,
          totalConversations: { $sum: 1 },
          openConversations: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
          closedConversations: {
            $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
          },
          archivedConversations: {
            $sum: { $cond: [{ $eq: ["$status", "archived"] }, 1, 0] },
          },
        },
      },
    ]),
    Conversation.aggregate([
      { $group: { _id: "$channel", count: { $sum: 1 } } },
      { $project: { _id: 0, channel: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Meeting.aggregate([
      {
        $group: {
          _id: null,
          totalMeetings: { $sum: 1 },
          scheduledMeetings: {
            $sum: { $cond: [{ $eq: ["$status", "scheduled"] }, 1, 0] },
          },
          completedMeetings: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          cancelledMeetings: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
          },
        },
      },
    ]),
    Meeting.aggregate([
      {
        $lookup: {
          from: "organizations",
          localField: "organization",
          foreignField: "_id",
          as: "orgDoc",
        },
      },
      { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$organization",
          organizationName: { $first: "$orgDoc.name" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          organizationId: "$_id",
          organizationName: { $ifNull: ["$organizationName", ""] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Notification.aggregate([
      {
        $group: {
          _id: null,
          totalNotifications: { $sum: 1 },
          readNotifications: {
            $sum: { $cond: [{ $eq: ["$isRead", true] }, 1, 0] },
          },
          unreadNotifications: {
            $sum: { $cond: [{ $eq: ["$isRead", false] }, 1, 0] },
          },
        },
      },
    ]),
    Notification.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $project: { _id: 0, type: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    CrossOrganizationEnquiry.aggregate([
      {
        $group: {
          _id: null,
          totalEnquiries: { $sum: 1 },
          pendingEnquiries: {
            $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] },
          },
          acceptedEnquiries: {
            $sum: { $cond: [{ $eq: ["$status", "ACCEPTED"] }, 1, 0] },
          },
          rejectedEnquiries: {
            $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] },
          },
          completedEnquiries: {
            $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const e = emailAgg[0] || {};
  const c = convAgg[0] || {};
  const m = meetingAgg[0] || {};
  const n = notifAgg[0] || {};
  const enq = enquiryAgg[0] || {};

  return {
    emails: {
      totalEmails: e.totalEmails || 0,
      sentEmails: e.sentEmails || 0,
      receivedEmails: e.receivedEmails || 0,
      failedEmails: e.failedEmails || 0,
      pendingEmails: e.pendingEmails || 0,
      deliveredEmails: e.deliveredEmails || 0,
    },
    conversations: {
      totalConversations: c.totalConversations || 0,
      openConversations: c.openConversations || 0,
      closedConversations: c.closedConversations || 0,
      activeConversations: c.openConversations || 0,
      byChannel: convByChannel,
    },
    meetings: {
      totalMeetings: m.totalMeetings || 0,
      scheduledMeetings: m.scheduledMeetings || 0,
      completedMeetings: m.completedMeetings || 0,
      cancelledMeetings: m.cancelledMeetings || 0,
      byOrganization: meetingByOrg,
    },
    notifications: {
      totalNotifications: n.totalNotifications || 0,
      readNotifications: n.readNotifications || 0,
      unreadNotifications: n.unreadNotifications || 0,
      byType: notifByType,
    },
    crossOrganizationEnquiries: {
      totalEnquiries: enq.totalEnquiries || 0,
      pendingEnquiries: enq.pendingEnquiries || 0,
      acceptedEnquiries: enq.acceptedEnquiries || 0,
      rejectedEnquiries: enq.rejectedEnquiries || 0,
      completedEnquiries: enq.completedEnquiries || 0,
    },
  };
}

/**
 * Aggregated email metadata analytics. Never exposes bodyText, bodyHtml, or attachments.
 */
async function getEmailAnalytics(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.direction) {
    const dir = String(query.direction).trim().toLowerCase();
    if (!ALLOWED_EMAIL_DIRECTIONS.includes(dir)) {
      throw createHttpError(
        `Invalid direction. Allowed: ${ALLOWED_EMAIL_DIRECTIONS.join(", ")}.`,
        400
      );
    }
    match.direction = dir;
  }
  if (query.status) {
    const st = String(query.status).trim().toLowerCase();
    if (!ALLOWED_EMAIL_STATUSES.includes(st)) {
      throw createHttpError(
        `Invalid status. Allowed: ${ALLOWED_EMAIL_STATUSES.join(", ")}.`,
        400
      );
    }
    match.status = st;
  }
  if (query.provider) {
    const prov = String(query.provider).trim().toLowerCase();
    if (!ALLOWED_EMAIL_PROVIDERS.includes(prov)) {
      throw createHttpError(
        `Invalid provider. Allowed: ${ALLOWED_EMAIL_PROVIDERS.join(", ")}.`,
        400
      );
    }
    match.provider = prov;
  }

  const dateMatch = buildDateRangeMatch(query, "createdAt");
  if (dateMatch) Object.assign(match, dateMatch);

  const [summaryAgg, volumeOverTime, byOrganizationFacet, byProvider] =
    await Promise.all([
      Email.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalSent: {
              $sum: { $cond: [{ $eq: ["$direction", "outbound"] }, 1, 0] },
            },
            totalReceived: {
              $sum: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
            },
            failedEmails: {
              $sum: {
                $cond: [{ $in: ["$status", ["failed", "bounced"]] }, 1, 0],
              },
            },
            pendingEmails: {
              $sum: {
                $cond: [{ $in: ["$status", ["draft", "queued"]] }, 1, 0],
              },
            },
          },
        },
      ]),
      Email.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            sent: {
              $sum: { $cond: [{ $eq: ["$direction", "outbound"] }, 1, 0] },
            },
            received: {
              $sum: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
            },
            total: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", sent: 1, received: 1, total: 1 } },
        { $sort: { date: 1 } },
      ]),
      Email.aggregate([
        { $match: match },
        {
          $lookup: {
            from: "organizations",
            localField: "organization",
            foreignField: "_id",
            as: "orgDoc",
          },
        },
        { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$organization",
            organizationName: { $first: "$orgDoc.name" },
            totalEmails: { $sum: 1 },
            sentEmails: {
              $sum: { $cond: [{ $eq: ["$direction", "outbound"] }, 1, 0] },
            },
            receivedEmails: {
              $sum: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
            },
          },
        },
        {
          $project: {
            _id: 0,
            organizationId: "$_id",
            organizationName: { $ifNull: ["$organizationName", ""] },
            totalEmails: 1,
            sentEmails: 1,
            receivedEmails: 1,
          },
        },
        { $sort: { totalEmails: -1 } },
        {
          $facet: {
            metadata: [{ $count: "total" }],
            items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          },
        },
      ]),
      Email.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$provider",
            total: { $sum: 1 },
            failed: {
              $sum: {
                $cond: [{ $in: ["$status", ["failed", "bounced"]] }, 1, 0],
              },
            },
          },
        },
        { $project: { _id: 0, provider: "$_id", total: 1, failed: 1 } },
        { $sort: { total: -1 } },
      ]),
    ]);

  const s = summaryAgg[0] || {};
  const orgTotal = byOrganizationFacet[0]?.metadata?.[0]?.total || 0;

  return {
    summary: {
      totalSent: s.totalSent || 0,
      totalReceived: s.totalReceived || 0,
      failedEmails: s.failedEmails || 0,
      pendingEmails: s.pendingEmails || 0,
    },
    volumeOverTime,
    byOrganization: byOrganizationFacet[0]?.items || [],
    byProvider,
    pagination: {
      page,
      limit,
      total: orgTotal,
      totalPages: orgTotal === 0 ? 0 : Math.ceil(orgTotal / limit),
    },
  };
}

/**
 * Aggregated conversation metadata analytics. Never exposes messages or previews.
 */
async function getConversationAnalytics(query = {}) {
  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  const dateMatch = buildDateRangeMatch(query, "createdAt");
  if (dateMatch) Object.assign(match, dateMatch);

  const [summaryAgg, byChannel, byOrganization, creationTrends, statusTrends] =
    await Promise.all([
      Conversation.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalConversations: { $sum: 1 },
            openConversations: {
              $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
            },
            closedConversations: {
              $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
            },
          },
        },
      ]),
      Conversation.aggregate([
        { $match: match },
        { $group: { _id: "$channel", count: { $sum: 1 } } },
        { $project: { _id: 0, channel: "$_id", count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Conversation.aggregate([
        { $match: match },
        {
          $lookup: {
            from: "organizations",
            localField: "organization",
            foreignField: "_id",
            as: "orgDoc",
          },
        },
        { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$organization",
            organizationName: { $first: "$orgDoc.name" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            organizationId: "$_id",
            organizationName: { $ifNull: ["$organizationName", ""] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      Conversation.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
      Conversation.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              date: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: "UTC",
                },
              },
              status: "$status",
            },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            date: "$_id.date",
            status: "$_id.status",
            count: 1,
          },
        },
        { $sort: { date: 1 } },
      ]),
    ]);

  const s = summaryAgg[0] || {};
  return {
    totalConversations: s.totalConversations || 0,
    openConversations: s.openConversations || 0,
    closedConversations: s.closedConversations || 0,
    activeConversations: s.openConversations || 0,
    byChannel,
    byOrganization,
    creationTrends,
    statusTrends,
  };
}

/**
 * Aggregated meeting metadata analytics. Never exposes recordings, transcripts, or notes.
 */
async function getMeetingAnalytics(query = {}) {
  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  const dateMatch = buildDateRangeMatch(query, "scheduledAt");
  if (dateMatch) Object.assign(match, dateMatch);

  const [summaryAgg, byOrganization, trendsOverTime, durationAgg] =
    await Promise.all([
      Meeting.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalMeetings: { $sum: 1 },
            scheduledMeetings: {
              $sum: { $cond: [{ $eq: ["$status", "scheduled"] }, 1, 0] },
            },
            completedMeetings: {
              $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
            },
            cancelledMeetings: {
              $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
            },
          },
        },
      ]),
      Meeting.aggregate([
        { $match: match },
        {
          $lookup: {
            from: "organizations",
            localField: "organization",
            foreignField: "_id",
            as: "orgDoc",
          },
        },
        { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$organization",
            organizationName: { $first: "$orgDoc.name" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            organizationId: "$_id",
            organizationName: { $ifNull: ["$organizationName", ""] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      Meeting.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$scheduledAt",
                timezone: "UTC",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
      Meeting.aggregate([
        { $match: { ...match, duration: { $gt: 0 } } },
        {
          $group: {
            _id: null,
            averageDurationMinutes: { $avg: "$duration" },
            totalDurationMinutes: { $sum: "$duration" },
            meetingsWithDuration: { $sum: 1 },
          },
        },
      ]),
    ]);

  const s = summaryAgg[0] || {};
  const d = durationAgg[0] || {};

  return {
    totalMeetings: s.totalMeetings || 0,
    scheduledMeetings: s.scheduledMeetings || 0,
    completedMeetings: s.completedMeetings || 0,
    cancelledMeetings: s.cancelledMeetings || 0,
    byOrganization,
    trendsOverTime,
    durationStatistics: {
      averageDurationMinutes: d.averageDurationMinutes
        ? Math.round(d.averageDurationMinutes * 100) / 100
        : 0,
      totalDurationMinutes: d.totalDurationMinutes || 0,
      meetingsWithDuration: d.meetingsWithDuration || 0,
    },
  };
}

/**
 * Aggregated notification metadata analytics.
 */
async function getNotificationAnalytics(query = {}) {
  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  const dateMatch = buildDateRangeMatch(query, "createdAt");
  if (dateMatch) Object.assign(match, dateMatch);

  const [summaryAgg, byType, volumeOverTime, byOrganization] = await Promise.all([
    Notification.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalNotifications: { $sum: 1 },
          readNotifications: {
            $sum: { $cond: [{ $eq: ["$isRead", true] }, 1, 0] },
          },
          unreadNotifications: {
            $sum: { $cond: [{ $eq: ["$isRead", false] }, 1, 0] },
          },
        },
      },
    ]),
    Notification.aggregate([
      { $match: match },
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $project: { _id: 0, type: "$_id", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Notification.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "UTC",
            },
          },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, date: "$_id", count: 1 } },
      { $sort: { date: 1 } },
    ]),
    Notification.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "organizations",
          localField: "organization",
          foreignField: "_id",
          as: "orgDoc",
        },
      },
      { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$organization",
          organizationName: { $first: "$orgDoc.name" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          organizationId: "$_id",
          organizationName: { $ifNull: ["$organizationName", ""] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
  ]);

  const s = summaryAgg[0] || {};
  return {
    totalNotifications: s.totalNotifications || 0,
    readNotifications: s.readNotifications || 0,
    unreadNotifications: s.unreadNotifications || 0,
    byType,
    volumeOverTime,
    byOrganization,
  };
}

/**
 * Aggregated CrossOrganizationEnquiry metadata analytics.
 */
async function getEnquiryAnalytics(query = {}) {
  const match = {};
  const dateMatch = buildDateRangeMatch(query, "createdAt");
  if (dateMatch) Object.assign(match, dateMatch);

  const [summaryAgg, bySenderOrg, byReceiverOrg, volumeOverTime] =
    await Promise.all([
      CrossOrganizationEnquiry.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalEnquiries: { $sum: 1 },
            pendingEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] },
            },
            acceptedEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "ACCEPTED"] }, 1, 0] },
            },
            rejectedEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] },
            },
            inProgressEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "IN_PROGRESS"] }, 1, 0] },
            },
            completedEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] },
            },
            cancelledEnquiries: {
              $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] },
            },
          },
        },
      ]),
      CrossOrganizationEnquiry.aggregate([
        { $match: match },
        {
          $lookup: {
            from: "organizations",
            localField: "fromOrganization",
            foreignField: "_id",
            as: "orgDoc",
          },
        },
        { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$fromOrganization",
            organizationName: { $first: "$orgDoc.name" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            organizationId: "$_id",
            organizationName: { $ifNull: ["$organizationName", ""] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      CrossOrganizationEnquiry.aggregate([
        { $match: match },
        {
          $lookup: {
            from: "organizations",
            localField: "toOrganization",
            foreignField: "_id",
            as: "orgDoc",
          },
        },
        { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$toOrganization",
            organizationName: { $first: "$orgDoc.name" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            organizationId: "$_id",
            organizationName: { $ifNull: ["$organizationName", ""] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      CrossOrganizationEnquiry.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
    ]);

  const s = summaryAgg[0] || {};
  return {
    totalEnquiries: s.totalEnquiries || 0,
    pendingEnquiries: s.pendingEnquiries || 0,
    acceptedEnquiries: s.acceptedEnquiries || 0,
    rejectedEnquiries: s.rejectedEnquiries || 0,
    inProgressEnquiries: s.inProgressEnquiries || 0,
    completedEnquiries: s.completedEnquiries || 0,
    cancelledEnquiries: s.cancelledEnquiries || 0,
    bySenderOrganization: bySenderOrg,
    byReceiverOrganization: byReceiverOrg,
    volumeOverTime,
  };
}

/**
 * Date-wise communication trends using UTC boundaries (7d, 30d, 90d, 12m).
 */
async function getCommunicationTrends(query = {}) {
  const rangeKey = String(query.range || "30d").trim().toLowerCase();
  const { start, format } = getUtcRangeStart(rangeKey);

  const [emails, conversations, meetings, notifications, enquiries] =
    await Promise.all([
      Email.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: {
              $dateToString: { format, date: "$createdAt", timezone: "UTC" },
            },
            sent: {
              $sum: { $cond: [{ $eq: ["$direction", "outbound"] }, 1, 0] },
            },
            received: {
              $sum: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
            },
          },
        },
        { $project: { _id: 0, date: "$_id", sent: 1, received: 1 } },
        { $sort: { date: 1 } },
      ]),
      Conversation.aggregate([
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
      Meeting.aggregate([
        { $match: { scheduledAt: { $gte: start } } },
        {
          $group: {
            _id: {
              $dateToString: { format, date: "$scheduledAt", timezone: "UTC" },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", count: 1 } },
        { $sort: { date: 1 } },
      ]),
      Notification.aggregate([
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
      CrossOrganizationEnquiry.aggregate([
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
    ]);

  return {
    range: rangeKey,
    startDateUtc: start.toISOString(),
    emails,
    conversations,
    meetings,
    notifications,
    enquiries,
  };
}

/**
 * Organization-level communication metadata statistics.
 */
async function getOrganizationCommunicationStats(organizationId, query = {}) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const org = await Organization.findById(orgId).select("_id name status").lean();
  if (!org) {
    throw createHttpError("Organization not found.", 404);
  }

  const rangeKey = String(query.range || "30d").trim().toLowerCase();
  const { start, format } = getUtcRangeStart(rangeKey);

  const [
    emailCount,
    conversationCount,
    meetingCount,
    notificationCount,
    enquiryCount,
    emailTrend,
  ] = await Promise.all([
    Email.countDocuments({ organization: orgId }),
    Conversation.countDocuments({ organization: orgId }),
    Meeting.countDocuments({ organization: orgId }),
    Notification.countDocuments({ organization: orgId }),
    CrossOrganizationEnquiry.countDocuments({
      $or: [{ fromOrganization: orgId }, { toOrganization: orgId }],
    }),
    Email.aggregate([
      { $match: { organization: orgId, createdAt: { $gte: start } } },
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
  ]);

  return {
    organization: {
      organizationId: org._id,
      name: org.name,
      status: org.status,
    },
    counts: {
      emails: emailCount,
      conversations: conversationCount,
      meetings: meetingCount,
      notifications: notificationCount,
      enquiries: enquiryCount,
    },
    activityTrends: {
      range: rangeKey,
      emails: emailTrend,
    },
  };
}

module.exports = {
  getCommunicationOverview,
  getEmailAnalytics,
  getConversationAnalytics,
  getMeetingAnalytics,
  getNotificationAnalytics,
  getEnquiryAnalytics,
  getCommunicationTrends,
  getOrganizationCommunicationStats,
};
