const {
  getSystemHealth,
  getDatabaseHealth,
  getServerMetrics,
  getApiPerformance,
  getSystemErrors,
  getExternalServicesHealth,
  getSystemTrends,
  PERIOD_DAYS,
} = require("../services/superAdminSystem.service");

const handleHealth = async (req, res) => {
  try {
    const data = await getSystemHealth();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch system health.",
    });
  }
};

const handleDatabase = async (req, res) => {
  try {
    const data = await getDatabaseHealth();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch database health.",
    });
  }
};

const handleServer = async (req, res) => {
  try {
    const data = getServerMetrics();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch server metrics.",
    });
  }
};

const handleApiPerformance = async (req, res) => {
  try {
    const data = await getApiPerformance();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch API performance.",
    });
  }
};

const handleErrors = async (req, res) => {
  try {
    const data = await getSystemErrors(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch system errors.",
    });
  }
};

const handleServices = async (req, res) => {
  try {
    const data = await getExternalServicesHealth();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch external services health.",
    });
  }
};

const handleTrends = async (req, res) => {
  try {
    const period = String(req.query.period || "30d").trim();
    if (!Object.prototype.hasOwnProperty.call(PERIOD_DAYS, period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Allowed values: 7d, 30d, 90d.",
      });
    }
    const data = await getSystemTrends(period);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch system trends.",
    });
  }
};

module.exports = {
  handleHealth,
  handleDatabase,
  handleServer,
  handleApiPerformance,
  handleErrors,
  handleServices,
  handleTrends,
};

