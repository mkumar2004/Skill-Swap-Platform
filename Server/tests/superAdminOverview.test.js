const test = require("node:test");
const assert = require("node:assert/strict");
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

