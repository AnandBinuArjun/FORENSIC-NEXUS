// Standalone Playwright E2E verification for ForensicNexus Official Website (apps/website).
// Run in CI against http://127.0.0.1:3100 after `npm run build` + `npm run start`.
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const BASE = process.env.WEBSITE_BASE_URL || "http://127.0.0.1:3100";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Homepage & security headers + axe-core WCAG 2.2 AA automated audit
    const homeResp = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    if (!homeResp || homeResp.status() !== 200) throw new Error(`Homepage HTTP ${homeResp?.status()}`);
    const csp = homeResp.headers()["content-security-policy"] || "";
    if (!csp.includes("frame-ancestors 'none'")) throw new Error(`Missing CSP frame-ancestors: ${csp}`);
    const homeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    const homeCritical = homeAxe.violations.filter((v) => v.impact === "critical");
    console.log(
      `AXE_HOME_VIOLATIONS: total=${homeAxe.violations.length}, critical=${homeCritical.length}, rules=[${homeAxe.violations.map((v) => `${v.id}(${v.impact}:${v.nodes.map((n) => n.target.join(" ")).join("|")})`).join(", ")}]`
    );
    if (homeCritical.length > 0) {
      throw new Error(`Critical axe-core accessibility violations on /: ${homeCritical.map((v) => v.id).join(", ")}`);
    }

    // 2. Download Centre lists verified v0.1.0-alpha release
    await page.goto(`${BASE}/download`, { waitUntil: "networkidle" });
    const dlText = await page.textContent("main");
    if (!dlText || !dlText.includes("ForensicNexus_0.1.0-1_x64-setup.exe")) {
      throw new Error("Download page missing verified Windows NSIS installer entry");
    }

    // 3. Interactive Comparison Matrix with shareable URL & difference filter
    await page.goto(`${BASE}/compare/matrix?products=forensicnexus,autopsy,__proto__`, { waitUntil: "networkidle" });
    await page.locator('[aria-live="polite"]').filter({ hasText: "2 selected platforms" }).waitFor({ timeout: 10000 });
    const liveStatus = await page.locator('[aria-live="polite"]').textContent();
    await page.getByLabel("Differences only").check();
    await page.waitForTimeout(200);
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

    // 6. Documentation Centre (+ axe-core WCAG 2.2 AA audit), API Reference, Academy, Help & Contribute
    await page.goto(`${BASE}/docs`, { waitUntil: "networkidle" });
    const docsH1 = await page.locator("h1").textContent();
    if (!docsH1 || !docsH1.includes("ForensicNexus")) {
      throw new Error(`Unexpected Docs heading: ${docsH1}`);
    }
    const docsAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    const docsCritical = docsAxe.violations.filter((v) => v.impact === "critical");
    console.log(
      `AXE_DOCS_VIOLATIONS: total=${docsAxe.violations.length}, critical=${docsCritical.length}, rules=[${docsAxe.violations.map((v) => `${v.id}(${v.impact}:${v.nodes.map((n) => n.target.join(" ")).join("|")})`).join(", ")}]`
    );
    if (docsCritical.length > 0) {
      throw new Error(`Critical axe-core accessibility violations on /docs: ${docsCritical.map((v) => v.id).join(", ")}`);
    }
    await page.goto(`${BASE}/docs/api`, { waitUntil: "networkidle" });
    const apiBody = await page.textContent("main");
    if (!apiBody || !apiBody.includes("contracts/openapi.json")) {
      throw new Error("API reference page missing contracts/openapi.json attribution");
    }
    await page.goto(`${BASE}/learn`, { waitUntil: "networkidle" });
    const learnBody = await page.textContent("main");
    if (!learnBody || !learnBody.includes("Learning Academy")) {
      throw new Error("Learning Academy page did not render expected heading");
    }
    await page.goto(`${BASE}/help`, { waitUntil: "networkidle" });
    const helpBody = await page.textContent("main");
    if (!helpBody || !helpBody.includes("Troubleshooting")) {
      throw new Error("Help & Troubleshooting page did not render expected heading");
    }
    await page.goto(`${BASE}/contribute`, { waitUntil: "networkidle" });
    const contribH1 = await page.locator("h1").textContent();
    if (!contribH1 || !contribH1.includes("open-source digital forensics")) {
      throw new Error(`Unexpected Contribution Centre heading: ${contribH1}`);
    }
    await page.goto(`${BASE}/demo`, { waitUntil: "networkidle" });
    const demoH1 = await page.locator("h1").textContent();
    if (!demoH1 || !demoH1.includes("Guided Product Demo")) {
      throw new Error(`Unexpected Guided Demo heading: ${demoH1}`);
    }
    await page.goto(`${BASE}/changelog`, { waitUntil: "networkidle" });
    const clH1 = await page.locator("h1").textContent();
    if (!clH1 || !clH1.includes("Release Changelog")) {
      throw new Error(`Unexpected Changelog heading: ${clH1}`);
    }
    await page.goto(`${BASE}/contribute/testing`, { waitUntil: "networkidle" });
    const testH1 = await page.locator("h1").textContent();
    if (!testH1 || !testH1.includes("Alpha Tester Centre")) {
      throw new Error(`Unexpected Alpha Tester Centre heading: ${testH1}`);
    }
    await page.goto(`${BASE}/trust`, { waitUntil: "networkidle" });
    const trustBody = await page.textContent("main");
    if (!trustBody || !trustBody.includes("G-09") || !trustBody.includes("REQ-DSK-01")) {
      throw new Error("Trust Centre missing generated validation snapshot controls");
    }
    await page.goto(`${BASE}/knowledge-base/evidence-integrity-in-forensicnexus`, { waitUntil: "networkidle" });
    const kbH1 = await page.locator("h1").textContent();
    if (!kbH1 || !kbH1.includes("Evidence Integrity")) {
      throw new Error(`Unexpected Knowledge Base article heading: ${kbH1}`);
    }

    // 7. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/compare`, { waitUntil: "networkidle" });
    const mobileMenuBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await mobileMenuBtn.click();

    if (pageErrors.length > 0) {
      throw new Error(`Uncaught browser page errors: ${pageErrors.join("; ")}`);
    }
    console.log("WEBSITE_PLAYWRIGHT_E2E_PASSED");
  } catch (err) {
    try {
      const outDir = path.resolve("test-results");
      fs.mkdirSync(outDir, { recursive: true });
      const pages = browser.contexts().flatMap((c) => c.pages());
      if (pages.length > 0) {
        await pages[0].screenshot({ path: path.join(outDir, "e2e-failure.png"), fullPage: true });
      }
    } catch {
      // Ignore screenshot capture failure during teardown
    }
    throw err;
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
