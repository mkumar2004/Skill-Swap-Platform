const { isAdminEmail } = require("../Config/admin.config");

/**
 * Resolves the authoritative portal, role, and redirect target on the backend.
 */
function resolvePortalRouting({
  user,
  memberships = [],
  selectedOrganizationId = null,
}) {
  if (user && isAdminEmail(user.email)) {
    return {
      accountType: "PLATFORM_ADMIN",
      role: "PLATFORM_ADMIN",
      portal: "ADMIN",
      redirectTo: "/admin/dashboard",
      organization: null,
      requiresOrganizationSelection: false,
      availableMemberships: [],
    };
  }

  const activeMemberships = (memberships || []).filter(
    (m) => !m.status || m.status === "active"
  );

  if (activeMemberships.length === 0) {
    return {
      accountType: "INDIVIDUAL",
      role: "INDIVIDUAL",
      portal: "INDIVIDUAL",
      redirectTo: "/individual/dashboard",
      organization: null,
      requiresOrganizationSelection: false,
      availableMemberships: [],
    };
  }

  let activeMembership = null;
  if (selectedOrganizationId) {
    activeMembership = activeMemberships.find(
      (m) =>
        String(m.organization?._id || m.organization?.id || m.organization) ===
        String(selectedOrganizationId)
    );
    if (!activeMembership) {
      const err = new Error("Invalid organization selection");
      err.statusCode = 403;
      throw err;
    }
  } else if (activeMemberships.length > 1) {
    return {
      accountType: "ORGANIZATION",
      role: null,
      portal: "SELECT_ORGANIZATION",
      redirectTo: "/select-organization",
      organization: null,
      requiresOrganizationSelection: true,
      availableMemberships: activeMemberships,
    };
  } else {
    activeMembership = activeMemberships[0];
  }

  const rawRole = String(
    activeMembership.role?.name || activeMembership.role || "EMPLOYEE"
  ).toUpperCase();

  let role = "EMPLOYEE";
  let portal = "INDIVIDUAL";
  let redirectTo = "/individual/dashboard";

  if (rawRole === "OWNER") {
    role = "OWNER";
    portal = "ORGANIZATION";
    redirectTo = "/organization/dashboard";
  } else if (rawRole === "ADMIN") {
    role = "ADMIN";
    portal = "ORGANIZATION";
    redirectTo = "/organization/dashboard";
  }

  return {
    accountType: "ORGANIZATION",
    role,
    portal,
    redirectTo,
    organization: activeMembership.organization || null,
    requiresOrganizationSelection: false,
    availableMemberships: activeMemberships,
  };
}

module.exports = { resolvePortalRouting };

