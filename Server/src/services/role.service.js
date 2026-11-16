const { Permission, Role } = require("../model/auth");
const { seedPermissions } = require("./permission.service");

async function createDefaultRolesForOrganization(organizationId, session = null) {
  // Ensure default permissions exist globally
  await seedPermissions(Permission, session);

  const allPermsQuery = Permission.find();
  if (session) allPermsQuery.session(session);
  const allPermissions = await allPermsQuery.exec();

  const getPermIds = (names) =>
    allPermissions
      .filter((p) => names.includes(p.name))
      .map((p) => p._id);

  // Admin has all permissions
  const adminPermIds = allPermissions.map((p) => p._id);

  // Manager: all except dangerous org delete/audit drops
  const managerPermNames = [
    "leads.create", "leads.read", "leads.update", "leads.delete", "leads.assign", "leads.export",
    "contacts.create", "contacts.read", "contacts.update", "contacts.delete", "contacts.export",
    "deals.create", "deals.read", "deals.update", "deals.delete", "deals.manage",
    "accounts.create", "accounts.read", "accounts.update", "accounts.delete",
    "tasks.create", "tasks.read", "tasks.update", "tasks.delete",
    "users.invite", "users.read",
    "departments.read",
    "roles.read",
    "reports.read", "reports.export",
  ];
  const managerPermIds = getPermIds(managerPermNames);

  // Sales Executive: core CRM operations
  const salesExecPermNames = [
    "leads.create", "leads.read", "leads.update", "leads.assign",
    "contacts.create", "contacts.read", "contacts.update",
    "deals.create", "deals.read", "deals.update",
    "accounts.create", "accounts.read",
    "tasks.create", "tasks.read", "tasks.update",
    "users.read",
    "reports.read",
  ];
  const salesExecPermIds = getPermIds(salesExecPermNames);

  // Employee: read and basic task/lead creation
  const employeePermNames = [
    "leads.read",
    "contacts.read",
    "deals.read",
    "accounts.read",
    "tasks.create", "tasks.read", "tasks.update",
    "users.read",
  ];
  const employeePermIds = getPermIds(employeePermNames);

  const defaultRoles = [
    {
      organization: organizationId,
      name: "Admin",
      description: "Organization Administrator with full access",
      permissions: adminPermIds,
      isSystemRole: true,
      isActive: true,
    },
    {
      organization: organizationId,
      name: "Manager",
      description: "Department or Team Manager",
      permissions: managerPermIds,
      isSystemRole: true,
      isActive: true,
    },
    {
      organization: organizationId,
      name: "Sales Executive",
      description: "Sales representative handling leads and deals",
      permissions: salesExecPermIds,
      isSystemRole: true,
      isActive: true,
    },
    {
      organization: organizationId,
      name: "Employee",
      description: "Standard organization team member",
      permissions: employeePermIds,
      isSystemRole: true,
      isActive: true,
    },
  ];

  const createdRoles = {};
  for (const roleDef of defaultRoles) {
    const existingRoleQuery = Role.findOne({
      organization: organizationId,
      name: roleDef.name,
    });
    if (session) existingRoleQuery.session(session);
    let role = await existingRoleQuery.exec();

    if (!role) {
      const doc = new Role(roleDef);
      if (session) {
        await doc.save({ session });
      } else {
        await doc.save();
      }
      role = doc;
    }
    createdRoles[roleDef.name] = role;
  }

  return createdRoles;
}

module.exports = {
  createDefaultRolesForOrganization,
};

