const mongoose = require("mongoose");
const { User, Organization, Membership } = require("../model/auth");
const Subscription = require("../model/SaaS_Management/Subscription");
const {
  PaymentTransaction,
  PlatformAuditLog,
  SecurityEvent,
  ServiceHealthLog,
} = require("../model/Platform_Management");

const PERIOD_DAYS = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
};

function getPeriodRange(period = "30d") {
  const days = PERIOD_DAYS[period] || 30;
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return { period: PERIOD_DAYS[period] ? period : "30d", start, end };
}

async function getOverviewStats(period = "30d") {
  const { period: validPeriod, start, end } = getPeriodRange(period);
  const monthStart = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  const yearStart = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));

  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    newUsers,
    distinctMemberUsers,
    distinctOwnerUsers,
    totalOrgs,
    activeOrgs,
    inactiveOrgs,
    pendingVerificationOrgs,
    verifiedOrgs,
    rejectedOrgs,
    newOrgs,
    totalSubs,
    activeSubs,
    trialSubs,
    cancelledSubs,
    expiredSubs,
    subsByPlan,
    paymentStats,
    userGrowth,
    orgGrowth,
    revenueGrowth,
    recentUsers,
    recentOrgs,
    recentAdminLogs,
    recentSecurityEvents,
    latestHealthLogs,
  ] = await Promise.all([
    User.countDocuments({ deletedAt: null }),
    User.countDocuments({ deletedAt: null, isActive: true }),
    User.countDocuments({ deletedAt: null, isActive: false }),
    User.countDocuments({ deletedAt: null, createdAt: { $gte: start, $lte: end } }),
    Membership.distinct("user", { status: "active" }),
    Membership.aggregate([
      { $match: { status: "active" } },
      {
        $lookup: {
          from: "roles",
          localField: "role",
          foreignField: "_id",
          as: "roleDoc",
        },
      },
      { $unwind: "$roleDoc" },
      { $match: { "roleDoc.name": { $in: ["OWNER", "Owner"] } } },
      { $group: { _id: "$user" } },
      { $count: "count" },
    ]),
    Organization.countDocuments({}),
    Organization.countDocuments({ status: "active" }),
    Organization.countDocuments({ status: { $ne: "active" } }),
    Organization.countDocuments({ verificationStatus: "PENDING" }),
    Organization.countDocuments({ verificationStatus: "VERIFIED" }),
    Organization.countDocuments({ verificationStatus: "REJECTED" }),
    Organization.countDocuments({ createdAt: { $gte: start, $lte: end } }),
    Subscription.countDocuments({}),
    Subscription.countDocuments({ status: "active" }),
    Subscription.countDocuments({ status: "trialing" }),
    Subscription.countDocuments({ status: "cancelled" }),
    Subscription.countDocuments({ status: "expired" }),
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
      {
        $group: {
          _id: { $ifNull: ["$planDoc.name", "unknown"] },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, plan: "$_id", count: 1 } },
    ]),
    PaymentTransaction.aggregate([
      {
        $group: {
          _id: null,
          totalCount: { $sum: 1 },
          successfulPayments: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] },
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
          },
          refundedPayments: {
            $sum: { $cond: [{ $eq: ["$status", "REFUNDED"] }, 1, 0] },
          },
          totalRevenue: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, "$amount", 0] },
          },
          monthlyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "SUCCESS"] },
                    { $gte: ["$paidAt", monthStart] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          yearlyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "SUCCESS"] },
                    { $gte: ["$paidAt", yearStart] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]),
    User.aggregate([
      { $match: { deletedAt: null, createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", count: 1 } },
    ]),
    Organization.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", count: 1 } },
    ]),
    PaymentTransaction.aggregate([
      {
        $match: {
          status: "SUCCESS",
          paidAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", amount: 1 } },
    ]),
    User.find({ deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name createdAt")
      .lean(),
    Organization.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name verificationStatus createdAt")
      .lean(),
    PlatformAuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("action resourceType status createdAt")
      .lean(),
    SecurityEvent.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("eventType status createdAt")
      .lean(),
    ServiceHealthLog.aggregate([
      { $sort: { checkedAt: -1 } },
      {
        $group: {
          _id: "$serviceType",
          status: { $first: "$status" },
          checkedAt: { $first: "$checkedAt" },
        },
      },
    ]),
  ]);

  const orgOwnersCount = distinctOwnerUsers[0]?.count || 0;
  const totalMemberUsersCount = distinctMemberUsers.length;
  const individualUsersCount = Math.max(0, totalUsers - totalMemberUsersCount);
  const employeesCount = Math.max(0, totalMemberUsersCount - orgOwnersCount);

  const pay = paymentStats[0] || null;
  const hasPayments = Boolean(pay && pay.totalCount > 0);

  const healthMap = {};
  latestHealthLogs.forEach((h) => {
    healthMap[h._id] = h.status;
  });

  const dbConnected = mongoose.connection.readyState === 1;

  return {
    period: validPeriod,
    users: {
      total: totalUsers,
      individual: individualUsersCount,
      organizationOwners: orgOwnersCount,
      employees: employeesCount,
      active: activeUsers,
      inactive: inactiveUsers,
      newRegistrations: newUsers,
    },
    organizations: {
      total: totalOrgs,
      active: activeOrgs,
      inactive: inactiveOrgs,
      pendingVerification: pendingVerificationOrgs,
      verified: verifiedOrgs,
      rejected: rejectedOrgs,
      newRegistrations: newOrgs,
    },
    subscriptions: {
      total: totalSubs,
      active: activeSubs,
      trial: trialSubs,
      cancelled: cancelledSubs,
      expired: expiredSubs,
      byPlan: subsByPlan,
    },
    revenue: hasPayments
      ? {
          available: true,
          totalRevenue: pay.totalRevenue,
          monthlyRevenue: pay.monthlyRevenue,
          yearlyRevenue: pay.yearlyRevenue,
          successfulPayments: pay.successfulPayments,
          failedPayments: pay.failedPayments,
          refundedPayments: pay.refundedPayments,
        }
      : {
          available: false,
          message: "No payment transaction records available.",
        },
    growth: {
      userRegistrations: userGrowth,
      organizationRegistrations: orgGrowth,
      revenueGrowth: hasPayments ? revenueGrowth : [],
    },
    recentActivities: [
      ...recentUsers.map((u) => ({
        type: "USER_REGISTERED",
        title: `User registered: ${u.name}`,
        timestamp: u.createdAt,
      })),
      ...recentOrgs.map((o) => ({
        type: "ORGANIZATION_REGISTERED",
        title: `Organization registered: ${o.name}`,
        status: o.verificationStatus,
        timestamp: o.createdAt,
      })),
      ...recentAdminLogs.map((l) => ({
        type: "ADMIN_ACTION",
        title: `${l.action} (${l.resourceType})`,
        status: l.status,
        timestamp: l.createdAt,
      })),
      ...recentSecurityEvents.map((s) => ({
        type: "SECURITY_EVENT",
        title: s.eventType,
        status: s.status,
        timestamp: s.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 12),
    serviceHealth: {
      api: healthMap.API || "HEALTHY",
      database: dbConnected ? "HEALTHY" : healthMap.DATABASE || "UNAVAILABLE",
      email: healthMap.EMAIL || "UNAVAILABLE",
      storage: healthMap.STORAGE || "UNAVAILABLE",
      payment: healthMap.PAYMENT || "UNAVAILABLE",
    },
  };
}

module.exports = { getOverviewStats, getPeriodRange, PERIOD_DAYS };

