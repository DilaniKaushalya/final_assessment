
import { useState } from 'react';
import './Dashboard.css';
import './IssueDetails.css';

const userGroupNames = {
  B: 'Blind / Screen reader users',
  LV: 'Low vision / Colour vision users',
  M: 'Motor impairment users',
  C: 'Cognitive / Learning disability users',
};

function IssueDetails({ issue, websiteUrl, onBack, onLogout }) {
  const [copiedItem, setCopiedItem] = useState('');

  if (!issue) {
    return (
      <main className="issue-details-empty">
        <h1>Issue not found</h1>
        <p>Please return to the assessment results.</p>

        <button type="button" onClick={onBack}>
          Back to results
        </button>
      </main>
    );
  }

  const priority = issue.priority || 'Low';
  const affectedGroups = issue.affectedUserGroups || [];
  const wcagCriteria = issue.wcagCriteria || [];
  const affectedElements = issue.elements || [];

  const firstElement = affectedElements[0];

  const elementSelector = Array.isArray(firstElement?.target)
    ? firstElement.target.join(', ')
    : firstElement?.target || '';

  const originalCode =
    firstElement?.html || 'HTML element unavailable';

  const suggestedCode =
    issue.codeExample || 'No code example available.';

  const totalAffectedElements =
    issue.totalAffectedElements ?? affectedElements.length;

  // The first element is already displayed in Quick Fix Guide.
  // Only show additional elements in Detailed Remediation.
  const additionalElements = affectedElements.slice(1);

  async function copyToClipboard(text, item) {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(item);
    } catch {
      setCopiedItem('error');
    }
  }

  function formatSelector(target) {
    if (Array.isArray(target)) {
      return target.join(', ');
    }

    return target || 'Selector unavailable';
  }

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="dashboard-logo">
          <span className="dashboard-logo-icon">◉</span>
          <span>AccessPilot</span>
        </div>

        <nav
          className="dashboard-navigation"
          aria-label="Main navigation"
        >
          <button
            type="button"
            className="dashboard-nav-item"
            onClick={onBack}
          >
            <span aria-hidden="true">◫</span>
            Assessment Results
          </button>

          <button
            type="button"
            className="dashboard-nav-item active"
            aria-current="page"
          >
            <span aria-hidden="true">⌕</span>
            Issue Details
          </button>
        </nav>

        <button
          type="button"
          className="dashboard-logout"
          onClick={onLogout}
        >
          <span aria-hidden="true">↪</span>
          Log out
        </button>
      </aside>

      {/* Main content */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Assessment / Issue details
            </p>

            <h1>Issue details & remediation</h1>
          </div>
        </header>

        <main className="dashboard-content issue-details-content">
          <p className="issue-details-subtitle">
            Locate accessibility issues and review suggested fixes.
          </p>

          <button
            type="button"
            className="issue-details-back"
            onClick={onBack}
          >
            ← Back to assessment results
          </button>

          {/* Issue heading */}
          <section className="issue-details-heading">
            <div>
              <p className="issue-details-website">
                {websiteUrl}
              </p>

              <h2>{issue.help || issue.id}</h2>
            </div>

            <span
              className={`issue-details-priority ${priority.toLowerCase()}`}
            >
              {priority} priority
            </span>
          </section>

          {/* Quick Fix Guide */}
          <section className="issue-details-card quick-fix-card">
            <div className="quick-fix-header">
              <div>
                <h3>Quick Fix Guide</h3>
                <p>
                  Follow these steps to locate and fix this issue.
                </p>
              </div>

              <span className="quick-fix-label">
                Developer guidance
              </span>
            </div>

            <div className="quick-fix-steps">
              {/* Step 1 */}
              <div className="quick-fix-step">
                <span className="quick-fix-number">1</span>

                <div>
                  <h4>Locate the affected element</h4>

                  <p>
                    Use the CSS selector to find the element
                    in your website code or browser developer tools.
                  </p>
                </div>
              </div>

              <div className="quick-fix-selector">
                <div className="quick-fix-code-header">
                  <span>Element selector</span>

                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(elementSelector, 'selector')
                    }
                    disabled={!elementSelector}
                  >
                    {copiedItem === 'selector'
                      ? 'Copied!'
                      : 'Copy selector'}
                  </button>
                </div>

                <pre>
                  <code>
                    {elementSelector || 'Selector unavailable'}
                  </code>
                </pre>
              </div>

              {/* Step 2 */}
              <div className="quick-fix-step">
                <span className="quick-fix-number">2</span>

                <div>
                  <h4>Review the suggested fix</h4>

                  <p>
                    Compare the affected HTML with the suggested
                    code example and adapt it to your website.
                  </p>
                </div>
              </div>

              <div className="quick-fix-code-grid">
                <div className="quick-fix-code-box">
                  <div className="quick-fix-code-header">
                    <span>Before — Affected HTML</span>
                  </div>

                  <pre className="quick-fix-before">
                    <code>{originalCode}</code>
                  </pre>
                </div>

                <div className="quick-fix-code-box">
                  <div className="quick-fix-code-header">
                    <span>Suggested fix</span>

                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(suggestedCode, 'fix')
                      }
                      disabled={!issue.codeExample}
                    >
                      {copiedItem === 'fix'
                        ? 'Copied!'
                        : 'Copy code'}
                    </button>
                  </div>

                  <pre className="quick-fix-after">
                    <code>{suggestedCode}</code>
                  </pre>
                </div>
              </div>

              {/* Step 3 */}
              <div className="quick-fix-step">
                <span className="quick-fix-number">3</span>

                <div>
                  <h4>Apply the change and re-scan</h4>

                  <p>
                    Update the original website code, save your
                    changes and run another assessment to check
                    whether the issue is resolved.
                  </p>
                </div>
              </div>
            </div>

            <p className="quick-fix-disclaimer">
              Suggested code is a general example, not an automatic
              replacement. Review it before applying any changes.
            </p>

            {copiedItem === 'error' && (
              <p role="alert">
                Copy failed. Please select and copy the text manually.
              </p>
            )}
          </section>

          {/* About this issue and affected users */}
          <div className="issue-details-grid">
            {/* About this issue */}
            <section className="issue-details-card">
              <h3>About this issue</h3>

              <p>
                {issue.explanation ||
                  issue.description ||
                  'No additional explanation is available.'}
              </p>

              <h4>Related WCAG criteria</h4>

              <div className="issue-details-tags">
                {wcagCriteria.length > 0 ? (
                  wcagCriteria.map((criterion) => (
                    <span
                      className="issue-details-tag"
                      key={criterion}
                    >
                      WCAG {criterion}
                    </span>
                  ))
                ) : (
                  <p>No WCAG criteria available.</p>
                )}
              </div>
            </section>

            {/* Potentially affected users */}
            <section className="issue-details-card">
              <h3>Potentially affected users</h3>

              <p>
                This issue may create accessibility barriers
                for the following user groups.
              </p>

              <div className="issue-details-tags">
                {affectedGroups.length > 0 ? (
                  affectedGroups.map((group) => (
                    <span
                      className="issue-details-user-tag"
                      key={group}
                    >
                      {userGroupNames[group] || group}
                    </span>
                  ))
                ) : (
                  <p>No user group mapping available.</p>
                )}
              </div>

              <p className="issue-details-helper">
                These mappings indicate potential impact,
                not a confirmed experience for every user.
              </p>
            </section>
          </div>

          {/* Detailed Remediation */}
          <section className="issue-details-card issue-details-remediation">
            <h3>Detailed remediation</h3>

            <p>
              {issue.remediation ||
                'Review the affected element and follow the related accessibility guidance.'}
            </p>

            <h4>Affected elements</h4>

            <p className="issue-details-helper">
              {totalAffectedElements} element(s) detected.
            </p>

            {/* First element is already shown above */}
            {affectedElements.length > 0 && (
              <p className="issue-details-helper">
                Element 1 is shown in the Quick Fix Guide above.
              </p>
            )}

            {/* Show additional elements only */}
            {additionalElements.length > 0 && (
              <div className="issue-details-additional-elements">
                <h4>Additional affected elements</h4>

                <p className="issue-details-helper">
                  Review and fix each additional element separately.
                  The suggested fix above applies to the first element
                  and may not be suitable for every element.
                </p>

                {additionalElements.map((element, index) => (
                  <div
                    className="issue-details-element"
                    key={`${issue.id}-${index + 1}`}
                  >
                    <p className="issue-details-element-title">
                      Element {index + 2}
                    </p>

                    <p className="issue-details-helper">
                      Selector: {formatSelector(element.target)}
                    </p>

                    <pre className="issue-details-html">
                      <code>
                        {element.html || 'HTML unavailable'}
                      </code>
                    </pre>

                    {element.failureSummary && (
                      <p className="issue-details-failure">
                        {element.failureSummary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {affectedElements.length === 0 && (
              <p className="issue-details-helper">
                No affected HTML elements were returned.
              </p>
            )}

            {issue.helpUrl && (
              <a
                href={issue.helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="results-guidance-link"
              >
                View accessibility guidance →
              </a>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default IssueDetails;
