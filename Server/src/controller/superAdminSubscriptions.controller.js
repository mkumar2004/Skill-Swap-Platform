const {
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
} = require("../services/superAdminSubscriptions.service");

const getOverview = async (req, res) => {
  try {
    const data = await getSubscriptionOverview();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getOverview error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch subscription overview.",
    });
  }
};

const getAllSubscriptions = async (req, res) => {
  try {
    const data = await listSubscriptions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getAllSubscriptions error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch subscriptions.",
    });
  }
};

const getSubscriptionById = async (req, res) => {
  try {
    const data = await getSubscriptionDetails(req.params.subscriptionId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getSubscriptionById error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch subscription details.",
    });
  }
};

const getAllPlans = async (req, res) => {
  try {
    const data = await listPlans();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getAllPlans error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch plans.",
    });
  }
};

const getPlanDetails = async (req, res) => {
  try {
    const data = await getPlanById(req.params.planId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getPlanDetails error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch plan details.",
    });
  }
};

const getRevenue = async (req, res) => {
  try {
    const data = await getRevenueOverview();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getRevenue error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch revenue overview.",
    });
  }
};

const getTransactions = async (req, res) => {
  try {
    const data = await listPaymentTransactions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getTransactions error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch payment transactions.",
    });
  }
};

const getUsage = async (req, res) => {
  try {
    const data = await getUsageAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getUsage error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch usage analytics.",
    });
  }
};

const getTrends = async (req, res) => {
  try {
    const data = await getSubscriptionTrends(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getTrends error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch subscription trends.",
    });
  }
};

const getExpiring = async (req, res) => {
  try {
    const data = await getExpiringSubscriptions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSubscriptions] getExpiring error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch expiring subscriptions.",
    });
  }
};

module.exports = {
  getOverview,
  getAllSubscriptions,
  getSubscriptionById,
  getAllPlans,
  getPlanDetails,
  getRevenue,
  getTransactions,
  getUsage,
  getTrends,
  getExpiring,
};
