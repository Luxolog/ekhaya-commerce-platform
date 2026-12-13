import assert from "node:assert/strict";

const base = process.env.OWNER_PORTAL_TEST_BASE_URL || "http://localhost:3000";
async function request(token) {
  return fetch(new URL("/api/owner/pos", base), {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
}

const ownerResponse = await request("owner-test-token");
assert.equal(ownerResponse.status, 200, "owner must receive the live POS report");
const report = await ownerResponse.json();
assert.equal(report.source, "live");
assert.equal(report.summary.businessCount, 2);
assert.equal(report.businesses[0].name, "Test POS Store");
assert.equal(report.activity[0].description, "Sale completed");

const nonOwnerResponse = await request("non-owner-token");
assert.equal(nonOwnerResponse.status, 403, "non-owner must be denied POS reporting");

const expiredResponse = await request("expired-token");
assert.equal(expiredResponse.status, 401, "expired owner session must be rejected");

process.stdout.write("Owner POS reporting integration tests passed.\n");
