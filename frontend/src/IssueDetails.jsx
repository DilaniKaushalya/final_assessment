
import { useState } from 'react';
import DashboardLayout from './components/DashboardLayout';
import './Dashboard.css';
import './IssueDetails.css';

const userGroupNames = {
  B: 'Blind / Screen reader users',
  LV: 'Low vision / Colour vision users',
  M: 'Motor impairment users',
  C: 'Cognitive / Learning disability users',
};

function IssueDetails({
  user,
  issue,
  websiteUrl,
  backPage,
  onBack,
  onDashboard,
  onNewScan,
  onScanHistory,
  onReports,
  onSettings,
  onLogout,
}) {
  const [copiedItem, setCopiedItem] = useState('');
  const [selectedElementIndex, setSelectedElementIndex] = useState(0);

  const activePage =
    backPage === 'reports'
      ? 'reports'
      : backPage === 'scanHistory'
        ? 'scanHistory'
        : 'newScan';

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

  const priority = issue.priority || 'Unclassified';
  const affectedGroups = issue.affectedUserGroups || [];
  const wcagCriteria = issue.wcagCriteria || [];
  const affectedElements = issue.elements || [];

  const activeElementIndex =
    selectedElementIndex < affectedElements.length
      ? selectedElementIndex
      : 0;

  const selectedElement = affectedElements[activeElementIndex];
const visualLocation = selectedElement?.visualLocation;

const visualScreenshot = visualLocation?.screenshot;

const hasVisualScreenshot =
  typeof visualScreenshot === 'string' &&
  visualScreenshot.startsWith('data:image/jpeg;base64,');
  const affectedPageUrl =
    selectedElement?.pageUrl ||
    issue.pageUrl ||
    websiteUrl ||
    '';

  const affectedPageTitle =
    selectedElement?.pageTitle ||
    issue.pageTitle ||
    'Affected website page';

  const hasRecordedPageUrl = Boolean(
    selectedElement?.pageUrl || issue.pageUrl
  );

  const canOpenPage = /^https?:\/\//i.test(affectedPageUrl);

  const elementSelector = Array.isArray(selectedElement?.target)
    ? selectedElement.target.join(' → ')
    : selectedElement?.target || '';

  const originalCode =
    selectedElement?.html || 'HTML element unavailable';

  // Support individual remediation and older saved scans.
  const availableCode =
    selectedElement?.codeExample ||
    (activeElementIndex === 0 ? issue.codeExample : '');

  const suggestedCode =
    availableCode ||
    'No individual code example available. Please re-scan the website.';

  const selectedRemediation =
    selectedElement?.remediation ||
    (activeElementIndex === 0 ? issue.remediation : '') ||
    'Individual remediation is unavailable. Re-scan the website to generate updated guidance.';

  const totalAffectedElements =
    issue.totalAffectedElements ?? affectedElements.length;

  async function copyToClipboard(text, item) {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(item);
    } catch {
      setCopiedItem('error');
    }
  }

  return (
    <DashboardLayout
      title="Issue details"
      activePage={activePage}
      user={user}
      onDashboard={onDashboard}
      onNewScan={onNewScan}
      onScanHistory={onScanHistory}
      onReports={onReports}
      onSettings={onSettings}
      onLogout={onLogout}
    >
      <main className="dashboard-content issue-details-content">

        {/* Back navigation */}
        <button
          type="button"
          className="id-back"
          onClick={onBack}
        >
          ← Back to assessment results
        </button>

        {/* Issue summary */}
        <section
          className="id-card"
          aria-labelledby="id-issue-title"
        >
          <div className="id-row">
            <h2 id="id-issue-title">
              {issue.help || issue.id}
            </h2>

            <span
              className={`id-priority ${priority.toLowerCase()}`}
            >
              {priority} priority
            </span>
          </div>

          <p>
            {issue.explanation ||
              issue.description ||
              'No explanation available.'}
          </p>

          <div className="id-meta">
            <div>
              <h3 className="id-meta-heading">
                Related WCAG criteria
              </h3>

              <div className="id-tags">
                {wcagCriteria.length > 0
                  ? wcagCriteria.map((criterion) => (
                      <span key={criterion}>
                        WCAG {criterion}
                      </span>
                    ))
                  : 'No criteria mapped'}
              </div>
            </div>

            <div>
              <h3 className="id-meta-heading">
                Potentially affected users
              </h3>

              <div className="id-tags">
                {affectedGroups.length > 0
                  ? affectedGroups.map((group) => (
                      <span key={group}>
                        {userGroupNames[group] || group}
                      </span>
                    ))
                  : 'No user group mapping available'}
              </div>
            </div>
          </div>
        </section>

        {/* Issue location */}
        <section
          className="id-card"
          aria-labelledby="id-location-title"
        >
          <div className="id-row">
            <h3 id="id-location-title">
              Issue location
            </h3>

            <span className="id-muted">
              {totalAffectedElements}{' '}
              affected {totalAffectedElements === 1
                ? 'element'
                : 'elements'}
            </span>
          </div>

          {/* Show only when multiple elements exist */}
          {affectedElements.length > 1 && (
            <div className="id-selection">
              <label htmlFor="affected-element-select">
                Select affected element
              </label>

              <select
                id="affected-element-select"
                value={activeElementIndex}
                onChange={(event) => {
                  setSelectedElementIndex(
                    Number(event.target.value)
                  );
                  setCopiedItem('');
                }}
              >
                {affectedElements.map((element, index) => (
                  <option key={index} value={index}>
                    Element {index + 1} of{' '}
                    {affectedElements.length}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Exact affected page */}
          <div className="id-page">
            <h4>
              {hasRecordedPageUrl
                ? 'Affected page'
                : 'Submitted page'}
            </h4>

            <strong>{affectedPageTitle}</strong>

            <p className="id-url">
              {affectedPageUrl || 'Page URL unavailable'}
            </p>

            {!hasRecordedPageUrl && (
              <p>
                Re-scan to record the actual affected page URL.
              </p>
            )}

            <div className="id-actions">
              {canOpenPage && (
                <a
                  className="id-button"
                  href={affectedPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open page ↗
                </a>
              )}

              <button
                className="id-button"
                type="button"
                disabled={!affectedPageUrl}
                onClick={() =>
                  copyToClipboard(affectedPageUrl, 'page-url')
                }
              >
                {copiedItem === 'page-url'
                  ? 'Copied!'
                  : 'Copy URL'}
              </button>
            </div>
          </div>
          {/* Visual issue location */}
            <div className="id-visual-location">
              <h4>Visual issue location</h4>

              {visualLocation?.section && (
                <div className="id-visual-meta">
                  <span>
                    <strong>Section:</strong> {visualLocation.section}
                  </span>

                  {visualLocation.tagName && (
                    <span>
                      <strong>Element:</strong> {visualLocation.tagName}
                    </span>
                  )}
                </div>
              )}

              {hasVisualScreenshot ? (
                <figure className="id-visual-preview">
                  <img
                    src={visualScreenshot}
                    alt={`Screenshot highlighting the affected ${
                      visualLocation.tagName || 'element'
                    } in the ${
                      visualLocation.section || 'page'
                    } section.`}
                    loading="lazy"
                  />

                  <figcaption>
                    The red outline indicates the affected element
                    at the time of assessment.
                  </figcaption>
                </figure>
              ) : (
                <p className="id-visual-unavailable">
                  Visual preview unavailable. Use the element
                  selector below to locate the issue.
                </p>
              )}
            </div>
          {/* Element selector */}
          <div className="id-code-box">
            <div className="id-code-header">
              <strong>Element selector</strong>

              <button
                className="id-button"
                type="button"
                disabled={!elementSelector}
                onClick={() =>
                  copyToClipboard(elementSelector, 'selector')
                }
              >
                {copiedItem === 'selector'
                  ? 'Copied!'
                  : 'Copy selector'}
              </button>
            </div>

            <pre
              tabIndex={0}
              aria-label="Element selector"
            >
              <code>
                {elementSelector || 'Selector unavailable'}
              </code>
            </pre>
          </div>

          <p className="id-muted">
            Open the page and search for the selector in
            browser developer tools. Nested frame or shadow
            DOM targets may require additional inspection.
          </p>
        </section>

        {/* Recommended fix */}
        <section
          className="id-card"
          aria-labelledby="id-fix-title"
        >
          <h3 id="id-fix-title">
            Recommended fix
          </h3>

          <p>{selectedRemediation}</p>

          {/* Suggested code */}
          <div className="id-code-box id-suggested">
            <div className="id-code-header">
              <strong>Suggested code</strong>

              <button
                className="id-button"
                type="button"
                disabled={!availableCode}
                onClick={() =>
                  copyToClipboard(availableCode, 'fix')
                }
              >
                {copiedItem === 'fix'
                  ? 'Copied!'
                  : 'Copy code'}
              </button>
            </div>

            <pre
              tabIndex={0}
              aria-label="Suggested code"
            >
              <code>{suggestedCode}</code>
            </pre>
          </div>

          {/* Collapsible original HTML */}
          <details
            key={`original-${activeElementIndex}`}
            className="id-details"
          >
            <summary>View original HTML</summary>

            <pre
              tabIndex={0}
              aria-label="Original HTML"
            >
              <code>{originalCode}</code>
            </pre>
          </details>

          {/* Collapsible technical details */}
          <details
            key={`technical-${activeElementIndex}`}
            className="id-details"
          >
            <summary>Technical details</summary>

            <p>
              <strong>Rule ID:</strong>{' '}
              {issue.id || 'Unavailable'}
            </p>

            {selectedElement?.failureSummary && (
              <p className="id-failure">
                {selectedElement.failureSummary}
              </p>
            )}

            <p>
              User group mappings indicate potential impact,
              not a confirmed experience for every user.
            </p>

            {issue.helpUrl &&
              /^https?:\/\//i.test(issue.helpUrl) && (
                <a
                  href={issue.helpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="id-guidance-link"
                >
                  View accessibility guidance ↗
                </a>
              )}
          </details>

          {/* Remediation note */}
          <p className="id-note">
            Review and adapt the suggested code before applying
            it. Re-scan to verify the change.
          </p>

          {/* Accessible clipboard feedback */}
          <p role="status" className="id-sr-only">
            {copiedItem && copiedItem !== 'error'
              ? 'Copied to clipboard.'
              : ''}
          </p>

          {copiedItem === 'error' && (
            <p role="alert">
              Copy failed. Please select and copy the text manually.
            </p>
          )}
        </section>
      </main>
    </DashboardLayout>
  );
}

export default IssueDetails;
