const {
  getCommunicationOverview,
  getEmailAnalytics,
  getConversationAnalytics,
  getMeetingAnalytics,
  getNotificationAnalytics,
  getEnquiryAnalytics,
  getCommunicationTrends,
  getOrganizationCommunicationStats,
} = require("../services/superAdminCommunications.service");

const getOverview = async (req, res) => {
  try {
    const data = await getCommunicationOverview();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getOverview error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch communication overview.",
    });
  }
};

const getEmails = async (req, res) => {
  try {
    const data = await getEmailAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getEmails error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch email analytics.",
    });
  }
};

const getConversations = async (req, res) => {
  try {
    const data = await getConversationAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getConversations error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch conversation analytics.",
    });
  }
};

const getMeetings = async (req, res) => {
  try {
    const data = await getMeetingAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getMeetings error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch meeting analytics.",
    });
  }
};

const getNotifications = async (req, res) => {
  try {
    const data = await getNotificationAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getNotifications error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch notification analytics.",
    });
  }
};

const getEnquiries = async (req, res) => {
  try {
    const data = await getEnquiryAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getEnquiries error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch enquiry analytics.",
    });
  }
};

const getTrends = async (req, res) => {
  try {
    const data = await getCommunicationTrends(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminCommunications] getTrends error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch communication trends.",
    });
  }
};

const getOrganizationStats = async (req, res) => {
  try {
    const data = await getOrganizationCommunicationStats(
      req.params.organizationId,
      req.query
    );
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(
      "[SuperAdminCommunications] getOrganizationStats error:",
      error.message
    );
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization communication statistics.",
    });
  }
};

module.exports = {
  getOverview,
  getEmails,
  getConversations,
  getMeetings,
  getNotifications,
  getEnquiries,
  getTrends,
  getOrganizationStats,
};
