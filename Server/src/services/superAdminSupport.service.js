const mongoose = require("mongoose");
const SupportTicket = require("../model/Platform_Management/SupportTicket.model");

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"];
const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const TICKET_CATEGORIES = ["TECHNICAL", "BILLING", "ACCOUNT", "GENERAL"];

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ""));
}

function createError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function findTicketFilter(id) {
  return isValidObjectId(id) ? { _id: id } : { ticketId: String(id) };
}

async function listTickets(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.status) {
    const status = String(query.status).toUpperCase();
    if (!TICKET_STATUSES.includes(status)) {
      throw createError(`Invalid status. Allowed: ${TICKET_STATUSES.join(", ")}.`);
    }
    filter.status = status;
  }
  if (query.priority) {
    const priority = String(query.priority).toUpperCase();
    if (!TICKET_PRIORITIES.includes(priority)) {
      throw createError(`Invalid priority. Allowed: ${TICKET_PRIORITIES.join(", ")}.`);
    }
    filter.priority = priority;
  }
  if (query.category) {
    const category = String(query.category).toUpperCase();
    if (!TICKET_CATEGORIES.includes(category)) {
      throw createError(`Invalid category. Allowed: ${TICKET_CATEGORIES.join(", ")}.`);
    }
    filter.category = category;
  }
  if (query.assignedTo) {
    if (!isValidObjectId(query.assignedTo)) {
      throw createError("Invalid assignedTo user ID.");
    }
    filter.assignedTo = query.assignedTo;
  }
  if (query.organization) {
    if (!isValidObjectId(query.organization)) {
      throw createError("Invalid organization ID.");
    }
    filter.organization = query.organization;
  }
  if (query.search) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [{ ticketId: regex }, { subject: regex }, { description: regex }];
  }

  const [items, total] = await Promise.all([
    SupportTicket.find(filter)
      .populate("createdBy", "fullName email")
      .populate("organization", "name slug")
      .populate("assignedTo", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupportTicket.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getTicketById(id) {
  const ticket = await SupportTicket.findOne(findTicketFilter(id))
    .populate("createdBy", "fullName email accountType")
    .populate("organization", "name slug email")
    .populate("assignedTo", "fullName email")
    .populate("internalNotes.author", "fullName email")
    .lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function assignTicket(id, assignedTo) {
  if (!isValidObjectId(assignedTo)) {
    throw createError("Valid assignedTo user ID is required.");
  }
  const ticket = await SupportTicket.findOneAndUpdate(
    findTicketFilter(id),
    { $set: { assignedTo } },
    { returnDocument: "after" }
  )
    .populate("assignedTo", "fullName email")
    .lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function updateTicketStatus(id, statusInput) {
  const status = String(statusInput || "").toUpperCase();
  if (!TICKET_STATUSES.includes(status)) {
    throw createError(`Invalid status. Allowed: ${TICKET_STATUSES.join(", ")}.`);
  }
  const update = { status };
  if (status === "RESOLVED") update.resolvedAt = new Date();
  if (status === "CLOSED") update.closedAt = new Date();

  const ticket = await SupportTicket.findOneAndUpdate(
    findTicketFilter(id),
    { $set: update },
    { returnDocument: "after" }
  ).lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function updateTicketPriority(id, priorityInput) {
  const priority = String(priorityInput || "").toUpperCase();
  if (!TICKET_PRIORITIES.includes(priority)) {
    throw createError(`Invalid priority. Allowed: ${TICKET_PRIORITIES.join(", ")}.`);
  }
  const ticket = await SupportTicket.findOneAndUpdate(
    findTicketFilter(id),
    { $set: { priority } },
    { returnDocument: "after" }
  ).lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function addInternalNote(id, authorId, noteText) {
  const note = String(noteText || "").trim();
  if (!note) throw createError("Note text is required.");

  const ticket = await SupportTicket.findOneAndUpdate(
    findTicketFilter(id),
    {
      $push: {
        internalNotes: { author: authorId, note, createdAt: new Date() },
      },
    },
    { returnDocument: "after" }
  )
    .populate("internalNotes.author", "fullName email")
    .lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function resolveTicket(id, authorId, noteText) {
  const update = {
    $set: { status: "RESOLVED", resolvedAt: new Date() },
  };
  const note = String(noteText || "").trim();
  if (note) {
    update.$push = {
      internalNotes: { author: authorId, note, createdAt: new Date() },
    };
  }
  const ticket = await SupportTicket.findOneAndUpdate(
    findTicketFilter(id),
    update,
    { returnDocument: "after" }
  ).lean();
  if (!ticket) throw createError("Support ticket not found.", 404);
  return ticket;
}

async function getSupportStats() {
  const [total, byStatus, byPriority, byCategory] = await Promise.all([
    SupportTicket.countDocuments({}),
    SupportTicket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    SupportTicket.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
    SupportTicket.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);

  const statusMap = new Map(byStatus.map((r) => [r._id, r.count]));
  const priorityMap = new Map(byPriority.map((r) => [r._id, r.count]));
  const categoryMap = new Map(byCategory.map((r) => [r._id, r.count]));

  return {
    total,
    byStatus: TICKET_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    })),
    byPriority: TICKET_PRIORITIES.map((priority) => ({
      priority,
      count: priorityMap.get(priority) || 0,
    })),
    byCategory: TICKET_CATEGORIES.map((category) => ({
      category,
      count: categoryMap.get(category) || 0,
    })),
  };
}

module.exports = {
  listTickets,
  getTicketById,
  assignTicket,
  updateTicketStatus,
  updateTicketPriority,
  addInternalNote,
  resolveTicket,
  getSupportStats,
};

