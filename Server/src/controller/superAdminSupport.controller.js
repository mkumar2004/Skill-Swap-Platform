const supportService = require("../services/superAdminSupport.service");

function handleError(res, err) {
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
}

async function handleStats(req, res) {
  try {
    const data = await supportService.getSupportStats();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleListTickets(req, res) {
  try {
    const data = await supportService.listTickets(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleGetTicket(req, res) {
  try {
    const data = await supportService.getTicketById(req.params.ticketId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleAssignTicket(req, res) {
  try {
    const data = await supportService.assignTicket(
      req.params.ticketId,
      req.body?.assignedTo
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleUpdateStatus(req, res) {
  try {
    const data = await supportService.updateTicketStatus(
      req.params.ticketId,
      req.body?.status
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleUpdatePriority(req, res) {
  try {
    const data = await supportService.updateTicketPriority(
      req.params.ticketId,
      req.body?.priority
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleAddNote(req, res) {
  try {
    const data = await supportService.addInternalNote(
      req.params.ticketId,
      req.userId,
      req.body?.note
    );
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

async function handleResolveTicket(req, res) {
  try {
    const data = await supportService.resolveTicket(
      req.params.ticketId,
      req.userId,
      req.body?.note
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  handleStats,
  handleListTickets,
  handleGetTicket,
  handleAssignTicket,
  handleUpdateStatus,
  handleUpdatePriority,
  handleAddNote,
  handleResolveTicket,
};

