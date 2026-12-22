const {
  getPlatformOverview,
  getUserGrowthAnalytics,
  getOrganizationGrowthAnalytics,
  getCrmAdoptionAnalytics,
  getAiUsageAnalytics,
  getOrganizationAdoptionComparison,
  getPlatformEngagementTrends,
} = require("../services/superAdminAnalytics.service");

const getOverview = async (req, res) => {
  try {
    const data = await getPlatformOverview();
    return res.status(200).json({
      success: true,
      message: "Platform analytics overview fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getOverview error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch platform analytics overview.",
    });
  }
};

const getUserGrowth = async (req, res) => {
  try {
    const data = await getUserGrowthAnalytics(req.query);
    return res.status(200).json({
      success: true,
      message: "User growth analytics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getUserGrowth error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch user growth analytics.",
    });
  }
};

const getOrganizationGrowth = async (req, res) => {
  try {
    const data = await getOrganizationGrowthAnalytics(req.query);
    return res.status(200).json({
      success: true,
      message: "Organization growth analytics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getOrganizationGrowth error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization growth analytics.",
    });
  }
};

const getCrmAdoption = async (req, res) => {
  try {
    const data = await getCrmAdoptionAnalytics(req.query);
    return res.status(200).json({
      success: true,
      message: "CRM adoption analytics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getCrmAdoption error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch CRM adoption analytics.",
    });
  }
};

const getAiUsage = async (req, res) => {
  try {
    const data = await getAiUsageAnalytics(req.query);
    return res.status(200).json({
      success: true,
      message: "AI usage analytics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getAiUsage error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch AI usage analytics.",
    });
  }
};

const getOrganizationAdoption = async (req, res) => {
  try {
    const data = await getOrganizationAdoptionComparison(req.query);
    return res.status(200).json({
      success: true,
      message: "Organization adoption comparison fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getOrganizationAdoption error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization adoption comparison.",
    });
  }
};

const getEngagement = async (req, res) => {
  try {
    const data = await getPlatformEngagementTrends(req.query);
    return res.status(200).json({
      success: true,
      message: "Platform engagement trends fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminAnalytics] getEngagement error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch platform engagement trends.",
    });
  }
};

module.exports = {
  getOverview,
  getUserGrowth,
  getOrganizationGrowth,
  getCrmAdoption,
  getAiUsage,
  getOrganizationAdoption,
  getEngagement,
};
