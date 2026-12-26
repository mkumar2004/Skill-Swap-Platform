const mongoose = require("mongoose");
const Plan = require("../model/SaaS_Management/Plans");
const Subscription = require("../model/SaaS_Management/Subscription");
const PaymentTransaction = require("../model/Platform_Management/PaymentTransaction.model");

const PLAN_NAMES = ["free", "starter", "professional", "enterprise"];
const BILLING_INTERVALS = ["monthly", "yearly", "custom"];
const SUB_STATUSES = [
  "trialing",
  "active",
  "past_due",
  "cancelled",
  "expired",
  "incomplete",
];
const TXN_STATUSES = ["PENDING", "SUCCESS", "FAILED", "REFUNDED"];

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ""));
}

function createError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function parseDateRange(query, field) {
  const filter = {};
  if (query.from) {
    const d = new Date(query.from);
    if (Number.isNaN(d.getTime())) throw createError("Invalid 'from' date.");
    filter.$gte = d;
  }
  if (query.to) {
    const d = new Date(query.to);
    if (Number.isNaN(d.getTime())) throw createError("Invalid 'to' date.");
    filter.$lte = d;
  }
  return Object.keys(filter).length ? { [field]: filter } : {};
}

/* ---------------- Plans ---------------- */

async function listPlans(query = {}) {
  const filter = {};
  if (query.isActive === "true") filter.isActive = true;
  if (query.isActive === "false") filter.isActive = false;
  if (query.billingInterval && BILLING_INTERVALS.includes(query.billingInterval)) {
    filter.billingInterval = query.billingInterval;
  }

  const plans = await Plan.find(filter).sort({ "price.amount": 1, createdAt: 1 }).lean();
  const subCounts = await Subscription.aggregate([
    { $match: { status: { $in: ["active", "trialing"] } } },
    { $group: { _id: "$plan", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(subCounts.map((s) => [String(s._id), s.count]));

  return plans.map((p) => ({
    ...p,
    activeSubscribers: countMap.get(String(p._id)) || 0,
  }));
}

async function getPlanById(planId) {
  if (!isValidObjectId(planId)) throw createError("Invalid plan ID.", 400);
  const plan = await Plan.findById(planId).lean();
  if (!plan) throw createError("Plan not found.", 404);

  const activeSubscribers = await Subscription.countDocuments({
    plan: plan._id,
    status: { $in: ["active", "trialing"] },
  });

  return { ...plan, activeSubscribers };
}

async function createPlan(payload = {}) {
  const name = String(payload.name || "").trim().toLowerCase();
  if (!PLAN_NAMES.includes(name)) {
    throw createError(`Plan name must be one of: ${PLAN_NAMES.join(", ")}.`);
  }
  const existing = await Plan.findOne({ name }).lean();
  if (existing) throw createError(`Plan '${name}' already exists.`, 409);

  const amount = Number(payload.price?.amount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw createError("price.amount must be a non-negative number.");
  }

  const billingInterval = payload.billingInterval || "monthly";
  if (!BILLING_INTERVALS.includes(billingInterval)) {
    throw createError(`billingInterval must be one of: ${BILLING_INTERVALS.join(", ")}.`);
  }

  const doc = await Plan.create({
    name,
    description: typeof payload.description === "string" ? payload.description.trim() : "",
    price: {
      amount,
      currency: String(payload.price?.currency || "INR").trim().toUpperCase(),
    },
    billingInterval,
    limits: payload.limits || undefined,
    features: Array.isArray(payload.features)
      ? payload.features.map((f) => String(f).trim()).filter(Boolean)
      : [],
    isActive: typeof payload.isActive === "boolean" ? payload.isActive : true,
    isPublic: typeof payload.isPublic === "boolean" ? payload.isPublic : true,
  });

  return doc.toObject();
}

async function updatePlan(planId, payload = {}) {
  if (!isValidObjectId(planId)) throw createError("Invalid plan ID.", 400);
  const plan = await Plan.findById(planId);
  if (!plan) throw createError("Plan not found.", 404);

  if (typeof payload.description === "string") {
    plan.description = payload.description.trim();
  }
  if (payload.price) {
    if (payload.price.amount !== undefined) {
      const amount = Number(payload.price.amount);
      if (!Number.isFinite(amount) || amount < 0) {
        throw createError("price.amount must be a non-negative number.");
      }
      plan.price.amount = amount;
    }
    if (payload.price.currency) {
      plan.price.currency = String(payload.price.currency).trim().toUpperCase();
    }
  }
  if (payload.billingInterval !== undefined) {
    if (!BILLING_INTERVALS.includes(payload.billingInterval)) {
      throw createError(`billingInterval must be one of: ${BILLING_INTERVALS.join(", ")}.`);
    }
    plan.billingInterval = payload.billingInterval;
  }
  if (payload.limits && typeof payload.limits === "object") {
    plan.limits = { ...plan.limits.toObject?.(), ...plan.limits, ...payload.limits };
  }
  if (Array.isArray(payload.features)) {
    plan.features = payload.features.map((f) => String(f).trim()).filter(Boolean);
  }
  if (typeof payload.isPublic === "boolean") {
    plan.isPublic = payload.isPublic;
  }

  await plan.save();
  return plan.toObject();
}

async function setPlanStatus(planId, isActive) {
  if (!isValidObjectId(planId)) throw createError("Invalid plan ID.", 400);
  if (typeof isActive !== "boolean") {
    throw createError("isActive (boolean) is required.");
  }
  const plan = await Plan.findByIdAndUpdate(
    planId,
    { $set: { isActive } },
    { returnDocument: "after" }
  ).lean();
  if (!plan) throw createError("Plan not found.", 404);
  return plan;
}

/* ---------------- Subscriptions ---------------- */

async function listSubscriptions(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { ...parseDateRange(query, "createdAt") };

  if (query.status) {
    if (!SUB_STATUSES.includes(query.status)) {
      throw createError(`Invalid status. Allowed: ${SUB_STATUSES.join(", ")}.`);
    }
    filter.status = query.status;
  }
  if (query.plan) {
    if (!isValidObjectId(query.plan)) throw createError("Invalid plan ID filter.");
    filter.plan = query.plan;
  }
  if (query.organization) {
    if (!isValidObjectId(query.organization)) {
      throw createError("Invalid organization ID filter.");
    }
    filter.organization = query.organization;
  }
  if (query.subscriberType && ["INDIVIDUAL", "ORGANIZATION"].includes(query.subscriberType)) {
    filter.subscriberType = query.subscriberType;
  }

  const [items, total] = await Promise.all([
    Subscription.find(filter)
      .populate("plan", "name price billingInterval isActive")
      .populate("organization", "name slug email status")
      .populate("user", "fullName email accountType")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subscription.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getSubscriptionById(subscriptionId) {
  if (!isValidObjectId(subscriptionId)) {
    throw createError("Invalid subscription ID.", 400);
  }
  const sub = await Subscription.findById(subscriptionId)
    .populate("plan")
    .populate("organization", "name slug email status")
    .populate("user", "fullName email accountType")
    .lean();
  if (!sub) throw createError("Subscription not found.", 404);
  return sub;
}

/* ---------------- Payments & Transactions ---------------- */

async function listTransactions(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { ...parseDateRange(query, "createdAt") };

  if (query.status) {
    const status = String(query.status).toUpperCase();
    if (!TXN_STATUSES.includes(status)) {
      throw createError(`Invalid status. Allowed: ${TXN_STATUSES.join(", ")}.`);
    }
    filter.status = status;
  }
  if (query.paymentMethod) {
    filter.paymentMethod = new RegExp(String(query.paymentMethod).trim(), "i");
  }
  if (query.paymentProvider) {
    filter.paymentProvider = String(query.paymentProvider).trim();
  }
  if (query.organization) {
    if (!isValidObjectId(query.organization)) {
      throw createError("Invalid organization ID filter.");
    }
    filter.organization = query.organization;
  }

  const [items, total] = await Promise.all([
    PaymentTransaction.find(filter)
      .populate("organization", "name slug email")
      .populate("user", "fullName email")
      .populate("subscription", "status billingInterval plan")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PaymentTransaction.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getTransactionById(id) {
  const filter = isValidObjectId(id) ? { _id: id } : { transactionId: String(id) };
  const txn = await PaymentTransaction.findOne(filter)
    .populate("organization", "name slug email")
    .populate("user", "fullName email")
    .populate("subscription", "status billingInterval plan")
    .lean();
  if (!txn) throw createError("Payment transaction not found.", 404);
  return txn;
}

/* ---------------- Revenue Analytics ---------------- */

async function getRevenueOverview() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [totals, monthTotals, yearTotals, activeSubscriptions] = await Promise.all([
    PaymentTransaction.aggregate([
      { $match: { status: "SUCCESS" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    PaymentTransaction.aggregate([
      { $match: { status: "SUCCESS", paidAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    PaymentTransaction.aggregate([
      { $match: { status: "SUCCESS", paidAt: { $gte: startOfYear } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Subscription.countDocuments({ status: "active" }),
  ]);

  const totalRevenue = totals[0]?.total || 0;
  const totalSuccessfulPayments = totals[0]?.count || 0;

  return {
    totalRevenue,
    monthlyRevenue: monthTotals[0]?.total || 0,
    yearlyRevenue: yearTotals[0]?.total || 0,
    totalSuccessfulPayments,
    activeSubscriptions,
    source: totalSuccessfulPayments > 0 ? "payment_transactions" : "no_transactions_recorded",
  };
}

async function getMonthlyRevenueTrends(months = 12) {
  const count = Math.min(24, Math.max(1, parseInt(months, 10) || 12));
  const start = new Date();
  start.setMonth(start.getMonth() - (count - 1), 1);
  start.setHours(0, 0, 0, 0);

  const rows = await PaymentTransaction.aggregate([
    {
      $match: {
        status: "SUCCESS",
        createdAt: { $gte: start },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        revenue: { $sum: "$amount" },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  return rows.map((r) => ({
    period: `${r._id.year}-${String(r._id.month).padStart(2, "0")}`,
    revenue: r.revenue,
    transactions: r.transactions,
  }));
}

async function getPlanRevenueDistribution() {
  return PaymentTransaction.aggregate([
    { $match: { status: "SUCCESS", subscription: { $ne: null } } },
    {
      $lookup: {
        from: "subscriptions",
        localField: "subscription",
        foreignField: "_id",
        as: "sub",
      },
    },
    { $unwind: "$sub" },
    {
      $lookup: {
        from: "plans",
        localField: "sub.plan",
        foreignField: "_id",
        as: "plan",
      },
    },
    { $unwind: "$plan" },
    {
      $group: {
        _id: "$plan.name",
        revenue: { $sum: "$amount" },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
  ]);
}

async function getPaymentStats() {
  const rows = await PaymentTransaction.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
  ]);
  const map = new Map(rows.map((r) => [r._id, r]));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const successCount = map.get("SUCCESS")?.count || 0;

  return {
    totalTransactions: total,
    successRate: total > 0 ? Number(((successCount / total) * 100).toFixed(2)) : 0,
    byStatus: TXN_STATUSES.map((status) => ({
      status,
      count: map.get(status)?.count || 0,
      amount: map.get(status)?.amount || 0,
    })),
  };
}

module.exports = {
  listPlans,
  getPlanById,
  createPlan,
  updatePlan,
  setPlanStatus,
  listSubscriptions,
  getSubscriptionById,
  listTransactions,
  getTransactionById,
  getRevenueOverview,
  getMonthlyRevenueTrends,
  getPlanRevenueDistribution,
  getPaymentStats,
};

