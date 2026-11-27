// Compare the accessibility issues from two assessments.
function compareScanResults(previousResults, currentResults) {
  const previousIssues = previousResults.violations || [];
  const currentIssues = currentResults.violations || [];

  // Store issues by their accessibility rule ID.
  const previousIssueMap = new Map(
    previousIssues.map((issue) => [issue.id, issue])
  );

  const currentIssueMap = new Map(
    currentIssues.map((issue) => [issue.id, issue])
  );

  const resolvedIssues = [];
  const remainingIssues = [];
  const newIssues = [];

  // Check whether previously detected issues still exist.
  for (const previousIssue of previousIssues) {
    const currentIssue = currentIssueMap.get(previousIssue.id);

    if (!currentIssue) {
      resolvedIssues.push({
        ...previousIssue,
        status: "Resolved",
        previousAffectedElements:
          previousIssue.totalAffectedElements || 0,
        currentAffectedElements: 0,
      });
    } else {
      remainingIssues.push({
        ...currentIssue,
        status: "Remaining",
        previousAffectedElements:
          previousIssue.totalAffectedElements || 0,
        currentAffectedElements:
          currentIssue.totalAffectedElements || 0,
      });
    }
  }

  // Identify issues that were not detected in the previous scan.
  for (const currentIssue of currentIssues) {
    if (!previousIssueMap.has(currentIssue.id)) {
      newIssues.push({
        ...currentIssue,
        status: "New",
        previousAffectedElements: 0,
        currentAffectedElements:
          currentIssue.totalAffectedElements || 0,
      });
    }
  }

  // Prepare the comparison summary.
  const previousTotal = previousIssues.length;
  const currentTotal = currentIssues.length;

  return {
    summary: {
      previousTotal,
      currentTotal,
      resolvedCount: resolvedIssues.length,
      remainingCount: remainingIssues.length,
      newCount: newIssues.length,
      netIssueReduction: previousTotal - currentTotal,
    },

    resolvedIssues,
    remainingIssues,
    newIssues,
  };
}

module.exports = { compareScanResults };