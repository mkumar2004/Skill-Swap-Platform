const {
  getSystemHealth,
  getDatabaseHealth,
  getServerMetrics,
  getApiPerformance,
  getErrorMonitoring,
  getServicesStatus,
  getSystemTrends,
} = require("../services/superAdminSystem.service");

const getHealth = async (req, res) => {
  try {
    const data = await getSystemHealth();
    return res.status(200).json({
      success: true,
      message: "System health fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getHealth error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch system health.",
    });
  }
};

const getDatabase = async (req, res) => {
  try {
    const data = await getDatabaseHealth();
    return res.status(200).json({
      success: true,
      message: "Database health fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getDatabase error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch database health.",
    });
  }
};

const getServer = async (req, res) => {
  try {
    const data = getServerMetrics();
    return res.status(200).json({
      success: true,
      message: "Server metrics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getServer error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch server metrics.",
    });
  }
};

const getPerformance = async (req, res) => {
  try {
    const data = getApiPerformance();
    return res.status(200).json({
      success: true,
      message: "API performance metrics fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getPerformance error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch API performance metrics.",
    });
  }
};

const getErrors = async (req, res) => {
  try {
    const data = getErrorMonitoring();
    return res.status(200).json({
      success: true,
      message: "Error monitoring data fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getErrors error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch error monitoring data.",
    });
  }
};

const getServices = async (req, res) => {
  try {
    const data = await getServicesStatus();
    return res.status(200).json({
      success: true,
      message: "Service monitoring data fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getServices error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch service status.",
    });
  }
};

const getTrends = async (req, res) => {
  try {
    const data = await getSystemTrends();
    return res.status(200).json({
      success: true,
      message: "System monitoring trends fetched successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSystem] getTrends error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch system trends.",
    });
  }
};

module.exports = {
  getHealth,
  getDatabase,
  getServer,
  getPerformance,
  getErrors,
  getServices,
  getTrends,
};
