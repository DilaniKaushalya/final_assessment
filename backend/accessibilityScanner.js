
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

const { validateWebsiteUrl } = require("./utils/urlValidator");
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

      return node.outerHTML;
    });
  } catch {
    return null;
  }
}

// Capture the visual location of an affected element.
async function captureElementLocation(page, target) {
  let element;
  let originalStyle;
  let styleChanged = false;

  try {
    // Avoid highlighting incorrect nested frame targets.
    if (
      !Array.isArray(target) ||
      target.length !== 1 ||
      typeof target[0] !== "string"
    ) {
      return null;
    }

    element = page.locator(target[0]);

    // Only capture uniquely identified visible elements.
    if (
      (await element.count()) !== 1 ||
      !(await element.isVisible())
    ) {
      return null;
    }

    const location = await element.evaluate((node) => {
      const tagName = node.tagName.toLowerCase();

      let section = "Page content";

      if (
        node.closest(
          'header, [role="banner"], .elementor-location-header'
        )
      ) {
        section = "Header";
      } else if (
        node.closest(
          'footer, [role="contentinfo"], .elementor-location-footer'
        )
      ) {
        section = "Footer";
      } else if (
        node.closest('nav, [role="navigation"]')
      ) {
        section = "Navigation";
      } else if (
        node.closest('main, [role="main"]')
      ) {
        section = "Main content";
      } else if (node.closest("form")) {
        section = "Form";
      }

      return {
        section,
        tagName,
      };
    });

    // Page-level issues do not have a useful visual target.
    if (["html", "head", "body"].includes(location.tagName)) {
      return {
        ...location,
        screenshot: null,
      };
    }

    await element.scrollIntoViewIfNeeded({
      timeout: 3000,
    });

    originalStyle = await element.getAttribute("style");

    await element.evaluate((node) => {
      node.style.setProperty(
        "outline",
        "4px solid #dc2626",
        "important"
      );

      node.style.setProperty(
        "outline-offset",
        "2px",
        "important"
      );
    });

    styleChanged = true;

    // Capture the visible viewport with the highlighted element.
    const screenshot = await page.screenshot({
      type: "jpeg",
      quality: 60,
      fullPage: false,
      timeout: 5000,
      scale: "css",
    });

    return {
      ...location,
      screenshot:
        screenshot.length <= 200 * 1024
          ? `data:image/jpeg;base64,${screenshot.toString("base64")}`
          : null,
    };
  } catch {
    return null;
  } finally {
    // Restore the original element styling.
    if (element && styleChanged) {
      try {
        await element.evaluate((node, style) => {
          if (style === null) {
            node.removeAttribute("style");
          } else {
            node.setAttribute("style", style);
          }
        }, originalStyle);
      } catch {
        // Do not interrupt the accessibility scan.
      }
    }
  }
}

// Perform a website accessibility assessment.
async function scanWebsite(url) {
  let browser;

  try {
    // Validate the submitted URL before launching the browser.
    const validatedUrl = await validateWebsiteUrl(url);

    browser = await chromium.launch({
      headless: true,
    });

    const context = await browser.newContext({
      serviceWorkers: "block",
      acceptDownloads: false,
    });

    // Validate intercepted outgoing browser requests.
    await context.route("**/*", async (route) => {
      const requestUrl = route.request().url();

      try {
        await validateWebsiteUrl(requestUrl);
      } catch {
        await route.abort("blockedbyclient");
        return;
      }

      await route.continue();
    });

    const page = await context.newPage();

    // Limit waiting time for individual page operations.
    page.setDefaultTimeout(5000);

    // Open the validated website.
    await page.goto(validatedUrl.href, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    // Revalidate the final page URL after navigation.
    await validateWebsiteUrl(page.url());

    // Run the accessibility assessment.
    const results = await new AxeBuilder({ page })
      .withRules(ACCESSIBILITY_RULES)
      .analyze();

    // Identify the actual page assessed by the scanner.
    const pageUrl = page.url();
    const pageTitle = await page.title();

    const violations = [];
    const MAX_SCREENSHOTS_PER_PAGE = 10;
    let screenshotCount = 0;

    for (const violation of results.violations) {
      const metadata = ISSUE_METADATA[violation.id];

      const elements = [];

      for (const node of violation.nodes) {
        // Get the complete HTML from the rendered page.
        const completeHtml = await getCompleteElementHtml(
          page,
          node.target
        );

        let visualLocation = null;

        // Limit screenshot capture attempts per page.
        if (screenshotCount < MAX_SCREENSHOTS_PER_PAGE) {
          screenshotCount++;

          visualLocation = await captureElementLocation(
            page,
            node.target
          );
        }

        const element = {
          pageUrl,
          pageTitle,
          html: completeHtml || node.html,
          target: node.target,
          failureSummary: node.failureSummary,
          visualLocation,
        };

        // Generate remediation for each affected element.
        const elementRemediation = getRemediation(
          violation.id,
          element
        );

        elements.push({
          ...element,
          remediation: elementRemediation.recommendation,
          codeExample: elementRemediation.codeExample,
        });
      }

      // Keep issue-level guidance for existing reports.
      const firstElement = elements[0];

      const remediation = firstElement
        ? {
            recommendation: firstElement.remediation,
            codeExample: firstElement.codeExample,
          }
        : getRemediation(violation.id);

      violations.push({
        id: violation.id,
        pageUrl,
        pageTitle,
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
      pageUrl,
      pageTitle,
      scanType: "single",
      totalPagesScanned: 1,
      totalAffectedPages: violations.length > 0 ? 1 : 0,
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
