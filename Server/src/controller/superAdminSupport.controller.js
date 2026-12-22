const {
  getSupportOverview,
  listTickets,
  getTicketDetails,
  createTicket,
  updateTicket,
  assignTicket,
  resolveTicket,
  closeTicket,
  getTicketActivity,
  getSupportTrends,
} = require("../services/superAdminSupport.service");

function extractActorMeta(req) {
  return {
    actorId: req.user?.userId || req.user?._id || req.user?.id,
    ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
    userAgent: req.headers["user-agent"] || "",
    requestId: req.headers["x-request-id"] || "",
  };
}

const getOverview = async (req, res) => {
  try {
    const data = await getSupportOverview(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSupport] getOverview error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch support overview.",
    });
  }
};

const getAllTickets = async (req, res) => {
  try {
    const data = await listTickets(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSupport] getAllTickets error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch support tickets.",
    });
  }
};

const getTicketById = async (req, res) => {
  try {
    const data = await getTicketDetails(req.params.ticketId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSupport] getTicketById error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch support ticket details.",
    });
  }
};

const create = async (req, res) => {
  try {
    const data = await createTicket(req.body, extractActorMeta(req));
    return res.status(201).json({
      success: true,
      message: "Support ticket created successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSupport] create error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create support ticket.",
    });
  }
};

const update = async (req, res) => {
  try {
    const data = await updateTicket(
      req.params.ticketId,
      req.body,
      extractActorMeta(req)
    );
    return res.status(200).json({
      success: true,
      message: "Support ticket updated successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSupport] update error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update support ticket.",
    });
  }
};

const assign = async (req, res) => {
  try {
    const { assignedTo } = req.body || {};
    const data = await assignTicket(
      req.params.ticketId,
      assignedTo,
      extractActorMeta(req)
    );
    return res.status(200).json({
      success: true,
      message: "Support ticket assigned successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSupport] assign error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to assign support ticket.",
    });
  }
};

const resolve = async (req, res) => {
  try {
    const { resolution } = req.body || {};
    const data = await resolveTicket(
      req.params.ticketId,
      resolution,
      extractActorMeta(req)
    );
    return res.status(200).json({
      success: true,
      message: "Support ticket resolved successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSupport] resolve error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to resolve support ticket.",
    });
  }
};

const close = async (req, res) => {
  try {
    const data = await closeTicket(req.params.ticketId, extractActorMeta(req));
    return res.status(200).json({
      success: true,
      message: "Support ticket closed successfully.",
      data,
    });
  } catch (error) {
    console.error("[SuperAdminSupport] close error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to close support ticket.",
    });
  }
};

const getActivity = async (req, res) => {
  try {
    const data = await getTicketActivity(req.params.ticketId, req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSupport] getActivity error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch support ticket activity.",
    });
  }
};

const getTrends = async (req, res) => {
  try {
    const data = await getSupportTrends(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminSupport] getTrends error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch support trends.",
    });
  }
};

module.exports = {
  getOverview,
  getAllTickets,
  getTicketById,
  create,
  update,
  assign,
  resolve,
  close,
  getActivity,
  getTrends,
};
