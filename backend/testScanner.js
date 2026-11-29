
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;
const path = require("node:path");
const { getRemediation } = require("./remediationGuide");

const { ISSUE_METADATA } = require("./issueMetadata");

const ACCESSIBILITY_RULES = [
  "image-alt",
  "aria-required-attr",
  "color-contrast",
  "label",
  "link-name",
  "button-name",
  "html-has-lang",
  "document-title",
  "frame-title",
  "heading-order",
  "empty-heading",
];

async function runTestScan() {
  let browser;

  try {
    browser = await chromium.launch({ headless: true });

    const context = await browser.newContext();
const page = await context.newPage();
    const testFile = path.join(
  __dirname,
  "test-pages",
  "accessibility-fixed.html"
);

    await page.goto(`file://${testFile}`);

    const results = await new AxeBuilder({ page })
      .withRules(ACCESSIBILITY_RULES)
      .analyze();

    const violations = results.violations.map((violation) => {
      const metadata = ISSUE_METADATA[violation.id];
const remediation = getRemediation(violation.id, violation.nodes[0]);

      return {
        id: violation.id,
        priority: metadata?.priority || "Unclassified",
        affectedUserGroups: metadata?.userGroups || [],
        wcagCriteria: metadata?.wcag || [],
        totalAffectedElements: violation.nodes.length,

affectedElements: violation.nodes.map((node) => ({
  html: node.html,
  target: node.target,
})),

remediation: remediation.recommendation,
codeExample: remediation.codeExample,
      };
    });

    console.log(
      JSON.stringify(
        {
          pageTitle: await page.title(),
          totalViolations: violations.length,
          violations,
        },
        null,
        2
      )
    );
  } catch (error) {
    console.error("Test scan failed:", error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

runTestScan();
