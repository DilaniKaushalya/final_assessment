
const IMPACT_SCORES = {
  critical: 1,
  serious: 0.75,
  moderate: 0.5,
  minor: 0.25,
};

// WCAG levels and barrier scores based on the research proposal
const RULE_SETTINGS = {
  "image-alt": { level: 1, barrier: 0.7 },
  "color-contrast": { level: 0.7, barrier: 0.7 },
  label: { level: 1, barrier: 1 },
  "link-name": { level: 1, barrier: 1 },
  "button-name": { level: 1, barrier: 1 },
  "html-has-lang": { level: 1, barrier: 0.4 },
  "document-title": { level: 1, barrier: 0.4 },
  "frame-title": { level: 1, barrier: 1 },
  "heading-order": { level: 0.3, barrier: 0.4 },
  "empty-heading": { level: 0.3, barrier: 0.4 },
};

function calculatePriority(violation) {
  const impact = IMPACT_SCORES[violation.impact];

  const settings = RULE_SETTINGS[violation.id];

  if (impact === undefined || !settings) {
    throw new Error(
      `Unsupported accessibility rule or impact: ${violation.id}`
    );
  }

  // Number of affected elements
  const affectedElements = violation.nodes.length;

  // Calculate spread score
  const spread = Math.min(
    1,
    Math.log(1 + affectedElements) / Math.log(21)
  );

  // Apply the research proposal formula
  const score =
    100 *
    (
      0.4 * impact +
      0.2 * settings.level +
      0.2 * settings.barrier +
      0.2 * spread
    );

  // Determine priority level
  let priority;

  if (score >= 70) {
    priority = "High";
  } else if (score >= 40) {
    priority = "Medium";
  } else {
    priority = "Low";
  }

  return {
    ruleId: violation.id,
    impact: violation.impact,
    affectedElements,
    spreadScore: Number(spread.toFixed(3)),
    priorityScore: Number(score.toFixed(2)),
    priority,
  };
}

module.exports = {
  calculatePriority,
};
