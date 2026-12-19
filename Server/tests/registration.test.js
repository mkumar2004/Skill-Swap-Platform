const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildVerificationEmail,
} = require("../src/templates/verification-email.template");
const { sendVerificationEmail } = require("../src/services/email.service");
const registrationService = require("../src/services/registration.service");

test("buildVerificationEmail renders HTML, plain-text, and subject", () => {
  const result = buildVerificationEmail({
    fullName: "Alex Morgan",
    otp: "482910",
    expiresMinutes: 10,
    appName: "Kairo",
  });

  assert.equal(result.subject, "Your Kairo verification code");
  assert.ok(result.html.includes("Verify your email address"));
  assert.ok(result.html.includes("Hi Alex Morgan,"));
  assert.ok(result.html.includes("4"));
  assert.ok(result.html.includes("10 minutes"));
  assert.ok(result.text.includes("482910"));
  assert.ok(result.text.includes("10 minutes"));
});

test("sendVerificationEmail throws 503 when SMTP credentials are missing", async () => {
  const prevHost = process.env.SMTP_HOST;
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;
  const prevFrom = process.env.EMAIL_FROM;
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.EMAIL_FROM;

  await assert.rejects(
    () =>
      sendVerificationEmail({
        to: "alex@company.com",
        fullName: "Alex Morgan",
        otp: "123456",
      }),
    (err) => err.statusCode === 503
  );

  if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
  if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
  if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
  if (prevFrom !== undefined) process.env.EMAIL_FROM = prevFrom;
});

test("sendVerificationEmail sends HTML & plain-text email via mocked Nodemailer transporter", async () => {
  let capturedMail = null;
  const mockTransporter = {
    async sendMail(mailOptions) {
      capturedMail = mailOptions;
      return { messageId: "mock-smtp-id-1" };
    },
  };

  const res = await sendVerificationEmail(
    {
      to: "alex@company.com",
      fullName: "Alex Morgan",
      otp: "654321",
      expiresMinutes: 10,
    },
    mockTransporter
  );

  assert.equal(res.messageId, "mock-smtp-id-1");
  assert.equal(capturedMail.to, "alex@company.com");
  assert.equal(capturedMail.subject, "Your Kairo verification code");
  assert.ok(capturedMail.html.includes("Verify your email address"));
  assert.ok(capturedMail.text.includes("654321"));
});

test("sendVerificationEmail throws 502 on SMTP delivery failure", async () => {
  const failingTransporter = {
    async sendMail() {
      const err = new Error("Invalid login");
      err.code = "EAUTH";
      throw err;
    },
  };

  await assert.rejects(
    () =>
      sendVerificationEmail(
        {
          to: "alex@company.com",
          fullName: "Alex Morgan",
          otp: "654321",
        },
        failingTransporter
      ),
    (err) => err.statusCode === 502
  );
});

test("initiateRegistration rejects invalid email and weak password", async () => {
  await assert.rejects(
    () =>
      registrationService.initiateRegistration({
        fullName: "Alex Morgan",
        email: "not-an-email",
        password: "Password1",
        organizationName: "Acme Corp",
      }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    () =>
      registrationService.initiateRegistration({
        fullName: "Alex Morgan",
        email: "alex@company.com",
        password: "weak",
        organizationName: "Acme Corp",
      }),
    (err) => err.statusCode === 400
  );
});

test("verifyEmailOtp rejects malformed OTP", async () => {
  await assert.rejects(
    () =>
      registrationService.verifyEmailOtp({
        email: "alex@company.com",
        otp: "12ab",
      }),
    (err) => err.statusCode === 400
  );
});

test("initiateIndividualRegistration rejects invalid email and weak password", async () => {
  await assert.rejects(
    () =>
      registrationService.initiateIndividualRegistration({
        fullName: "Alex Morgan",
        email: "bad-email",
        password: "Password1",
      }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    () =>
      registrationService.initiateIndividualRegistration({
        fullName: "Alex Morgan",
        email: "alex@company.com",
        password: "short",
      }),
    (err) => err.statusCode === 400
  );
});

const { isAdminEmail } = require("../src/config/admin.config");
const { resolvePortalRouting } = require("../src/services/portal.service");

test("isAdminEmail trims, lowercases, and matches ADMIN_EMAILS", () => {
  const prev = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = " Admin1@Kairo.io , admin2@kairo.io ";

  assert.equal(isAdminEmail("admin1@kairo.io"), true);
  assert.equal(isAdminEmail("ADMIN2@KAIRO.IO "), true);
  assert.equal(isAdminEmail("user@kairo.io"), false);

  if (prev !== undefined) process.env.ADMIN_EMAILS = prev;
  else delete process.env.ADMIN_EMAILS;
});

const {
  getPeriodRange,
} = require("../src/services/superAdminOverview.service");
const {
  getOverview,
} = require("../src/controller/superAdminOverview.controller");

test("getPeriodRange supports 7d, 30d, 90d, and 12m", () => {
  assert.equal(getPeriodRange("7d").period, "7d");
  assert.equal(getPeriodRange("90d").period, "90d");
  assert.equal(getPeriodRange("12m").period, "12m");
  assert.equal(getPeriodRange("invalid").period, "30d");
});

test("getOverview controller rejects invalid period with 400", async () => {
  let statusCode = null;
  let body = null;
  const req = { query: { period: "999d" } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await getOverview(req, res);
  assert.equal(statusCode, 400);
  assert.equal(body.success, false);
});

test("registration rejects ADMIN_EMAILS with 403", async () => {
  const prev = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "superadmin@kairo.io";

  await assert.rejects(
    () =>
      registrationService.initiateRegistration({
        fullName: "Admin",
        email: "SuperAdmin@kairo.io",
        password: "Password1",
        organizationName: "Kairo",
      }),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      registrationService.initiateIndividualRegistration({
        fullName: "Admin",
        email: "superadmin@kairo.io",
        password: "Password1",
      }),
    (err) => err.statusCode === 403
  );

  if (prev !== undefined) process.env.ADMIN_EMAILS = prev;
  else delete process.env.ADMIN_EMAILS;
});

const {
  getPeriodRange,
} = require("../src/services/superAdminOverview.service");
const {
  getOverview,
} = require("../src/controller/superAdminOverview.controller");

test("getPeriodRange supports 7d, 30d, 90d, and 12m", () => {
  assert.equal(getPeriodRange("7d").period, "7d");
  assert.equal(getPeriodRange("90d").period, "90d");
  assert.equal(getPeriodRange("12m").period, "12m");
  assert.equal(getPeriodRange("invalid").period, "30d");
});

test("getOverview controller rejects invalid period with 400", async () => {
  let statusCode = null;
  let body = null;
  const req = { query: { period: "999d" } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await getOverview(req, res);
  assert.equal(statusCode, 400);
  assert.equal(body.success, false);
});

test("resolvePortalRouting routes Platform Admin, Individual, Owner, Admin, Employee, and Multi-Org", () => {
  const prev = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "boss@kairo.io";

  // 1. Platform Admin
  const adminRoute = resolvePortalRouting({
    user: { email: "boss@kairo.io" },
    memberships: [],
  });
  assert.equal(adminRoute.portal, "ADMIN");
  assert.equal(adminRoute.role, "PLATFORM_ADMIN");
  assert.equal(adminRoute.redirectTo, "/admin/dashboard");

  // 2. Individual
  const indRoute = resolvePortalRouting({
    user: { email: "ind@example.com" },
    memberships: [],
  });
  assert.equal(indRoute.portal, "INDIVIDUAL");
  assert.equal(indRoute.role, "INDIVIDUAL");
  assert.equal(indRoute.redirectTo, "/individual/dashboard");

  // 3. Organization Owner
  const ownerRoute = resolvePortalRouting({
    user: { email: "owner@acme.com" },
    memberships: [{ organization: { id: "o1" }, role: { name: "OWNER" }, status: "active" }],
  });
  assert.equal(ownerRoute.portal, "ORGANIZATION");
  assert.equal(ownerRoute.role, "OWNER");
  assert.equal(ownerRoute.redirectTo, "/organization/dashboard");

  // 4. Organization Admin
  const orgAdminRoute = resolvePortalRouting({
    user: { email: "admin@acme.com" },
    memberships: [{ organization: { id: "o1" }, role: { name: "Admin" }, status: "active" }],
  });
  assert.equal(orgAdminRoute.portal, "ORGANIZATION");
  assert.equal(orgAdminRoute.role, "ADMIN");
  assert.equal(orgAdminRoute.redirectTo, "/organization/dashboard");

  // 5. Employee
  const empRoute = resolvePortalRouting({
    user: { email: "emp@acme.com" },
    memberships: [{ organization: { id: "o1" }, role: { name: "Sales Executive" }, status: "active" }],
  });
  assert.equal(empRoute.portal, "INDIVIDUAL");
  assert.equal(empRoute.role, "EMPLOYEE");
  assert.equal(empRoute.redirectTo, "/individual/dashboard");

  // 6. Multi-Org selection
  const multiRoute = resolvePortalRouting({
    user: { email: "multi@acme.com" },
    memberships: [
      { organization: { id: "o1" }, role: { name: "OWNER" }, status: "active" },
      { organization: { id: "o2" }, role: { name: "Admin" }, status: "active" },
    ],
  });
  assert.equal(multiRoute.requiresOrganizationSelection, true);
  assert.equal(multiRoute.redirectTo, "/select-organization");

  if (prev !== undefined) process.env.ADMIN_EMAILS = prev;
  else delete process.env.ADMIN_EMAILS;
});

const {
  getPeriodRange,
} = require("../src/services/superAdminOverview.service");
const {
  getOverview,
} = require("../src/controller/superAdminOverview.controller");

test("getPeriodRange supports 7d, 30d, 90d, and 12m", () => {
  assert.equal(getPeriodRange("7d").period, "7d");
  assert.equal(getPeriodRange("90d").period, "90d");
  assert.equal(getPeriodRange("12m").period, "12m");
  assert.equal(getPeriodRange("invalid").period, "30d");
});

test("getOverview controller rejects invalid period with 400", async () => {
  let statusCode = null;
  let body = null;
  const req = { query: { period: "999d" } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await getOverview(req, res);
  assert.equal(statusCode, 400);
  assert.equal(body.success, false);
});

const {
  buildSuperAdminLoginOtpEmail,
} = require("../src/templates/superAdminLoginOtp.template");
const {
  sendSuperAdminLoginOtpEmail,
} = require("../src/services/email.service");

test("buildSuperAdminLoginOtpEmail renders dynamic OTP, 5-min expiry, and security warning", () => {
  const res = buildSuperAdminLoginOtpEmail({
    fullName: "Root Admin",
    otp: "918273",
    expiresMinutes: 5,
    appName: "Kairo CRM",
  });

  assert.equal(res.subject, "Super Admin Login Verification Code");
  assert.ok(res.html.includes("Hi Root Admin,"));
  assert.ok(res.html.includes("5 minutes"));
  assert.ok(res.html.includes("Do not share this verification code with anyone."));
  assert.ok(res.text.includes("918273"));
});

test("sendSuperAdminLoginOtpEmail rejects non-admin emails with 403", async () => {
  const prev = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "super@kairo.io";

  await assert.rejects(
    () =>
      sendSuperAdminLoginOtpEmail({
        to: "regular@kairo.io",
        fullName: "User",
        otp: "123456",
      }),
    (err) => err.statusCode === 403
  );

  if (prev !== undefined) process.env.ADMIN_EMAILS = prev;
  else delete process.env.ADMIN_EMAILS;
});

const {
  getPeriodRange,
} = require("../src/services/superAdminOverview.service");
const {
  getOverview,
} = require("../src/controller/superAdminOverview.controller");

test("getPeriodRange supports 7d, 30d, 90d, and 12m", () => {
  assert.equal(getPeriodRange("7d").period, "7d");
  assert.equal(getPeriodRange("90d").period, "90d");
  assert.equal(getPeriodRange("12m").period, "12m");
  assert.equal(getPeriodRange("invalid").period, "30d");
});

test("getOverview controller rejects invalid period with 400", async () => {
  let statusCode = null;
  let body = null;
  const req = { query: { period: "999d" } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await getOverview(req, res);
  assert.equal(statusCode, 400);
  assert.equal(body.success, false);
});
