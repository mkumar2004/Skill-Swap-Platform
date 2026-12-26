const {
  getSecurityOverview,
  listSecurityEvents,
  getSecurityEventById,
  listAuditLogs,
  getAuditLogById,
  getSecurityTrends,
  PERIOD_DAYS,
} = require("../services/superAdminSecurity.service");

const handleOverview = async (req, res) => {
  try {
    const period = String(req.query.period || "30d").trim();
    if (!Object.prototype.hasOwnProperty.call(PERIOD_DAYS, period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Allowed values: 7d, 30d, 90d, 12m.",
      });
    }
    const data = await getSecurityOverview(period);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch security overview.",
    });
  }
};

const handleListEvents = async (req, res) => {
  try {
    const data = await listSecurityEvents(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch security events.",
    });
  }
};

const handleEventDetails = async (req, res) => {
  try {
    const data = await getSecurityEventById(req.params.eventId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch security event details.",
    });
  }
};

const handleListAuditLogs = async (req, res) => {
  try {
    const data = await listAuditLogs(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch audit logs.",
    });
  }
};

const handleAuditLogDetails = async (req, res) => {
  try {
    const data = await getAuditLogById(req.params.logId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch audit log details.",
    });
  }
};

const handleTrends = async (req, res) => {
  try {
    const period = String(req.query.period || "30d").trim();
    if (!Object.prototype.hasOwnProperty.call(PERIOD_DAYS, period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Allowed values: 7d, 30d, 90d, 12m.",
      });
    }
    const data = await getSecurityTrends(period);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch security trends.",
    });
  }
};

module.exports = {
  handleOverview,
  handleListEvents,
  handleEventDetails,
  handleListAuditLogs,
  handleAuditLogDetails,
  handleTrends,
};

