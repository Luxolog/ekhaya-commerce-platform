import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:https";

const key = readFileSync(process.env.MOCK_TLS_KEY);
const cert = readFileSync(process.env.MOCK_TLS_CERT);
const secret = process.env.EKHAYA_POS_INTEGRATION_SECRET;
if (!secret) throw new Error("Missing test HMAC secret.");
let signedCalls = 0;

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  response.end(JSON.stringify(body));
}
function verify(request, pathnameAndSearch) {
  const timestamp = request.headers["x-ekhaya-timestamp"] || "";
  const nonce = request.headers["x-ekhaya-nonce"] || "";
  const signature = request.headers["x-ekhaya-signature"] || "";
  if (!/^\d{10}$/.test(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300) return false;
  if (!/^[0-9a-f-]{36}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(timestamp + "." + nonce + ".GET." + pathnameAndSearch).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

const server = createServer({ key, cert }, (request, response) => {
  const url = new URL(request.url || "/", "https://localhost:4010");
  const apiPath = url.pathname.startsWith("/pos/") ? url.pathname.slice("/pos".length) : url.pathname;
  if (apiPath === "/auth/v1/user") {
    const token = (request.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (token === "expired-token") return send(response, 401, { message: "expired" });
    if (token === "owner-test-token") return send(response, 200, { id: "11111111-1111-4111-8111-111111111111", app_metadata: { role: "owner" } });
    if (token === "non-owner-token") return send(response, 200, { id: "22222222-2222-4222-8222-222222222222", app_metadata: { role: "seller" } });
    return send(response, 401, { message: "invalid" });
  }

  if (!verify(request, apiPath + url.search)) return send(response, 401, { error: "bad signature" });
  signedCalls += 1;
  if (apiPath === "/api/platform/owner-summary/v1") {
    return send(response, 200, {
      product: "ekhaya-pos", schemaVersion: 1, generatedAt: "2026-12-13T09:00:00.000Z",
      summary: {
        businessCount: 2, activeBusinessCount: 2, pastDueBusinessCount: 0,
        productCount: 18, lowStockProductCount: 3, outOfStockProductCount: 1,
        paidTransactionCount: 12, allTimeSales: 5400, activeSubscriptions: 2,
        pastDueSubscriptions: 0, freeAllowanceBusinesses: 1, freePaidRecordsUsed: 3,
        draftTransactions: 1, voidTransactions: 0, salesToday: 500, transactionsToday: 2,
        salesThisMonth: 3200, transactionsThisMonth: 8,
        salesTrend: [{ day: "2026-12-13", salesTotal: 500, transactionCount: 2 }],
        paymentMethodDistribution: [{ paymentMethod: "cash", salesTotal: 500, transactionCount: 2 }]
      }
    });
  }
  if (apiPath === "/api/platform/owner-businesses/v1") {
    return send(response, 200, {
      product: "ekhaya-pos", schemaVersion: 1, totalCount: 2, page: 1, pageSize: 100,
      businesses: [{ id: "33333333-3333-4333-8333-333333333333", name: "Test POS Store", ownerName: "Test Owner", ownerEmail: "owner@example.test", subscriptionPlan: "Growth", subscriptionStatus: "active", productCount: 9, paidTransactionCount: 12, recordedSales: 5400, registeredAt: "2026-12-01T09:00:00.000Z" }]
    });
  }
  if (apiPath === "/api/platform/owner-activity/v1") {
    return send(response, 200, {
      product: "ekhaya-pos", schemaVersion: 1, totalCount: 1, page: 1, pageSize: 100,
      events: [{ id: "44444444-4444-4444-8444-444444444444", event_type: "sale.completed", description: "Sale completed", category: "sales", target_name: "Test POS Store", outcome: "success", created_at: "2026-12-13T08:00:00.000Z" }]
    });
  }
  return send(response, 404, { error: "not found" });
});

server.listen(4010, "0.0.0.0", () => process.stdout.write("POS mock listening on 4010\n"));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
