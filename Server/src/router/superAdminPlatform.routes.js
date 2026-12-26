const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const ctrl = require("../controller/superAdminPlatform.controller");

router.use(authenticate, requirePlatformAdmin);

// Overview
router.get("/platform-management/overview", ctrl.handlePlatformOverview);

// Cross-Organization Enquiries
router.get("/enquiries/overview", ctrl.handleEnquiriesOverview);
router.get("/enquiries/trends", ctrl.handleEnquiriesTrends);
router.get("/enquiries", ctrl.handleListEnquiries);
router.get("/enquiries/:enquiryId", ctrl.handleEnquiryDetails);

// Announcements
router.post("/announcements", ctrl.handleCreateAnnouncement);
router.get("/announcements", ctrl.handleListAnnouncements);
router.get("/announcements/:announcementId", ctrl.handleAnnouncementDetails);
router.patch("/announcements/:announcementId", ctrl.handleUpdateAnnouncement);
router.patch("/announcements/:announcementId/status", ctrl.handleUpdateAnnouncementStatus);

// Incidents
router.post("/incidents", ctrl.handleCreateIncident);
router.get("/incidents", ctrl.handleListIncidents);
router.get("/incidents/:incidentId", ctrl.handleIncidentDetails);
router.patch("/incidents/:incidentId", ctrl.handleUpdateIncident);
router.patch("/incidents/:incidentId/resolve", ctrl.handleResolveIncident);

// Notifications
router.get("/notifications/overview", ctrl.handleNotificationsOverview);
router.get("/notifications", ctrl.handleListNotifications);
router.post("/notifications/broadcast", ctrl.handleBroadcastNotification);

module.exports = router;

