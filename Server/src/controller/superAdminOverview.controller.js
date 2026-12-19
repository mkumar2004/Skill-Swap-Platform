const {
  getOverviewStats,
  PERIOD_DAYS,
} = require("../services/superAdminOverview.service");

const getOverview = async (req, res) => {
  try {
    const period = String(req.query.period || "30d").trim();
    if (!Object.prototype.hasOwnProperty.call(PERIOD_DAYS, period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Allowed values: 7d, 30d, 90d, 12m.",
      });
    }

    const data = await getOverviewStats(period);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminOverview] Error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to load Super Admin overview.",
    });
  }
};

module.exports = { getOverview };

