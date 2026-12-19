const test = require("node:test");
const assert = require("node:assert/strict");
const {
  listUsers,
  getUserById,
  updateUserStatus,
  getUserActivity,
  escapeRegex,
  parsePositiveInt,
} = require("../src/services/superAdminUsers.service");
const {
  getAllUsers,
  getUserDetails,
  changeUserStatus,
  getActivity,
} = require("../src/controller/superAdminUsers.controller");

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

test("escapeRegex escapes special regex characters", () => {
  assert.equal(escapeRegex("a.b+c*(d)?[e]"), "a\\.b\\+c\\*\\(d\\)\\?\\[e\\]");
});

test("parsePositiveInt rejects invalid pagination values", () => {
  assert.equal(parsePositiveInt(undefined, 20), 20);
  assert.equal(parsePositiveInt("2", 20), 2);
  assert.throws(() => parsePositiveInt("0", 20), (err) => err.statusCode === 400);
  assert.throws(() => parsePositiveInt("-1", 20), (err) => err.statusCode === 400);
  assert.throws(() => parsePositiveInt("abc", 20), (err) => err.statusCode === 400);
  assert.throws(
    () => parsePositiveInt("500", 20, { min: 1, max: 100 }),
    (err) => err.statusCode === 400
  );
});

test("listUsers rejects invalid pagination, sort, accountType, status, and date range", async () => {
  await assert.rejects(
    () => listUsers({ page: 0 }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ limit: 200 }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ sort: "invalid" }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ accountType: "INVALID" }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ status: "DELETED" }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ organizationId: "not-an-object-id" }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () => listUsers({ startDate: "2026-12-20", endDate: "2026-12-01" }),
    (err) => err.statusCode === 400
  );
});

test("getUserById rejects invalid ObjectId with 400", async () => {
  await assert.rejects(
    () => getUserById("invalid-id"),
    (err) => err.statusCode === 400
  );
});

test("updateUserStatus rejects invalid ObjectId, invalid status, and missing reason", async () => {
  const actor = { _id: "507f1f77bcf86cd799439011" };

  await assert.rejects(
    () =>
      updateUserStatus({
        userId: "bad-id",
        status: "SUSPENDED",
        reason: "Policy violation",
        actor,
      }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    () =>
      updateUserStatus({
        userId: "507f1f77bcf86cd799439012",
        status: "BANNED",
        reason: "Policy violation",
        actor,
      }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    () =>
      updateUserStatus({
        userId: "507f1f77bcf86cd799439012",
        status: "SUSPENDED",
        reason: "   ",
        actor,
      }),
    (err) => err.statusCode === 400
  );
});

test("getUserActivity rejects invalid ObjectId and invalid activity type", async () => {
  await assert.rejects(
    () => getUserActivity({ userId: "bad-id", query: {} }),
    (err) => err.statusCode === 400
  );
  await assert.rejects(
    () =>
      getUserActivity({
        userId: "507f1f77bcf86cd799439012",
        query: { type: "UNKNOWN_TYPE" },
      }),
    (err) => err.statusCode === 400
  );
});

test("controllers return 400 on invalid requests", async () => {
  const res1 = makeRes();
  await getAllUsers({ query: { page: "-5" } }, res1);
  assert.equal(res1.statusCode, 400);
  assert.equal(res1.body.success, false);

  const res2 = makeRes();
  await getUserDetails({ params: { userId: "bad" } }, res2);
  assert.equal(res2.statusCode, 400);
  assert.equal(res2.body.success, false);

  const res3 = makeRes();
  await changeUserStatus(
    {
      params: { userId: "507f1f77bcf86cd799439012" },
      body: { status: "SUSPENDED", reason: "" },
      user: { _id: "507f1f77bcf86cd799439011" },
      headers: {},
    },
    res3
  );
  assert.equal(res3.statusCode, 400);
  assert.equal(res3.body.success, false);

  const res4 = makeRes();
  await getActivity(
    { params: { userId: "507f1f77bcf86cd799439012" }, query: { limit: 999 } },
    res4
  );
  assert.equal(res4.statusCode, 400);
  assert.equal(res4.body.success, false);
});

