
const { scanWebsite } = require("./accessibilityScanner");

async function testScanner() {
  try {
    // Website to test
    const websiteUrl = "https://example.com";

    console.log("================================");
    console.log("ACCESSPILOT ACCESSIBILITY SCAN");
    console.log("================================");

    console.log("Scanning:", websiteUrl);

    const results = await scanWebsite(websiteUrl);

    console.log("\nWebsite:", results.url);
    console.log("Page Title:", results.pageTitle);
    console.log("Total Violations:", results.totalViolations);

    if (results.violations.length === 0) {
      console.log("\nNo accessibility violations detected by the selected rules.");
      return;
    }

    console.log("\nDetected Issues:");

    results.violations.forEach((violation, index) => {
      console.log("\n--------------------------------");
      console.log("Issue:", index + 1);
      console.log("Rule:", violation.id);
      console.log("Impact:", violation.impact);
      console.log("Priority:", violation.priority);
      console.log("Description:", violation.description);
      console.log("WCAG:", violation.wcagCriteria);
      console.log("Affected Users:", violation.affectedUserGroups);
      console.log("Affected Elements:", violation.totalAffectedElements);
    });

  } catch (error) {
    console.error("\nScanner Error:", error.message);
  }
}

testScanner();
