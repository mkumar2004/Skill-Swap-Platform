const {
  listOrganizations,
  getOrganizationById,
  updateOrganizationStatus,
  getOrganizationVerification,
  reviewOrganizationVerification,
  listOrganizationMembers,
  getOrganizationSubscription,
  getOrganizationActivity,
} = require("../services/superAdminOrganizations.service");

const getAllOrganizations = async (req, res) => {
  try {
    const data = await listOrganizations(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] listOrganizations error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organizations.",
    });
  }
};

const getOrganizationDetails = async (req, res) => {
  try {
    const data = await getOrganizationById(req.params.organizationId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] getOrganizationDetails error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization details.",
    });
  }
};

const changeOrganizationStatus = async (req, res) => {
  try {
    const { status, reason } = req.body || {};
    const data = await updateOrganizationStatus({
      organizationId: req.params.organizationId,
      status,
      reason,
      actor: req.user,
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
      userAgent: req.headers["user-agent"] || "",
      requestId: req.headers["x-request-id"] || "",
    });
    return res.status(200).json({
      success: true,
      message: `Organization status updated to ${data.status}.`,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminOrgs] changeOrganizationStatus error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update organization status.",
    });
  }
};

const getVerification = async (req, res) => {
  try {
    const data = await getOrganizationVerification(req.params.organizationId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] getVerification error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization verification.",
    });
  }
};

const updateVerification = async (req, res) => {
  try {
    const { status, rejectionReason, reviewNotes } = req.body || {};
    const data = await reviewOrganizationVerification({
      organizationId: req.params.organizationId,
      status,
      rejectionReason,
      reviewNotes,
      actor: req.user,
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
      userAgent: req.headers["user-agent"] || "",
      requestId: req.headers["x-request-id"] || "",
    });
    return res.status(200).json({
      success: true,
      message: `Organization verification updated to ${data.verificationStatus}.`,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminOrgs] updateVerification error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update organization verification.",
    });
  }
};

const getMembers = async (req, res) => {
  try {
    const data = await listOrganizationMembers({
      organizationId: req.params.organizationId,
      query: req.query,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] getMembers error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization members.",
    });
  }
};

const getSubscription = async (req, res) => {
  try {
    const data = await getOrganizationSubscription(req.params.organizationId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] getSubscription error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization subscription.",
    });
  }
};

const getActivity = async (req, res) => {
  try {
    const data = await getOrganizationActivity({
      organizationId: req.params.organizationId,
      query: req.query,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminOrgs] getActivity error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch organization activity.",
    });
  }
};

module.exports = {
  getAllOrganizations,
  getOrganizationDetails,
  changeOrganizationStatus,
  getVerification,
  updateVerification,
  getMembers,
  getSubscription,
  getActivity,
};

