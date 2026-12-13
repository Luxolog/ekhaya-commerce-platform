// Authenticated, read-only role and cross-store checks for an isolated Preview environment.
// Required: ELEVATE_PREVIEW_URL, ELEVATE_TEST_OWNER_TOKEN, ELEVATE_TEST_ADMIN_TOKEN,
// ELEVATE_TEST_STAFF_TOKEN, ELEVATE_TEST_OTHER_TOKEN, ELEVATE_TEST_STORE_ID,
// ELEVATE_TEST_FOREIGN_SITE_ID. Tokens must belong to distinct test accounts.
// The only write probe is a staff/outsider POST that must be rejected before insertion.
const base = (process.env.ELEVATE_PREVIEW_URL || "").replace(/\/$/, "");
const env = process.env;
const required = [
  "ELEVATE_TEST_OWNER_TOKEN", "ELEVATE_TEST_ADMIN_TOKEN", "ELEVATE_TEST_STAFF_TOKEN",
  "ELEVATE_TEST_OTHER_TOKEN", "ELEVATE_TEST_STORE_ID", "ELEVATE_TEST_FOREIGN_SITE_ID"
];
const missing = required.filter(key => !env[key]);
if (!base || missing.length) {
  console.error("Configure ELEVATE_PREVIEW_URL and all role-test variables: " + missing.join(", "));
  process.exit(2);
}
const roles = [
  ["owner", env.ELEVATE_TEST_OWNER_TOKEN],
  ["admin", env.ELEVATE_TEST_ADMIN_TOKEN],
  ["staff", env.ELEVATE_TEST_STAFF_TOKEN],
  ["other-store user", env.ELEVATE_TEST_OTHER_TOKEN]
];
let failed = 0;
async function check(name, token, path, expected, options = {}) {
  try {
    const response = await fetch(base + path, {
      method: options.method || "GET",
      headers: {
        authorization: "Bearer " + token,
        ...(options.body ? { "content-type": "application/json" } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(20000)
    });
    const ok = expected.includes(response.status);
    console.log((ok ? "PASS" : "FAIL") + " " + name + " — HTTP " + response.status + " (expected " + expected.join("/") + ")");
    if (!ok) failed++;
    return response;
  } catch (error) {
    failed++;
    console.log("FAIL " + name + " — " + (error instanceof Error ? error.message : "request failed"));
    return null;
  }
}
for (const [role, token] of roles) {
  await check(role + " can list permitted tracking sites", token, "/api/elevate/tracking/sites", [200]);
  await check(role + " can read permitted overview", token, "/api/elevate/tracking/overview?days=7", [200]);
}
const storeId = env.ELEVATE_TEST_STORE_ID;
const foreignSite = env.ELEVATE_TEST_FOREIGN_SITE_ID;
for (const [role, token] of roles.slice(2)) {
  await check(role + " cannot create store-linked tracking site", token, "/api/elevate/tracking/sites", [403], {
    method: "POST",
    body: { name: "Authorization probe", domain: "authz-probe.invalid", store_id: storeId }
  });
}
await check("owner can read foreign-store analytics only if explicitly shared", env.ELEVATE_TEST_OWNER_TOKEN,
  "/api/elevate/tracking/analytics?site_id=" + encodeURIComponent(foreignSite) + "&days=7", [403, 404]);
await check("admin cannot read foreign-store analytics", env.ELEVATE_TEST_ADMIN_TOKEN,
  "/api/elevate/tracking/analytics?site_id=" + encodeURIComponent(foreignSite) + "&days=7", [403, 404]);
await check("staff cannot read foreign-store analytics", env.ELEVATE_TEST_STAFF_TOKEN,
  "/api/elevate/tracking/analytics?site_id=" + encodeURIComponent(foreignSite) + "&days=7", [403, 404]);
console.log("\nTracking authorization smoke tests: " + (failed ? "FAILED (" + failed + ")" : "PASSED") + ".");
if (failed) process.exit(1);
