const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const ctrl = require("../controller/superAdminSupport.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/support/stats", ctrl.handleStats);
router.get("/support/tickets", ctrl.handleListTickets);
router.get("/support/tickets/:ticketId", ctrl.handleGetTicket);
router.patch("/support/tickets/:ticketId/assign", ctrl.handleAssignTicket);
router.patch("/support/tickets/:ticketId/status", ctrl.handleUpdateStatus);
router.patch("/support/tickets/:ticketId/priority", ctrl.handleUpdatePriority);
router.post("/support/tickets/:ticketId/notes", ctrl.handleAddNote);
router.patch("/support/tickets/:ticketId/resolve", ctrl.handleResolveTicket);

module.exports = router;

