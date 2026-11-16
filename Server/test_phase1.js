const assert = require("assert");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

// Import all models
const {
  User,
  Organization,
  Membership,
  Profile,
  Department,
  Role,
  Permission,
  Invitation,
} = require("./src/model/auth");

// Import services and middleware
const authService = require("./src/services/auth.service");
const { seedPermissions, DEFAULT_PERMISSIONS } = require("./src/services/permission.service");
const { createDefaultRolesForOrganization } = require("./src/services/role.service");
const { authenticate, requireOrganization, requirePermission } = require("./src/middleware/auth.middleware");

async function runTests() {
  console.log("=== Phase 1 In-Memory Unit Verification Suite ===");

  // 1. Check all 8 models are defined
  console.log("1. Checking Model Registrations...");
  assert.strictEqual(User.modelName, "User");
  assert.strictEqual(Organization.modelName, "Organization");
  assert.strictEqual(Membership.modelName, "Membership");
  assert.strictEqual(Profile.modelName, "Profile");
  assert.strictEqual(Department.modelName, "Department");
  assert.strictEqual(Role.modelName, "Role");
  assert.strictEqual(Permission.modelName, "Permission");
  assert.strictEqual(Invitation.modelName, "Invitation");
  console.log("   --> All 8 Mongoose models successfully registered.");

  // 2. Schema Validation Checks
  console.log("2. Checking User schema validation & methods...");
  const userValid = new User({
    name: "Manojkumar V",
    email: "manoj@gmail.com",
    passwordHash: await bcrypt.hash("securePassword123!", 10),
  });
  await userValid.validate();
  assert.strictEqual(userValid.email, "manoj@gmail.com");
  assert.strictEqual(userValid.name, "Manojkumar V");
  assert.strictEqual(userValid.isActive, true);
  assert.strictEqual(userValid.photo, "");
  assert.strictEqual(userValid.emailVerifiedAt, null);

  const isPasswordMatch = await userValid.comparePassword("securePassword123!");
  assert.strictEqual(isPasswordMatch, true);
  const isPasswordWrong = await userValid.comparePassword("wrongPassword");
  assert.strictEqual(isPasswordWrong, false);

  // User schema validation failure on invalid email
  const userInvalidEmail = new User({
    name: "Test",
    email: "not-an-email",
    passwordHash: "hash",
  });
  let validationError = null;
  try {
    await userInvalidEmail.validate();
  } catch (err) {
    validationError = err;
  }
  assert.ok(validationError, "Validation must fail for invalid email");
  console.log("   --> User model validation & password comparison passed.");

  // 3. Organization Schema Checks
  console.log("3. Checking Organization schema...");
  const org = new Organization({
    name: "ABC Technologies",
    slug: "abc-technologies",
    email: "contact@abctech.com",
  });
  await org.validate();
  assert.strictEqual(org.companySize, "1-10");
  assert.strictEqual(org.timezone, "Asia/Kolkata");
  assert.strictEqual(org.status, "active");
  console.log("   --> Organization model validation passed.");

  // 4. Membership Schema Checks
  console.log("4. Checking Membership schema...");
  const dummyUserId = new mongoose.Types.ObjectId();
  const dummyOrgId = new mongoose.Types.ObjectId();
  const dummyRoleId = new mongoose.Types.ObjectId();
  const dummyDeptId = new mongoose.Types.ObjectId();

  const membership = new Membership({
    user: dummyUserId,
    organization: dummyOrgId,
    role: dummyRoleId,
    department: dummyDeptId,
    jobTitle: "Senior Architect",
  });
  await membership.validate();
  assert.strictEqual(membership.status, "active");
  assert.ok(membership.joinedAt instanceof Date);
  console.log("   --> Membership model validation passed.");

  // 5. Department Schema Checks
  console.log("5. Checking Department schema...");
  const dummyMemberId = new mongoose.Types.ObjectId();
  const dept = new Department({
    organization: dummyOrgId,
    name: "Information Technology",
    manager: dummyMemberId,
  });
  await dept.validate();
  assert.strictEqual(dept.isActive, true);
  console.log("   --> Department model validation passed.");

  // 6. Role & Permission Schema Checks
  console.log("6. Checking Role & Permission schemas...");
  const dummyPermId = new mongoose.Types.ObjectId();
  const role = new Role({
    organization: dummyOrgId,
    name: "Admin",
    permissions: [dummyPermId],
    isSystemRole: true,
  });
  await role.validate();
  assert.strictEqual(role.isSystemRole, true);
  assert.strictEqual(role.isActive, true);

  const perm = new Permission({
    name: "leads.create",
    resource: "leads",
    action: "create",
    description: "Create new leads",
  });
  await perm.validate();
  console.log("   --> Role & Permission model validation passed.");

  // 7. Profile Schema Checks
  console.log("7. Checking Profile schema...");
  const profile = new Profile({
    user: dummyUserId,
    bio: "Passionate engineer and architect",
    location: { city: "Bengaluru", state: "Karnataka", country: "India" },
  });
  await profile.validate();
  assert.strictEqual(profile.language, "en");
  console.log("   --> Profile model validation passed.");

  // 8. Invitation Schema & Token Hash Checks
  console.log("8. Checking Invitation schema and cryptographic hashing...");
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = authService.hashToken(rawToken);

  const invite = new Invitation({
    organization: dummyOrgId,
    email: "colleague@example.com",
    invitedBy: dummyMemberId,
    role: dummyRoleId,
    tokenHash: tokenHash,
    expiresAt: new Date(Date.now() + 86400000),
  });
  await invite.validate();
  assert.strictEqual(invite.status, "pending");
  assert.strictEqual(invite.tokenHash, tokenHash);
  console.log("   --> Invitation model & token hash checks passed.");

  // 9. Middleware Unit Tests (requirePermission logic)
  console.log("9. Checking RBAC Middleware permission checking...");
  const reqMock = {
    membership: { _id: dummyMemberId },
    permissions: ["leads.create", "leads.read", "contacts.read"],
  };
  let nextCalled = false;
  const nextMock = () => {
    nextCalled = true;
  };
  const resMock = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  const checkPermMiddleware = requirePermission(["leads.create"]);
  checkPermMiddleware(reqMock, resMock, nextMock);
  assert.strictEqual(nextCalled, true, "requirePermission must allow access when user has permission");

  nextCalled = false;
  const checkDeniedMiddleware = requirePermission(["deals.delete"]);
  checkDeniedMiddleware(reqMock, resMock, nextMock);
  assert.strictEqual(nextCalled, false, "requirePermission must deny access when user lacks permission");
  assert.strictEqual(resMock.statusCode, 403, "Response status must be 403 Forbidden");
  console.log("   --> RBAC permission checks passed.");

  console.log("=== All Phase 1 Verification Checks Succeeded! ===");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

