// Standalone Playwright E2E verification for ForensicNexus Official Website (apps/website).
// Run in CI against http://127.0.0.1:3100 after `npm run build` + `npm run start`.
import { chromium } from "playwright";

const BASE = process.env.WEBSITE_BASE_URL || "http://127.0.0.1:3100";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Homepage & security headers
    const homeResp = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    if (!homeResp || homeResp.status() !== 200) throw new Error(`Homepage HTTP ${homeResp?.status()}`);
    const csp = homeResp.headers()["content-security-policy"] || "";
    if (!csp.includes("frame-ancestors 'none'")) throw new Error(`Missing CSP frame-ancestors: ${csp}`);

    // 2. Download Centre lists verified v0.1.0-alpha release
    await page.goto(`${BASE}/download`, { waitUntil: "networkidle" });
    const dlText = await page.textContent("main");
    if (!dlText || !dlText.includes("ForensicNexus_0.1.0-1_x64-setup.exe")) {
      throw new Error("Download page missing verified Windows NSIS installer entry");
    }

    // 3. Interactive Comparison Matrix with shareable URL & difference filter
    await page.goto(`${BASE}/compare/matrix?products=forensicnexus,autopsy,__proto__`, { waitUntil: "networkidle" });
    const liveStatus = await page.locator('[aria-live="polite"]').textContent();
    if (!liveStatus || !liveStatus.includes("2 selected platforms")) {
      throw new Error(`Expected 2 selected platforms from sanitised URL, got: ${liveStatus}`);
    }
    await page.getByLabel("Differences only").check();
    const diffStatus = await page.locator('[aria-live="polite"]').textContent();
    if (!diffStatus || diffStatus === liveStatus) {
      throw new Error("Differences-only filter did not update live capability count");
    }

    // 4. TCO Calculator interactive preset & formula calculation
    await page.goto(`${BASE}/compare/tco`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "UK Small Lab (GBP)" }).click();
    const tcoBody = await page.textContent("main");
    if (!tcoBody || !tcoBody.includes("£")) {
      throw new Error("TCO calculator did not switch currency to GBP (£)");
    }

    // 5. Benchmark Centre honesty check
    await page.goto(`${BASE}/compare/benchmarks`, { waitUntil: "networkidle" });
    const benchH1 = await page.locator("h1").textContent();
    if (!benchH1 || !benchH1.includes("Forensic Benchmark & Validation Centre")) {
      throw new Error(`Unexpected Benchmark Centre heading: ${benchH1}`);
    }

    // 6. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/compare`, { waitUntil: "networkidle" });
    const mobileMenuBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await mobileMenuBtn.click();

    if (pageErrors.length > 0) {
      throw new Error(`Uncaught browser page errors: ${pageErrors.join("; ")}`);
    }
    console.log("WEBSITE_PLAYWRIGHT_E2E_PASSED");
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
