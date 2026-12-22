const mongoose = require("mongoose");
const { User, Organization, Membership } = require("../model/auth");
const Account = require("../model/core/Account");
const Contact = require("../model/core/Contact");
const Lead = require("../model/core/Lead");
const Deal = require("../model/core/Deal");
const Task = require("../model/core/Task");
const Meeting = require("../model/core/Meeting");
const Activity = require("../model/core/Acitivity");
const Note = require("../model/core/Note");
const AIConversation = require("../model/AI_Powered/AIConversation");
const AIInsight = require("../model/AI_Powered/AIInsight");
const LeadScore = require("../model/AI_Powered/LeadScore");
const Recommendation = require("../model/AI_Powered/Recommendation");
const Automation = require("../model/AI_Powered/Automation");
const KnowledgeBase = require("../model/AI_Powered/KnowledgeBase");
const Email = require("../model/communication/Email");
const Conversation = require("../model/communication/Coversation");
const { SecurityEvent } = require("../model/Platform_Management");

const ALLOWED_PERIODS = {
  "7d": { days: 7, format: "%Y-%m-%d" },
  "30d": { days: 30, format: "%Y-%m-%d" },
  "90d": { days: 90, format: "%Y-%m-%d" },
  "12m": { months: 12, format: "%Y-%m" },
};

const CRM_MODULES = [
  { key: "accounts", model: Account },
  { key: "contacts", model: Contact },
  { key: "leads", model: Lead },
  { key: "deals", model: Deal },
  { key: "tasks", model: Task },
  { key: "meetings", model: Meeting },
  { key: "activities", model: Activity },
  { key: "notes", model: Note },
];

const AI_MODULES = [
  { key: "aiConversations", model: AIConversation },
  { key: "aiInsights", model: AIInsight },
  { key: "leadScores", model: LeadScore },
  { key: "recommendations", model: Recommendation },
  { key: "automations", model: Automation },
  { key: "knowledgeBases", model: KnowledgeBase },
];

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "organizationId") {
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

function resolvePeriodBounds(query = {}) {
  const period = String(query.period || "30d").trim().toLowerCase();
  const cfg = ALLOWED_PERIODS[period];
  if (!cfg) {
    throw createHttpError(
      "Invalid period. Allowed values: 7d, 30d, 90d, 12m.",
      400
    );
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  const now = new Date();

  let start;
  if (startDate) {
    start = startDate;
  } else if (cfg.days) {
    start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (cfg.days - 1),
        0,
        0,
        0,
        0
      )
    );
  } else {
    start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - (cfg.months - 1),
        1,
        0,
        0,
        0,
        0
      )
    );
  }

  const end = endDate || now;
  const durationMs = Math.max(0, end.getTime() - start.getTime());
  const prevStart = new Date(start.getTime() - durationMs);

  return {
    period,
    format: cfg.format,
    start,
    end,
    prevStart,
  };
}

/**
 * A. Platform Usage Overview
 */
async function getPlatformOverview() {
  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    totalOrganizations,
    activeOrganizations,
    totalEmployeeMemberships,
    crmCounts,
    aiCounts,
  ] = await Promise.all([
    User.countDocuments({ deletedAt: null }),
    User.countDocuments({ deletedAt: null, status: "ACTIVE" }),
    User.countDocuments({
      deletedAt: null,
      status: { $in: ["INACTIVE", "SUSPENDED"] },
    }),
    Organization.countDocuments({}),
    Organization.countDocuments({ status: "active" }),
    Membership.countDocuments({}),
    Promise.all(CRM_MODULES.map((m) => m.model.countDocuments({}))),
    Promise.all(AI_MODULES.map((m) => m.model.countDocuments({}))),
  ]);

  const totalCrmRecords = crmCounts.reduce((acc, n) => acc + n, 0);
  const totalAiRecords = aiCounts.reduce((acc, n) => acc + n, 0);

  return {
    users: {
      totalUsers,
      activeUsers,
      inactiveUsers,
    },
    organizations: {
      totalOrganizations,
      activeOrganizations,
    },
    totalEmployeeMemberships,
    totalCrmRecords,
    totalAiRecords,
  };
}

/**
 * B. User Growth Analytics
 */
async function getUserGrowthAnalytics(query = {}) {
  const { period, format, start, end, prevStart } = resolvePeriodBounds(query);

  const [
    registrationsOverTime,
    currentPeriodCount,
    previousPeriodCount,
    orgUserIds,
    totalUsers,
    activeUsers,
    inactiveUsers,
  ] = await Promise.all([
    User.aggregate([
      {
        $match: {
          deletedAt: null,
          createdAt: { $gte: start, $lte: end },
        },
      },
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
    User.countDocuments({
      deletedAt: null,
      createdAt: { $gte: start, $lte: end },
    }),
    User.countDocuments({
      deletedAt: null,
      createdAt: { $gte: prevStart, $lt: start },
    }),
    Membership.distinct("user"),
    User.countDocuments({ deletedAt: null }),
    User.countDocuments({ deletedAt: null, status: "ACTIVE" }),
    User.countDocuments({
      deletedAt: null,
      status: { $in: ["INACTIVE", "SUSPENDED"] },
    }),
  ]);

  const organizationAssociatedUsers = orgUserIds.length;
  const individualUsers = Math.max(0, totalUsers - organizationAssociatedUsers);

  return {
    period,
    startDateUtc: start.toISOString(),
    endDateUtc: end.toISOString(),
    registrationsOverTime,
    userSegmentation: {
      individualUsers,
      organizationAssociatedUsers,
      activeUsers,
      inactiveUsers,
    },
    growthComparison: {
      currentPeriodCount,
      previousPeriodCount,
      difference: currentPeriodCount - previousPeriodCount,
    },
  };
}

/**
 * C. Organization Growth Analytics
 */
async function getOrganizationGrowthAnalytics(query = {}) {
  const { period, format, start, end } = resolvePeriodBounds(query);

  const [registrationsOverTime, byStatus, byIndustry, memberCounts] =
    await Promise.all([
      Organization.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end } } },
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
      Organization.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $project: { _id: 0, status: "$_id", count: 1 } },
      ]),
      Organization.aggregate([
        {
          $group: {
            _id: {
              $cond: [
                { $or: [{ $eq: ["$industry", ""] }, { $eq: ["$industry", null] }] },
                "Unspecified",
                "$industry",
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, industry: "$_id", count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Membership.aggregate([
        { $match: { status: { $ne: "removed" } } },
        { $group: { _id: "$organization", members: { $sum: 1 } } },
      ]),
    ]);

  const sizeDistribution = { "1-5": 0, "6-20": 0, "21-50": 0, "51+": 0 };
  for (const row of memberCounts) {
    if (row.members <= 5) sizeDistribution["1-5"] += 1;
    else if (row.members <= 20) sizeDistribution["6-20"] += 1;
    else if (row.members <= 50) sizeDistribution["21-50"] += 1;
    else sizeDistribution["51+"] += 1;
  }

  return {
    period,
    startDateUtc: start.toISOString(),
    endDateUtc: end.toISOString(),
    registrationsOverTime,
    byStatus,
    byIndustry,
    sizeDistribution,
  };
}

/**
 * D. CRM Adoption Analytics
 */
async function getCrmAdoptionAnalytics(query = {}) {
  const { period, format, start, end } = resolvePeriodBounds(query);
  const match = { createdAt: { $gte: start, $lte: end } };
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }

  const moduleCounts = await Promise.all(
    CRM_MODULES.map(async (m) => ({
      module: m.key,
      count: await m.model.countDocuments(match),
    }))
  );

  const totalsByModule = {};
  for (const item of moduleCounts) {
    totalsByModule[item.module] = item.count;
  }
  const mostUsedModules = [...moduleCounts].sort((a, b) => b.count - a.count);

  const creationTrends = await Deal.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          $dateToString: { format, date: "$createdAt", timezone: "UTC" },
        },
        dealsCreated: { $sum: 1 },
      },
    },
    { $project: { _id: 0, date: "$_id", dealsCreated: 1 } },
    { $sort: { date: 1 } },
  ]);

  return {
    period,
    startDateUtc: start.toISOString(),
    endDateUtc: end.toISOString(),
    totalsByModule,
    mostUsedModules,
    creationTrends,
  };
}

/**
 * E. AI Usage Analytics
 */
async function getAiUsageAnalytics(query = {}) {
  const { period, format, start, end } = resolvePeriodBounds(query);
  const match = { createdAt: { $gte: start, $lte: end } };
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }

  const [aiCounts, kbAgg, trendsOverTime] = await Promise.all([
    Promise.all(
      AI_MODULES.map(async (m) => ({
        feature: m.key,
        count: await m.model.countDocuments(match),
      }))
    ),
    KnowledgeBase.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalDocuments: { $sum: 1 },
          totalChunks: { $sum: "$chunkCount" },
        },
      },
    ]),
    AIConversation.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: { format, date: "$createdAt", timezone: "UTC" },
          },
          conversations: { $sum: 1 },
        },
      },
      { $project: { _id: 0, date: "$_id", conversations: 1 } },
      { $sort: { date: 1 } },
    ]),
  ]);

  const totalsByFeature = {};
  for (const item of aiCounts) {
    totalsByFeature[item.feature] = item.count;
  }

  const kb = kbAgg[0] || {};
  return {
    period,
    startDateUtc: start.toISOString(),
    endDateUtc: end.toISOString(),
    totalsByFeature,
    knowledgeBaseStats: {
      totalDocuments: kb.totalDocuments || 0,
      totalChunks: kb.totalChunks || 0,
    },
    trendsOverTime,
  };
}

/**
 * F. Organization Adoption Comparison (paginated)
 */
async function getOrganizationAdoptionComparison(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortOrder = String(query.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;

  const orgMatch = {};
  if (query.organizationId) {
    orgMatch._id = assertValidObjectId(query.organizationId, "organizationId");
  }
  if (query.search && String(query.search).trim()) {
    orgMatch.name = new RegExp(escapeRegex(String(query.search).trim()), "i");
  }

  const [total, orgs] = await Promise.all([
    Organization.countDocuments(orgMatch),
    Organization.find(orgMatch)
      .select("_id name status createdAt")
      .sort({ createdAt: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const orgIds = orgs.map((o) => o._id);
  const [memberAgg, leadAgg, dealAgg, aiConvAgg] = await Promise.all([
    Membership.aggregate([
      { $match: { organization: { $in: orgIds }, status: { $ne: "removed" } } },
      { $group: { _id: "$organization", count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: { organization: { $in: orgIds } } },
      { $group: { _id: "$organization", count: { $sum: 1 } } },
    ]),
    Deal.aggregate([
      { $match: { organization: { $in: orgIds } } },
      { $group: { _id: "$organization", count: { $sum: 1 } } },
    ]),
    AIConversation.aggregate([
      { $match: { organization: { $in: orgIds } } },
      { $group: { _id: "$organization", count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (arr) =>
    new Map(arr.map((r) => [String(r._id), r.count]));
  const memberMap = toMap(memberAgg);
  const leadMap = toMap(leadAgg);
  const dealMap = toMap(dealAgg);
  const aiMap = toMap(aiConvAgg);

  const items = orgs.map((o) => {
    const idStr = String(o._id);
    return {
      organizationId: o._id,
      organizationName: o.name,
      status: o.status,
      registrationDate: o.createdAt,
      memberCount: memberMap.get(idStr) || 0,
      crmCounts: {
        leads: leadMap.get(idStr) || 0,
        deals: dealMap.get(idStr) || 0,
      },
      aiConversationCount: aiMap.get(idStr) || 0,
    };
  });

  return {
    organizations: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * G. Platform Engagement Trends
 */
async function getPlatformEngagementTrends(query = {}) {
  const { period, format, start, end } = resolvePeriodBounds(query);

  const [
    activeUsersOverTime,
    newMembershipsOverTime,
    crmRecordsCreatedOverTime,
    aiUsageOverTime,
    communicationEventsOverTime,
  ] = await Promise.all([
    SecurityEvent.aggregate([
      {
        $match: {
          eventType: "LOGIN",
          status: "SUCCESS",
          user: { $ne: null },
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format, date: "$createdAt", timezone: "UTC" },
          },
          uniqueUsers: { $addToSet: "$user" },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          activeUsers: { $size: "$uniqueUsers" },
        },
      },
      { $sort: { date: 1 } },
    ]),
    Membership.aggregate([
      { $match: { joinedAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: {
            $dateToString: { format, date: "$joinedAt", timezone: "UTC" },
          },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, date: "$_id", count: 1 } },
      { $sort: { date: 1 } },
    ]),
    Lead.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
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
    AIConversation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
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
    Email.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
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
    period,
    startDateUtc: start.toISOString(),
    endDateUtc: end.toISOString(),
    activeUsersOverTime,
    newMembershipsOverTime,
    crmRecordsCreatedOverTime,
    aiUsageOverTime,
    communicationEventsOverTime,
  };
}

module.exports = {
  getPlatformOverview,
  getUserGrowthAnalytics,
  getOrganizationGrowthAnalytics,
  getCrmAdoptionAnalytics,
  getAiUsageAnalytics,
  getOrganizationAdoptionComparison,
  getPlatformEngagementTrends,
};
