
const IMPACT_SCORES = {
  critical: 1,
  serious: 0.75,
  moderate: 0.5,
  minor: 0.25,
};

// Project-defined rule settings used for priority calculation
const RULE_SETTINGS = {
  "image-alt": { level: 1, barrier: 0.7 },
  "aria-required-attr": { level: 1, barrier: 1 },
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

  // Count the number of affected elements
  const affectedElements = violation.nodes.length;

  // Calculate how widely the issue appears
  const spread = Math.min(
    1,
    Math.log(1 + affectedElements) / Math.log(21)
  );

  // Calculate the overall priority score
  const score =
    100 *
    (
      0.4 * impact +
      0.2 * settings.level +
      0.2 * settings.barrier +
      0.2 * spread
    );

  // Assign priority based on the calculated score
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
