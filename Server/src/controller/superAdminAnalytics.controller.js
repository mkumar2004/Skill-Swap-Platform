const analyticsService = require("../services/superAdminAnalytics.service");

function handleError(res, err) {
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
}

async function handleOverview(req, res) {
  try {
    const data = await analyticsService.getAnalyticsOverview(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleUserGrowth(req, res) {
  try {
    const data = await analyticsService.getUserGrowth(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleIndividualVsOrg(req, res) {
  try {
    const data = await analyticsService.getIndividualVsOrgGrowth(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleOrganizationTrends(req, res) {
  try {
    const data = await analyticsService.getOrganizationTrends(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleEmployeeGrowth(req, res) {
  try {
    const data = await analyticsService.getEmployeeGrowth(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleEngagement(req, res) {
  try {
    const data = await analyticsService.getEngagementAnalytics(req.query.period);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleSubscriptions(req, res) {
  try {
    const data = await analyticsService.getSubscriptionAnalytics();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleHistorical(req, res) {
  try {
    const data = await analyticsService.getHistoricalSnapshots(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  handleOverview,
  handleUserGrowth,
  handleIndividualVsOrg,
  handleOrganizationTrends,
  handleEmployeeGrowth,
  handleEngagement,
  handleSubscriptions,
  handleHistorical,
};

