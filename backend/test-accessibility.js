
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

async function testAccessibility() {
  const browser = await chromium.launch({
    headless: true,
  });

  // Create browser context
  const context = await browser.newContext();

  // Create page inside the context
  const page = await context.newPage();

  await page.goto("https://example.com");

  // Run accessibility scan
  const results = await new AxeBuilder({ page }).analyze();

  console.log("Accessibility scan completed!");
  console.log("Total violations:", results.violations.length);

  results.violations.forEach((violation) => {
    console.log("----------------------------");
    console.log("Rule:", violation.id);
    console.log("Impact:", violation.impact);
    console.log("Description:", violation.description);
  });

  await browser.close();
}

testAccessibility().catch(console.error);
