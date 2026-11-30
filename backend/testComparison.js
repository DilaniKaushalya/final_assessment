const assert = require("node:assert/strict");
const { compareScanResults } = require("./utils/scanComparison");

let passed = 0;
let failed = 0;

// Create sample accessibility issues.
function createIssue(id, totalAffectedElements) {
  return {
    id,
    totalAffectedElements,
  };
}

// Run each test and display its result.
function runTest(name, test) {
  try {
    test();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL: ${name}`);
    console.log(error.message);
  }
}

console.log("================================");
console.log("ACCESSPILOT COMPARISON TESTING");
console.log("================================");

// Test 1: Resolved issue
runTest("Resolved issue detection", () => {
  const previous = {
    violations: [createIssue("image-alt", 3)],
  };

  const current = {
    violations: [],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.resolvedCount, 1);
  assert.equal(result.resolvedIssues[0].id, "image-alt");
  assert.equal(result.resolvedIssues[0].status, "Resolved");
  assert.equal(result.resolvedIssues[0].previousAffectedElements, 3);
  assert.equal(result.resolvedIssues[0].currentAffectedElements, 0);
});

// Test 2: Remaining issue
runTest("Remaining issue detection", () => {
  const previous = {
    violations: [createIssue("label", 2)],
  };

  const current = {
    violations: [createIssue("label", 1)],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.remainingCount, 1);
  assert.equal(result.remainingIssues[0].status, "Remaining");
  assert.equal(result.remainingIssues[0].previousAffectedElements, 2);
  assert.equal(result.remainingIssues[0].currentAffectedElements, 1);
});

// Test 3: New issue
runTest("New issue detection", () => {
  const previous = {
    violations: [],
  };

  const current = {
    violations: [createIssue("button-name", 2)],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.newCount, 1);
  assert.equal(result.newIssues[0].id, "button-name");
  assert.equal(result.newIssues[0].status, "New");
  assert.equal(result.newIssues[0].previousAffectedElements, 0);
  assert.equal(result.newIssues[0].currentAffectedElements, 2);
  assert.equal(result.summary.netIssueReduction, -1);
});

// Test 4: Mixed comparison
runTest("Mixed accessibility comparison", () => {
  const previous = {
    violations: [
      createIssue("image-alt", 3),
      createIssue("label", 2),
      createIssue("link-name", 4),
    ],
  };

  const current = {
    violations: [
      createIssue("label", 1),
      createIssue("button-name", 2),
    ],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.previousTotal, 3);
  assert.equal(result.summary.currentTotal, 2);
  assert.equal(result.summary.resolvedCount, 2);
  assert.equal(result.summary.remainingCount, 1);
  assert.equal(result.summary.newCount, 1);
  assert.equal(result.summary.netIssueReduction, 1);
});

// Test 5: All issues resolved
runTest("All issues resolved", () => {
  const previous = {
    violations: [
      createIssue("image-alt", 2),
      createIssue("label", 1),
      createIssue("color-contrast", 3),
    ],
  };

  const current = {
    violations: [],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.resolvedCount, 3);
  assert.equal(result.summary.currentTotal, 0);
  assert.equal(result.summary.netIssueReduction, 3);
});

// Test 6: No changes
runTest("No changes between scans", () => {
  const previous = {
    violations: [createIssue("image-alt", 2)],
  };

  const current = {
    violations: [createIssue("image-alt", 2)],
  };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.remainingCount, 1);
  assert.equal(result.summary.resolvedCount, 0);
  assert.equal(result.summary.newCount, 0);
  assert.equal(result.summary.netIssueReduction, 0);
});

// Test 7: Both scans have no issues
runTest("Comparison of clean pages", () => {
  const previous = { violations: [] };
  const current = { violations: [] };

  const result = compareScanResults(previous, current);

  assert.equal(result.summary.previousTotal, 0);
  assert.equal(result.summary.currentTotal, 0);
  assert.equal(result.summary.resolvedCount, 0);
  assert.equal(result.summary.remainingCount, 0);
  assert.equal(result.summary.newCount, 0);
  assert.equal(result.summary.netIssueReduction, 0);
});

// Display final test results.
console.log("\n================================");
console.log("FINAL TEST RESULTS");
console.log("================================");
console.log("Total Tests:", passed + failed);
console.log("Passed:", passed);
console.log("Failed:", failed);
console.log(
  "Success Rate:",
  `${((passed / (passed + failed)) * 100).toFixed(2)}%`
);

process.exitCode = failed > 0 ? 1 : 0;