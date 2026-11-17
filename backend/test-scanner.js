
const { scanWebsite } = require("./accessibilityScanner");

async function testScanner() {
  try {
    const results = await scanWebsite("https://example.com");

    console.log("================================");
    console.log("WEBSITE ACCESSIBILITY SCAN");
    console.log("================================");

    console.log("Website:", results.url);
    console.log("Page Title:", results.pageTitle);
    console.log("Total Violations:", results.totalViolations);

    console.log("\nDetected Issues:");

    results.violations.forEach((violation, index) => {
      console.log("--------------------------------");
      console.log("Issue:", index + 1);
      console.log("Rule:", violation.id);
      console.log("Impact:", violation.impact);
      console.log("Description:", violation.description);
    });

  } catch (error) {
    console.error("Scanner Error:", error.message);
  }
}

testScanner();
