const mongoose = require("mongoose");
const Plan = require("../model/SaaS_Management/Plans");
const Subscription = require("../model/SaaS_Management/Subscription");
const Usage = require("../model/SaaS_Management/Usage");
const { PaymentTransaction } = require("../model/Platform_Management");

const ALLOWED_SUB_STATUSES = [
  "trialing",
  "active",
  "past_due",
  "cancelled",
  "expired",
  "incomplete",
];
const ALLOWED_BILLING_INTERVALS = ["monthly", "yearly"];
const ALLOWED_TX_STATUSES = ["PENDING", "SUCCESS", "FAILED", "REFUNDED"];
const ALLOWED_SUB_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  expiring_soon: { currentPeriodEnd: 1, createdAt: -1 },
  highest_amount: { "planDoc.price.amount": -1, createdAt: -1 },
};
const ALLOWED_TX_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  amount_desc: { amount: -1, createdAt: -1 },
  amount_asc: { amount: 1, createdAt: -1 },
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

function assertValidObjectId(id, label = "id") {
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

/**
 * Platform-level subscription overview: counts, plan distribution, and trends.
 */
async function getSubscriptionOverview() {
  const [statusAgg, planDistAgg, newTrends, cancelTrends] = await Promise.all([
    Subscription.aggregate([
      {
        $group: {
          _id: null,
          totalSubscriptions: { $sum: 1 },
          activeSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          trialSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "trialing"] }, 1, 0] },
          },
          cancelledSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
          },
          expiredSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
          },
          pendingSubscriptions: {
            $sum: {
              $cond: [{ $in: ["$status", ["incomplete", "past_due"]] }, 1, 0],
            },
          },
        },
      },
    ]),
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
          _id: "$plan",
          planName: { $first: "$planDoc.name" },
          priceAmount: { $first: "$planDoc.price.amount" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          planId: "$_id",
          planName: { $ifNull: ["$planName", "unknown"] },
          priceAmount: { $ifNull: ["$priceAmount", 0] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Subscription.aggregate([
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
    Subscription.aggregate([
      { $match: { cancelledAt: { $ne: null } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$cancelledAt",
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

  const s = statusAgg[0] || {};
  let freePlanSubscriptions = 0;
  let paidPlanSubscriptions = 0;
  let enterpriseSubscriptions = 0;

  for (const p of planDistAgg) {
    if (p.planName === "free" || p.priceAmount === 0) {
      freePlanSubscriptions += p.count;
    } else {
      paidPlanSubscriptions += p.count;
    }
    if (p.planName === "enterprise") {
      enterpriseSubscriptions += p.count;
    }
  }

  return {
    statistics: {
      totalSubscriptions: s.totalSubscriptions || 0,
      activeSubscriptions: s.activeSubscriptions || 0,
      trialSubscriptions: s.trialSubscriptions || 0,
      cancelledSubscriptions: s.cancelledSubscriptions || 0,
      expiredSubscriptions: s.expiredSubscriptions || 0,
      pendingSubscriptions: s.pendingSubscriptions || 0,
    },
    planDistribution: {
      byPlan: planDistAgg,
      freePlanSubscriptions,
      paidPlanSubscriptions,
      enterpriseSubscriptions,
    },
    trends: {
      newSubscriptionsOverTime: newTrends,
      cancellationsOverTime: cancelTrends,
      growthOverTime: newTrends,
    },
  };
}

/**
 * Paginated subscription listing with search, filters, and sorting.
 * Excludes providerCustomerId and providerSubscriptionId.
 */
async function listSubscriptions(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_SUB_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed: newest, oldest, expiring_soon, highest_amount.",
      400
    );
  }

  const match = {};
  if (query.status) {
    const st = String(query.status).trim().toLowerCase();
    if (!ALLOWED_SUB_STATUSES.includes(st)) {
      throw createHttpError(
        `Invalid status. Allowed: ${ALLOWED_SUB_STATUSES.join(", ")}.`,
        400
      );
    }
    match.status = st;
  }
  if (query.planId || query.plan) {
    match.plan = assertValidObjectId(query.planId || query.plan, "planId");
  }
  if (query.billingInterval) {
    const bi = String(query.billingInterval).trim().toLowerCase();
    if (!ALLOWED_BILLING_INTERVALS.includes(bi)) {
      throw createHttpError(
        `Invalid billingInterval. Allowed: ${ALLOWED_BILLING_INTERVALS.join(", ")}.`,
        400
      );
    }
    match.billingInterval = bi;
  }

  const createdFrom = parseDateParam(query.createdFrom, "createdFrom");
  const createdTo = parseDateParam(query.createdTo, "createdTo");
  if (createdFrom || createdTo) {
    match.createdAt = {};
    if (createdFrom) match.createdAt.$gte = createdFrom;
    if (createdTo) match.createdAt.$lte = createdTo;
  }

  const periodEndFrom = parseDateParam(query.periodEndFrom, "periodEndFrom");
  const periodEndTo = parseDateParam(query.periodEndTo, "periodEndTo");
  if (periodEndFrom || periodEndTo) {
    match.currentPeriodEnd = {};
    if (periodEndFrom) match.currentPeriodEnd.$gte = periodEndFrom;
    if (periodEndTo) match.currentPeriodEnd.$lte = periodEndTo;
  }

  const postLookupMatch = {};
  if (query.search && String(query.search).trim()) {
    const raw = String(query.search).trim();
    const regex = new RegExp(escapeRegex(raw), "i");
    const orClauses = [
      { "orgDoc.name": regex },
      { "orgDoc.email": regex },
      { "planDoc.name": regex },
    ];
    if (mongoose.Types.ObjectId.isValid(raw)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(raw) });
    }
    postLookupMatch.$or = orClauses;
  }

  const pipeline = [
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
      $lookup: {
        from: "plans",
        localField: "plan",
        foreignField: "_id",
        as: "planDoc",
      },
    },
    { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
    ...(Object.keys(postLookupMatch).length ? [{ $match: postLookupMatch }] : []),
    { $sort: sortStage },
    {
      $project: {
        _id: 0,
        subscriptionId: "$_id",
        organizationId: "$organization",
        organizationName: { $ifNull: ["$orgDoc.name", ""] },
        plan: {
          planId: "$planDoc._id",
          name: "$planDoc.name",
          price: "$planDoc.price",
          billingInterval: "$planDoc.billingInterval",
        },
        status: 1,
        billingInterval: 1,
        currentPeriodStart: 1,
        currentPeriodEnd: 1,
        trialEndsAt: 1,
        cancelAtPeriodEnd: 1,
        cancelledAt: 1,
        createdAt: 1,
      },
    },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      },
    },
  ];

  const [result] = await Subscription.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;

  return {
    subscriptions: result?.items || [],
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Detailed subscription view with organization, plan limits, and latest Usage.
 */
async function getSubscriptionDetails(subscriptionId) {
  const subId = assertValidObjectId(subscriptionId, "subscriptionId");

  const subscription = await Subscription.findById(subId)
    .select("-providerCustomerId -providerSubscriptionId")
    .populate("organization", "name slug email status verificationStatus")
    .populate("plan")
    .lean();

  if (!subscription) {
    throw createHttpError("Subscription not found.", 404);
  }

  let latestUsage = null;
  if (subscription.organization?._id) {
    latestUsage = await Usage.findOne({
      organization: subscription.organization._id,
    })
      .sort({ periodStart: -1 })
      .lean();
  }

  return {
    subscription: {
      subscriptionId: subscription._id,
      status: subscription.status,
      billingInterval: subscription.billingInterval,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      trialEndsAt: subscription.trialEndsAt,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      cancelledAt: subscription.cancelledAt,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    },
    organization: subscription.organization || null,
    plan: subscription.plan
      ? {
          planId: subscription.plan._id,
          name: subscription.plan.name,
          description: subscription.plan.description,
          price: subscription.plan.price,
          billingInterval: subscription.plan.billingInterval,
          limits: subscription.plan.limits || {},
          features: subscription.plan.features || [],
        }
      : null,
    usage: latestUsage
      ? {
          periodStart: latestUsage.periodStart,
          periodEnd: latestUsage.periodEnd,
          metrics: latestUsage.metrics || {},
        }
      : null,
  };
}

/**
 * Read-only list of all plans.
 */
async function listPlans() {
  const plans = await Plan.find({}).sort({ "price.amount": 1 }).lean();
  return {
    plans: plans.map((p) => ({
      planId: p._id,
      name: p.name,
      description: p.description,
      price: p.price,
      billingInterval: p.billingInterval,
      limits: p.limits,
      features: p.features,
      isActive: p.isActive,
      isPublic: p.isPublic,
    })),
  };
}

/**
 * Read-only plan details by planId.
 */
async function getPlanById(planId) {
  const id = assertValidObjectId(planId, "planId");
  const plan = await Plan.findById(id).lean();
  if (!plan) {
    throw createHttpError("Plan not found.", 404);
  }
  return {
    planId: plan._id,
    name: plan.name,
    description: plan.description,
    price: plan.price,
    billingInterval: plan.billingInterval,
    limits: plan.limits,
    features: plan.features,
    isActive: plan.isActive,
    isPublic: plan.isPublic,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  };
}

/**
 * Revenue analytics computed strictly from actual PaymentTransaction records.
 */
async function getRevenueOverview() {
  const now = new Date();
  const currentMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
  );
  const previousMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0)
  );
  const currentYearStart = new Date(
    Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0)
  );

  const [summaryAgg, byPlan, byBillingInterval, trendsOverTime] =
    await Promise.all([
      PaymentTransaction.aggregate([
        {
          $group: {
            _id: null,
            totalSuccessfulRevenue: {
              $sum: {
                $cond: [{ $eq: ["$status", "SUCCESS"] }, "$amount", 0],
              },
            },
            currentMonthRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$status", "SUCCESS"] },
                      {
                        $gte: [
                          { $ifNull: ["$paidAt", "$createdAt"] },
                          currentMonthStart,
                        ],
                      },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },
            previousMonthRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$status", "SUCCESS"] },
                      {
                        $gte: [
                          { $ifNull: ["$paidAt", "$createdAt"] },
                          previousMonthStart,
                        ],
                      },
                      {
                        $lt: [
                          { $ifNull: ["$paidAt", "$createdAt"] },
                          currentMonthStart,
                        ],
                      },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },
            currentYearRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$status", "SUCCESS"] },
                      {
                        $gte: [
                          { $ifNull: ["$paidAt", "$createdAt"] },
                          currentYearStart,
                        ],
                      },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },
            successfulPaymentCount: {
              $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] },
            },
            failedPaymentCount: {
              $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
            },
            refundedPaymentCount: {
              $sum: { $cond: [{ $eq: ["$status", "REFUNDED"] }, 1, 0] },
            },
          },
        },
      ]),
      PaymentTransaction.aggregate([
        { $match: { status: "SUCCESS", subscription: { $ne: null } } },
        {
          $lookup: {
            from: "subscriptions",
            localField: "subscription",
            foreignField: "_id",
            as: "subDoc",
          },
        },
        { $unwind: { path: "$subDoc", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "plans",
            localField: "subDoc.plan",
            foreignField: "_id",
            as: "planDoc",
          },
        },
        { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$planDoc._id",
            planName: { $first: "$planDoc.name" },
            revenue: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            planId: "$_id",
            planName: { $ifNull: ["$planName", "unknown"] },
            revenue: 1,
            count: 1,
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      PaymentTransaction.aggregate([
        { $match: { status: "SUCCESS", subscription: { $ne: null } } },
        {
          $lookup: {
            from: "subscriptions",
            localField: "subscription",
            foreignField: "_id",
            as: "subDoc",
          },
        },
        { $unwind: { path: "$subDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$subDoc.billingInterval",
            revenue: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            billingInterval: { $ifNull: ["$_id", "unknown"] },
            revenue: 1,
            count: 1,
          },
        },
      ]),
      PaymentTransaction.aggregate([
        { $match: { status: "SUCCESS" } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: { $ifNull: ["$paidAt", "$createdAt"] },
                timezone: "UTC",
              },
            },
            revenue: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, date: "$_id", revenue: 1, count: 1 } },
        { $sort: { date: 1 } },
      ]),
    ]);

  const s = summaryAgg[0] || {};
  return {
    totalSuccessfulRevenue: s.totalSuccessfulRevenue || 0,
    currentMonthRevenue: s.currentMonthRevenue || 0,
    previousMonthRevenue: s.previousMonthRevenue || 0,
    currentYearRevenue: s.currentYearRevenue || 0,
    successfulPaymentCount: s.successfulPaymentCount || 0,
    failedPaymentCount: s.failedPaymentCount || 0,
    refundedPaymentCount: s.refundedPaymentCount || 0,
    revenueByPlan: byPlan,
    revenueByBillingInterval: byBillingInterval,
    revenueTrendsOverTime: trendsOverTime,
  };
}

/**
 * Paginated payment transactions with safe metadata only.
 */
async function listPaymentTransactions(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_TX_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed: newest, oldest, amount_desc, amount_asc.",
      400
    );
  }

  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.status) {
    const st = String(query.status).trim().toUpperCase();
    if (!ALLOWED_TX_STATUSES.includes(st)) {
      throw createHttpError(
        `Invalid status. Allowed: ${ALLOWED_TX_STATUSES.join(", ")}.`,
        400
      );
    }
    match.status = st;
  }
  if (query.paymentProvider) {
    match.paymentProvider = String(query.paymentProvider).trim().toLowerCase();
  }
  if (query.search && String(query.search).trim()) {
    match.transactionId = new RegExp(
      escapeRegex(String(query.search).trim()),
      "i"
    );
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }

  const [total, txs] = await Promise.all([
    PaymentTransaction.countDocuments(match),
    PaymentTransaction.find(match)
      .select(
        "transactionId organization subscription amount currency paymentProvider status paidAt refundedAt createdAt"
      )
      .populate("organization", "name")
      .sort(sortStage)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    transactions: txs.map((t) => ({
      transactionId: t.transactionId,
      organizationId: t.organization?._id || t.organization || null,
      organizationName: t.organization?.name || "",
      subscriptionId: t.subscription || null,
      amount: t.amount,
      currency: t.currency,
      paymentProvider: t.paymentProvider,
      status: t.status,
      paymentDate: t.paidAt || t.createdAt,
      refundedAt: t.refundedAt || null,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Usage analytics against plan limits. Avoids division by zero.
 */
async function getUsageAnalytics(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate || endDate) {
    match.periodStart = {};
    if (startDate) match.periodStart.$gte = startDate;
    if (endDate) match.periodStart.$lte = endDate;
  }

  const planFilterId = query.planId
    ? assertValidObjectId(query.planId, "planId")
    : null;

  const pipeline = [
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
      $lookup: {
        from: "subscriptions",
        let: { orgId: "$organization" },
        pipeline: [
          { $match: { $expr: { $eq: ["$organization", "$$orgId"] } } },
          { $sort: { createdAt: -1 } },
          { $limit: 1 },
          {
            $lookup: {
              from: "plans",
              localField: "plan",
              foreignField: "_id",
              as: "planDoc",
            },
          },
          { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
        ],
        as: "subDoc",
      },
    },
    { $unwind: { path: "$subDoc", preserveNullAndEmptyArrays: true } },
    ...(planFilterId ? [{ $match: { "subDoc.planDoc._id": planFilterId } }] : []),
    { $sort: { periodStart: -1 } },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      },
    },
  ];

  const [result] = await Usage.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;

  const usage = (result?.items || []).map((u) => {
    const metrics = u.metrics || {};
    const limits = u.subDoc?.planDoc?.limits || {};
    const storageGBUsed = (metrics.storageBytes || 0) / (1024 * 1024 * 1024);

    return {
      organizationId: u.organization,
      organizationName: u.orgDoc?.name || "",
      currentPlan: u.subDoc?.planDoc?.name || null,
      periodStart: u.periodStart,
      periodEnd: u.periodEnd,
      metrics: {
        apiRequests: metrics.apiRequests || 0,
        aiRequests: metrics.aiRequests || 0,
        inputTokens: metrics.inputTokens || 0,
        outputTokens: metrics.outputTokens || 0,
        storageBytes: metrics.storageBytes || 0,
        activeUsers: metrics.activeUsers || 0,
      },
      usagePercentage: {
        aiRequests:
          limits.aiRequests > 0
            ? Math.round(((metrics.aiRequests || 0) / limits.aiRequests) * 10000) /
              100
            : null,
        users:
          limits.users > 0
            ? Math.round(((metrics.activeUsers || 0) / limits.users) * 10000) /
              100
            : null,
        storage:
          limits.storageGB > 0
            ? Math.round((storageGBUsed / limits.storageGB) * 10000) / 100
            : null,
      },
    };
  });

  return {
    usage,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Date-wise subscription and revenue trends using UTC boundaries.
 */
async function getSubscriptionTrends(query = {}) {
  const rangeKey = String(query.range || "30d").trim().toLowerCase();
  const { start, format } = getUtcRangeStart(rangeKey);

  const [subscriptions, revenue] = await Promise.all([
    Subscription.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: {
            $dateToString: { format, date: "$createdAt", timezone: "UTC" },
          },
          newSubscriptions: { $sum: 1 },
          activeSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          cancelledSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
          },
          expiredSubscriptions: {
            $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          newSubscriptions: 1,
          activeSubscriptions: 1,
          cancelledSubscriptions: 1,
          expiredSubscriptions: 1,
        },
      },
      { $sort: { date: 1 } },
    ]),
    PaymentTransaction.aggregate([
      {
        $match: {
          status: "SUCCESS",
          createdAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format,
              date: { $ifNull: ["$paidAt", "$createdAt"] },
              timezone: "UTC",
            },
          },
          successfulRevenue: { $sum: "$amount" },
        },
      },
      { $project: { _id: 0, date: "$_id", successfulRevenue: 1 } },
      { $sort: { date: 1 } },
    ]),
  ]);

  return {
    range: rangeKey,
    startDateUtc: start.toISOString(),
    subscriptions,
    revenue,
  };
}

/**
 * Subscriptions expiring within upcoming N days. Read-only.
 */
async function getExpiringSubscriptions(query = {}) {
  const days = parsePositiveInt(query.days, 30, { min: 1, max: 365 });
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const now = new Date();
  const horizon = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const match = {
    status: { $nin: ["cancelled", "expired"] },
    $or: [
      { currentPeriodEnd: { $gte: now, $lte: horizon } },
      { trialEndsAt: { $gte: now, $lte: horizon } },
    ],
  };

  if (query.planId || query.plan) {
    match.plan = assertValidObjectId(query.planId || query.plan, "planId");
  }

  const [total, subs] = await Promise.all([
    Subscription.countDocuments(match),
    Subscription.find(match)
      .select("organization plan currentPeriodEnd trialEndsAt status")
      .populate("organization", "name")
      .populate("plan", "name")
      .sort({ currentPeriodEnd: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    days,
    subscriptions: subs.map((s) => ({
      subscriptionId: s._id,
      organizationId: s.organization?._id || null,
      organizationName: s.organization?.name || "",
      planName: s.plan?.name || "",
      currentPeriodEnd: s.currentPeriodEnd,
      trialEndsAt: s.trialEndsAt,
      status: s.status,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

module.exports = {
  getSubscriptionOverview,
  listSubscriptions,
  getSubscriptionDetails,
  listPlans,
  getPlanById,
  getRevenueOverview,
  listPaymentTransactions,
  getUsageAnalytics,
  getSubscriptionTrends,
  getExpiringSubscriptions,
};
