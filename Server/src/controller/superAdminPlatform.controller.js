const service = require("../services/superAdminPlatform.service");

const wrap = (fn) => async (req, res) => {
  try {
    const data = await fn(req);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Operation failed.",
    });
  }
};

module.exports = {
  handleListEnquiries: wrap((req) => service.listEnquiries(req.query)),
  handleEnquiryDetails: wrap((req) => service.getEnquiryById(req.params.enquiryId)),
  handleEnquiriesOverview: wrap(() => service.getEnquiriesOverview()),
  handleEnquiriesTrends: wrap((req) => service.getEnquiriesTrends(req.query.period)),

  handleCreateAnnouncement: async (req, res) => {
    try {
      const data = await service.createAnnouncement({ body: req.body, actor: req.user });
      return res.status(201).json({ success: true, data });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },
  handleListAnnouncements: wrap((req) => service.listAnnouncements(req.query)),
  handleAnnouncementDetails: wrap((req) => service.getAnnouncementById(req.params.announcementId)),
  handleUpdateAnnouncement: wrap((req) =>
    service.updateAnnouncement({ id: req.params.announcementId, body: req.body, actor: req.user })
  ),
  handleUpdateAnnouncementStatus: wrap((req) =>
    service.updateAnnouncementStatus({ id: req.params.announcementId, status: req.body?.status, actor: req.user })
  ),

  handleCreateIncident: async (req, res) => {
    try {
      const data = await service.createIncident({ body: req.body, actor: req.user });
      return res.status(201).json({ success: true, data });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },
  handleListIncidents: wrap((req) => service.listIncidents(req.query)),
  handleIncidentDetails: wrap((req) => service.getIncidentById(req.params.incidentId)),
  handleUpdateIncident: wrap((req) =>
    service.updateIncident({ id: req.params.incidentId, body: req.body, actor: req.user })
  ),
  handleResolveIncident: wrap((req) =>
    service.resolveIncident({ id: req.params.incidentId, resolution: req.body?.resolution, actor: req.user })
  ),

  handleListNotifications: wrap((req) => service.listNotifications(req.query)),
  handleBroadcastNotification: async (req, res) => {
    try {
      const data = await service.broadcastNotification({ body: req.body, actor: req.user });
      return res.status(201).json({ success: true, data });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },
  handleNotificationsOverview: wrap(() => service.getNotificationsOverview()),

  handlePlatformOverview: wrap(() => service.getPlatformManagementOverview()),
};

