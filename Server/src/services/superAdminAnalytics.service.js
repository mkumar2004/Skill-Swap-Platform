const User = require("../model/auth/User.model");
const Organization = require("../model/auth/Organization.model");
const Membership = require("../model/auth/membership.model");
const Subscription = require("../model/SaaS_Management/Subscription");
const PlatformMetricSnapshot = require("../model/Platform_Management/PlatformMetricSnapshot.model");

const ALLOWED_PERIODS = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
};

function getPeriodRange(periodParam = "30d") {
  const key = String(periodParam || "30d").toLowerCase();
  const days = ALLOWED_PERIODS[key] || 30;
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return { period: ALLOWED_PERIODS[key] ? key : "30d", start, end, days };
}

function buildDateSeries(Model, start, end, extraMatch = {}) {
  return Model.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end }, ...extraMatch } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]).then((rows) => rows.map((r) => ({ date: r._id, count: r.count })));
}

async function getAnalyticsOverview(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);

  const [
    totalUsers,
    individualUsers,
    totalOrganizations,
    totalEmployees,
    activeUsers,
    activeSubscriptions,
    newUsers,
    newOrganizations,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ accountType: "INDIVIDUAL" }),
    Organization.countDocuments({}),
    Membership.distinct("user", { status: "active" }).then((ids) => ids.length),
    User.countDocuments({ isActive: true }),
    Subscription.countDocuments({ status: { $in: ["active", "trialing"] } }),
    User.countDocuments({ createdAt: { $gte: start, $lte: end } }),
    Organization.countDocuments({ createdAt: { $gte: start, $lte: end } }),
  ]);

  return {
    period,
    range: { start, end },
    totals: {
      totalUsers,
      individualUsers,
      totalOrganizations,
      totalEmployees,
      activeUsers,
      inactiveUsers: Math.max(0, totalUsers - activeUsers),
      activeSubscriptions,
    },
    growth: {
      newUsers,
      newOrganizations,
    },
  };
}

async function getUserGrowth(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);
  const series = await buildDateSeries(User, start, end);
  return { period, range: { start, end }, series };
}

async function getIndividualVsOrgGrowth(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);
  const [individual, organization] = await Promise.all([
    buildDateSeries(User, start, end, { accountType: "INDIVIDUAL" }),
    buildDateSeries(Organization, start, end),
  ]);
  return { period, range: { start, end }, individual, organization };
}

async function getOrganizationTrends(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);
  const series = await buildDateSeries(Organization, start, end);
  return { period, range: { start, end }, series };
}

async function getEmployeeGrowth(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);
  const series = await buildDateSeries(Membership, start, end);
  return { period, range: { start, end }, series };
}

async function getEngagementAnalytics(periodParam) {
  const { period, start, end } = getPeriodRange(periodParam);
  const [activeUsers, totalUsers, snapshots] = await Promise.all([
    User.countDocuments({ isActive: true }),
    User.countDocuments({}),
    PlatformMetricSnapshot.find({ periodStart: { $gte: start, $lte: end } })
      .sort({ periodStart: 1 })
      .lean(),
  ]);

  return {
    period,
    range: { start, end },
    activeUsers,
    inactiveUsers: Math.max(0, totalUsers - activeUsers),
    activeRate: totalUsers > 0 ? Number(((activeUsers / totalUsers) * 100).toFixed(2)) : 0,
    snapshots,
  };
}

async function getSubscriptionAnalytics() {
  const [byStatus, byInterval, byPlan] = await Promise.all([
    Subscription.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Subscription.aggregate([{ $group: { _id: "$billingInterval", count: { $sum: 1 } } }]),
    Subscription.aggregate([
      {
        $lookup: {
          from: "plans",
          localField: "plan",
          foreignField: "_id",
          as: "planDoc",
        },
      },
      { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
      { $group: { _id: "$planDoc.name", count: { $sum: 1 } } },
    ]),
  ]);

  return {
    byStatus: byStatus.map((r) => ({ status: r._id, count: r.count })),
    byInterval: byInterval.map((r) => ({ interval: r._id, count: r.count })),
    byPlan: byPlan.map((r) => ({ plan: r._id || "unknown", count: r.count })),
  };
}

async function getHistoricalSnapshots(query = {}) {
  const filter = {};
  if (query.period && ["DAILY", "WEEKLY", "MONTHLY"].includes(query.period.toUpperCase())) {
    filter.period = query.period.toUpperCase();
  }
  if (query.from || query.to) {
    filter.periodStart = {};
    if (query.from) {
      const d = new Date(query.from);
      if (!Number.isNaN(d.getTime())) filter.periodStart.$gte = d;
    }
    if (query.to) {
      const d = new Date(query.to);
      if (!Number.isNaN(d.getTime())) filter.periodStart.$lte = d;
    }
  }
  const limit = Math.min(365, Math.max(1, parseInt(query.limit, 10) || 90));
  return PlatformMetricSnapshot.find(filter)
    .sort({ periodStart: -1 })
    .limit(limit)
    .lean();
}

module.exports = {
  getAnalyticsOverview,
  getUserGrowth,
  getIndividualVsOrgGrowth,
  getOrganizationTrends,
  getEmployeeGrowth,
  getEngagementAnalytics,
  getSubscriptionAnalytics,
  getHistoricalSnapshots,
};

