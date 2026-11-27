
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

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

// Get the complete HTML of a detected element.
// For image links, this includes the image and its alt attribute.
// Get the relevant HTML of a detected element.
async function getCompleteElementHtml(page, target) {
  try {
    const selector = Array.isArray(target) ? target[0] : target;

    if (!selector || typeof selector !== "string") {
      return null;
    }

    const element = page.locator(selector).first();

    if ((await element.count()) === 0) {
      return null;
    }

    return await element.evaluate((node) => {
      const tagName = node.tagName.toLowerCase();

      // Avoid capturing the entire website for page-level issues.
      if (["html", "head", "body"].includes(tagName)) {
        return node.cloneNode(false).outerHTML
          .replace(new RegExp(`</${tagName}>$`, "i"), "");
      }

      // Preserve the complete HTML for other affected elements.
      return node.outerHTML;
    });

  } catch (error) {
    // Fall back to axe-core HTML if extraction fails.
    return null;
  }
}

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

    const violations = [];

    for (const violation of results.violations) {
      const metadata = ISSUE_METADATA[violation.id];

      const elements = [];

      for (const node of violation.nodes) {
        // Get the complete HTML from the rendered page.
        const completeHtml = await getCompleteElementHtml(
          page,
          node.target
        );

        elements.push({
          html: completeHtml || node.html,
          target: node.target,
          failureSummary: node.failureSummary,
        });
      }

      // Use the captured HTML for remediation guidance.
      const firstElement = elements[0];

      const remediation = getRemediation(
        violation.id,
        firstElement
      );

      violations.push({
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

        totalAffectedElements: elements.length,
        elements,
      });
    }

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
