const base = (process.env.ELEVATE_PREVIEW_URL || "").replace(/\/$/, "");
if (!base) {
  console.error("Set ELEVATE_PREVIEW_URL to the Preview deployment URL.");
  process.exit(2);
}

const checks = [
  { name: "Elevate workspace page", path: "/elevate/", expected: [200], contains: "EKHAYA ELEVATE" },
  { name: "Modular pricing preview", path: "/elevate/pricing/", expected: [200], contains: "Elevate Complete" },
  { name: "Google integrations page", path: "/elevate/integrations/", expected: [200], contains: "Google Integrations" },
  { name: "Elevate health and database", path: "/api/elevate/health", expected: [200], json: value => value.ok === true && value.database === "connected" },
  { name: "Profile API rejects anonymous access", path: "/api/elevate/profile", expected: [401], json: value => typeof value.error === "string" },
  { name: "Google API rejects anonymous access", path: "/api/elevate/google", expected: [401], json: value => typeof value.error === "string" },
  { name: "Products API rejects anonymous access", path: "/api/elevate/products", expected: [401], json: value => typeof value.error === "string" },
  { name: "Subscription API rejects anonymous access", path: "/api/elevate/subscription", expected: [401], json: value => typeof value.error === "string" },
  { name: "AI generation rejects anonymous access", path: "/api/elevate/content/generate", method: "POST", body: {}, expected: [401], json: value => typeof value.error === "string" }
];

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(base + check.path, {
      method: check.method || "GET",
      headers: check.body ? { "content-type": "application/json" } : undefined,
      body: check.body ? JSON.stringify(check.body) : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(20000)
    });
    let valid = check.expected.includes(response.status);
    let detail = "HTTP " + response.status;
    const type = response.headers.get("content-type") || "";
    if (check.contains) {
      const text = await response.text();
      valid = valid && text.includes(check.contains);
      detail += valid ? " · page marker found" : " · expected page marker missing";
    } else if (check.json && type.includes("application/json")) {
      const data = await response.json();
      valid = valid && check.json(data);
      detail += valid ? " · response shape valid" : " · response shape invalid";
    } else if (check.json) {
      valid = false;
      detail += " · expected JSON response";
    }
    console.log((valid ? "PASS" : "FAIL") + "  " + check.name + " — " + detail);
    if (!valid) failed++;
  } catch (error) {
    failed++;
    console.log("FAIL  " + check.name + " — " + (error instanceof Error ? error.message : "request failed"));
  }
}
console.log("\nPreview smoke tests: " + (checks.length - failed) + "/" + checks.length + " passed.");
if (failed) process.exit(1);
