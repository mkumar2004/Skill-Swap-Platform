const billingService = require("../services/superAdminBilling.service");

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: err.message || "Internal server error",
  });
}

async function handleListPlans(req, res) {
  try {
    const data = await billingService.listPlans(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleGetPlan(req, res) {
  try {
    const data = await billingService.getPlanById(req.params.planId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleCreatePlan(req, res) {
  try {
    const data = await billingService.createPlan(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleUpdatePlan(req, res) {
  try {
    const data = await billingService.updatePlan(req.params.planId, req.body);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleUpdatePlanStatus(req, res) {
  try {
    const data = await billingService.setPlanStatus(
      req.params.planId,
      req.body?.isActive
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleListSubscriptions(req, res) {
  try {
    const data = await billingService.listSubscriptions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleGetSubscription(req, res) {
  try {
    const data = await billingService.getSubscriptionById(req.params.subscriptionId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleListTransactions(req, res) {
  try {
    const data = await billingService.listTransactions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleGetTransaction(req, res) {
  try {
    const data = await billingService.getTransactionById(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleRevenueOverview(req, res) {
  try {
    const data = await billingService.getRevenueOverview();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleRevenueTrends(req, res) {
  try {
    const data = await billingService.getMonthlyRevenueTrends(req.query.months);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handlePlanDistribution(req, res) {
  try {
    const data = await billingService.getPlanRevenueDistribution();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handlePaymentStats(req, res) {
  try {
    const data = await billingService.getPaymentStats();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  handleListPlans,
  handleGetPlan,
  handleCreatePlan,
  handleUpdatePlan,
  handleUpdatePlanStatus,
  handleListSubscriptions,
  handleGetSubscription,
  handleListTransactions,
  handleGetTransaction,
  handleRevenueOverview,
  handleRevenueTrends,
  handlePlanDistribution,
  handlePaymentStats,
};

