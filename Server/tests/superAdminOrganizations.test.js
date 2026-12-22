const test = require("node:test");
const assert = require("node:assert/strict");
const {
  listOrganizations,
  getOrganizationById,
  updateOrganizationStatus,
  getOrganizationVerification,
  reviewOrganizationVerification,
  listOrganizationMembers,
  getOrganizationSubscription,
  getOrganizationActivity,
  normalizeOrgStatusInput,
} = require("../src/services/superAdminOrganizations.service");
const {
  getAllOrganizations,
  getOrganizationDetails,
  changeOrganizationStatus,
  updateVerification,
} = require("../src/controller/superAdminOrganizations.controller");

function makeRes() {
  return {
    statusCode: null,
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
}

test("normalizeOrgStatusInput maps uppercase/lowercase statuses", () => {
  assert.equal(normalizeOrgStatusInput("ACTIVE"), "active");
  assert.equal(normalizeOrgStatusInput("suspended"), "suspended");
  assert.equal(normalizeOrgStatusInput("PENDING"), "pending");
  assert.equal(normalizeOrgStatusInput("UNKNOWN"), "");
});

test("listOrganizations rejects invalid pagination, sort, status, verificationStatus, and dates", async () => {
  await assert.rejects(() => listOrganizations({ page: 0 }), (e) => e.statusCode === 400);
  await assert.rejects(() => listOrganizations({ limit: 500 }), (e) => e.statusCode === 400);
  await assert.rejects(() => listOrganizations({ sort: "bad" }), (e) => e.statusCode === 400);
  await assert.rejects(() => listOrganizations({ status: "DELETED" }), (e) => e.statusCode === 400);
  await assert.rejects(
    () => listOrganizations({ verificationStatus: "INVALID" }),
    (e) => e.statusCode === 400
  );
  await assert.rejects(
    () => listOrganizations({ startDate: "2026-12-20", endDate: "2026-12-01" }),
    (e) => e.statusCode === 400
  );
});

test("organization detail endpoints reject invalid ObjectId with 400", async () => {
  await assert.rejects(() => getOrganizationById("bad"), (e) => e.statusCode === 400);
  await assert.rejects(() => getOrganizationVerification("bad"), (e) => e.statusCode === 400);
  await assert.rejects(() => getOrganizationSubscription("bad"), (e) => e.statusCode === 400);
  await assert.rejects(
    () => listOrganizationMembers({ organizationId: "bad", query: {} }),
    (e) => e.statusCode === 400
  );
  await assert.rejects(
    () => getOrganizationActivity({ organizationId: "bad", query: {} }),
    (e) => e.statusCode === 400
  );
});

test("updateOrganizationStatus rejects invalid status and missing reason", async () => {
  const actor = { _id: "507f1f77bcf86cd799439011" };
  await assert.rejects(
    () =>
      updateOrganizationStatus({
        organizationId: "507f1f77bcf86cd799439012",
        status: "INVALID",
        reason: "Compliance",
        actor,
      }),
    (e) => e.statusCode === 400
  );
  await assert.rejects(
    () =>
      updateOrganizationStatus({
        organizationId: "507f1f77bcf86cd799439012",
        status: "SUSPENDED",
        reason: "   ",
        actor,
      }),
    (e) => e.statusCode === 400
  );
});

test("reviewOrganizationVerification requires rejectionReason when rejecting", async () => {
  const actor = { _id: "507f1f77bcf86cd799439011" };
  await assert.rejects(
    () =>
      reviewOrganizationVerification({
        organizationId: "507f1f77bcf86cd799439012",
        status: "INVALID",
        actor,
      }),
    (e) => e.statusCode === 400
  );
  await assert.rejects(
    () =>
      reviewOrganizationVerification({
        organizationId: "507f1f77bcf86cd799439012",
        status: "REJECTED",
        rejectionReason: "",
        actor,
      }),
    (e) => e.statusCode === 400
  );
});

test("controllers return 400 on invalid inputs", async () => {
  const res1 = makeRes();
  await getAllOrganizations({ query: { limit: 999 } }, res1);
  assert.equal(res1.statusCode, 400);

  const res2 = makeRes();
  await getOrganizationDetails({ params: { organizationId: "bad" } }, res2);
  assert.equal(res2.statusCode, 400);

  const res3 = makeRes();
  await changeOrganizationStatus(
    {
      params: { organizationId: "507f1f77bcf86cd799439012" },
      body: { status: "SUSPENDED", reason: "" },
      user: { _id: "507f1f77bcf86cd799439011" },
      headers: {},
    },
    res3
  );
  assert.equal(res3.statusCode, 400);

  const res4 = makeRes();
  await updateVerification(
    {
      params: { organizationId: "507f1f77bcf86cd799439012" },
      body: { status: "REJECTED" },
      user: { _id: "507f1f77bcf86cd799439011" },
      headers: {},
    },
    res4
  );
  assert.equal(res4.statusCode, 400);
});

