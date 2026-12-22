const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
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
} = require("../controller/superAdminSupport.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/support/overview", getOverview);
router.get("/support/trends", getTrends);
router.get("/support/tickets", getAllTickets);
router.post("/support/tickets", create);
router.get("/support/tickets/:ticketId", getTicketById);
router.patch("/support/tickets/:ticketId", update);
router.patch("/support/tickets/:ticketId/assign", assign);
router.patch("/support/tickets/:ticketId/resolve", resolve);
router.patch("/support/tickets/:ticketId/close", close);
router.get("/support/tickets/:ticketId/activity", getActivity);

module.exports = router;
