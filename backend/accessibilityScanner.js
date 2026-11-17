
const { chromium } = require("playwright");
const { getRemediation } = require("./remediationGuide");
const AxeBuilder = require("@axe-core/playwright").default;
const { ISSUE_METADATA } = require("./issueMetadata");

const ACCESSIBILITY_RULES = [
  "image-alt",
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

async function scanWebsite(url) {
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    const results = await new AxeBuilder({ page })
      .withRules(ACCESSIBILITY_RULES)
      .analyze();

    const violations = results.violations.map((violation) => {
  const metadata = ISSUE_METADATA[violation.id];
  const remediation = getRemediation(
    violation.id,
    violation.nodes[0]
  );

  return {
    id: violation.id,
    impact: violation.impact,
    description: violation.description,
    help: violation.help,
    helpUrl: violation.helpUrl,
    priority: metadata?.priority || "Unclassified",
    affectedUserGroups: metadata?.userGroups || [],
    wcagCriteria: metadata?.wcag || [],
    explanation: metadata?.explanation || "",
    remediation: remediation.recommendation,
    codeExample: remediation.codeExample,
    totalAffectedElements: violation.nodes.length,
    elements: violation.nodes.map((node) => ({
      html: node.html,
      target: node.target,
      failureSummary: node.failureSummary,
    })),
  };
});

    return {
      url,
      pageTitle: await page.title(),
      totalViolations: violations.length,
      violations,
    };
  } catch (error) {
    throw new Error(`Website scan failed: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  scanWebsite,
};
