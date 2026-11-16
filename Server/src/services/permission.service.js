const DEFAULT_PERMISSIONS = [
  // Leads
  { name: "leads.create", resource: "leads", action: "create", description: "Create leads" },
  { name: "leads.read", resource: "leads", action: "read", description: "View leads" },
  { name: "leads.update", resource: "leads", action: "update", description: "Edit leads" },
  { name: "leads.delete", resource: "leads", action: "delete", description: "Delete leads" },
  { name: "leads.assign", resource: "leads", action: "assign", description: "Assign leads" },
  { name: "leads.export", resource: "leads", action: "export", description: "Export leads" },

  // Contacts
  { name: "contacts.create", resource: "contacts", action: "create", description: "Create contacts" },
  { name: "contacts.read", resource: "contacts", action: "read", description: "View contacts" },
  { name: "contacts.update", resource: "contacts", action: "update", description: "Edit contacts" },
  { name: "contacts.delete", resource: "contacts", action: "delete", description: "Delete contacts" },
  { name: "contacts.export", resource: "contacts", action: "export", description: "Export contacts" },

  // Deals
  { name: "deals.create", resource: "deals", action: "create", description: "Create deals" },
  { name: "deals.read", resource: "deals", action: "read", description: "View deals" },
  { name: "deals.update", resource: "deals", action: "update", description: "Edit deals" },
  { name: "deals.delete", resource: "deals", action: "delete", description: "Delete deals" },
  { name: "deals.manage", resource: "deals", action: "manage", description: "Full deal pipeline management" },

  // Accounts
  { name: "accounts.create", resource: "accounts", action: "create", description: "Create accounts" },
  { name: "accounts.read", resource: "accounts", action: "read", description: "View accounts" },
  { name: "accounts.update", resource: "accounts", action: "update", description: "Edit accounts" },
  { name: "accounts.delete", resource: "accounts", action: "delete", description: "Delete accounts" },

  // Tasks & Activities
  { name: "tasks.create", resource: "tasks", action: "create", description: "Create tasks" },
  { name: "tasks.read", resource: "tasks", action: "read", description: "View tasks" },
  { name: "tasks.update", resource: "tasks", action: "update", description: "Edit tasks" },
  { name: "tasks.delete", resource: "tasks", action: "delete", description: "Delete tasks" },

  // Users & Team Management
  { name: "users.invite", resource: "users", action: "create", description: "Invite new team members" },
  { name: "users.read", resource: "users", action: "read", description: "View organization members" },
  { name: "users.manage", resource: "users", action: "manage", description: "Manage members, roles, and permissions" },

  // Departments
  { name: "departments.create", resource: "departments", action: "create", description: "Create departments" },
  { name: "departments.read", resource: "departments", action: "read", description: "View departments" },
  { name: "departments.update", resource: "departments", action: "update", description: "Edit departments" },
  { name: "departments.delete", resource: "departments", action: "delete", description: "Delete departments" },

  // Roles
  { name: "roles.read", resource: "roles", action: "read", description: "View organization roles" },
  { name: "roles.manage", resource: "roles", action: "manage", description: "Create and edit custom roles" },

  // Organization
  { name: "organization.update", resource: "organization", action: "update", description: "Update organization settings" },

  // Reports
  { name: "reports.read", resource: "reports", action: "read", description: "View reports and analytics" },
  { name: "reports.export", resource: "reports", action: "export", description: "Export reports" },
];

async function seedPermissions(PermissionModel, session = null) {
  const operations = DEFAULT_PERMISSIONS.map((perm) => ({
    updateOne: {
      filter: { name: perm.name },
      update: { $set: perm },
      upsert: true,
    },
  }));

  const options = session ? { session } : {};
  await PermissionModel.bulkWrite(operations, options);

  const query = PermissionModel.find();
  if (session) query.session(session);
  return await query.exec();
}

module.exports = {
  DEFAULT_PERMISSIONS,
  seedPermissions,
};

