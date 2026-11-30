import { useState } from 'react';
import DashboardLayout from './components/DashboardLayout';
import { generateReport } from './utils/generateReport';
import './Dashboard.css';
import './ScanResults.css';

// Readable names for affected user groups.
const userGroupNames = {
  B: 'Blind / screen reader',
  LV: 'Low vision / colour vision',
  M: 'Motor impairment',
  C: 'Cognitive / learning',
};

// Display high-priority issues first.
const priorityOrder = {
  High: 1,
  Medium: 2,
  Low: 3,
};

function ScanResults({
  user,
  results,
  backPage,
  onBack,
  onDashboard,
  onNewScan,
  onScanHistory,
  onReports,
  onSettings,
  onViewIssue,
  onRescanComplete,
  onViewComparison,
  onLogout,
}) {
  const violations = results?.violations || [];

  const [selectedPriority, setSelectedPriority] =
    useState('All');

  const [selectedUserGroup, setSelectedUserGroup] =
    useState('All');

  const [rescanning, setRescanning] = useState(false);
  const [rescanError, setRescanError] = useState('');
  const [reportError, setReportError] = useState('');

  // Highlight the relevant sidebar menu.
  const activePage =
  backPage === 'reports'
    ? 'reports'
    : backPage === 'scanHistory'
      ? 'scanHistory'
      : 'newScan';

  // Count all detected issue types by priority.
  const priorityCounts = {
    High: violations.filter(
      (issue) => issue.priority === 'High'
    ).length,

    Medium: violations.filter(
      (issue) => issue.priority === 'Medium'
    ).length,

    Low: violations.filter(
      (issue) => issue.priority === 'Low'
    ).length,
  };

  // Sort detected issues by priority.
  const sortedViolations = [...violations].sort(
    (first, second) =>
      (priorityOrder[first.priority] || 4) -
      (priorityOrder[second.priority] || 4)
  );

  // Apply both filters to the detected issues.
  const filteredViolations = sortedViolations.filter(
    (issue) => {
      const matchesPriority =
        selectedPriority === 'All' ||
        issue.priority === selectedPriority;

      const matchesUserGroup =
        selectedUserGroup === 'All' ||
        (issue.affectedUserGroups || []).includes(
          selectedUserGroup
        );

      return matchesPriority && matchesUserGroup;
    }
  );
// Re-scan the current website and compare the results.
async function handleRescan() {
  if (rescanning) {
    return;
  }

  if (!results?.scanId) {
    setRescanError('Unable to find the original scan.');
    return;
  }

  setRescanning(true);
  setRescanError('');

  try {
    const response = await fetch(
      `http://localhost:5000/api/scan/rescan/${results.scanId}`,
      {
        method: 'POST',
        credentials: 'include',
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || 'Unable to re-scan the website.'
      );
    }

    onRescanComplete(data.data);

  } catch (error) {
    setRescanError(
      error.message || 'Something went wrong. Please try again.'
    );
  } finally {
    setRescanning(false);
  }
}
  // Download the complete assessment, regardless of active filters.
  function handleDownloadReport() {
    setReportError('');

    try {
      generateReport(results);
    } catch (error) {
      setReportError(error.message || 'Unable to generate the report.');
    }
  }

  // Restore the complete list of issues.
  function resetFilters() {
    setSelectedPriority('All');
    setSelectedUserGroup('All');
  }


  // Convert user group codes into readable names.
  function getUserGroups(groups = []) {
    if (!groups.length) {
      return 'Not specified';
    }

    return groups
      .map((group) => userGroupNames[group] || group)
      .join(', ');
  }

 return (
  <DashboardLayout
    title="Assessment results"
    activePage={activePage}
    user={user}
    onDashboard={onDashboard}
    onNewScan={onNewScan}
    onScanHistory={onScanHistory}
    onReports={onReports}
    onSettings={onSettings}
    onLogout={onLogout}
    disabled={rescanning}
  >
    <main className="dashboard-content results-dashboard-content">

          {/* Return to the previous page */}
          <button
            type="button"
            className="results-back-button"
            onClick={onBack}
          >
            <span aria-hidden="true">← </span>

            {backPage === 'reports'
  ? 'Back to Reports'
  : backPage === 'scanHistory'
    ? 'Back to Scan History'
    : 'Back to Dashboard'}
          </button>

          <p className="dashboard-welcome">
            Review findings, priorities and potentially
            affected user groups.
          </p>

          {/* Scanned website information */}
          <section className="results-website-bar">
            <div className="results-website-name">
              <strong>
                {results?.url || 'Unknown website'}
              </strong>

              {results?.pageTitle && (
                <span>{results.pageTitle}</span>
              )}

              {results?.createdAt && (
                <span>
                  Scanned on{' '}
                  {new Date(
                    results.createdAt.replace(' ', 'T') + 'Z'
                  ).toLocaleString()}
                </span>
              )}
            </div>

            <div className="results-website-actions">
              <span className="results-completed-badge">
                Completed
              </span>
{results?.comparison && (
  <button
    type="button"
    className="results-comparison-button"
    onClick={onViewComparison}
    disabled={rescanning || !onViewComparison}
  >
    View Comparison
  </button>
)}
              <button
  type="button"
  className="results-rescan-button"
  onClick={handleRescan}
  disabled={rescanning || !results?.scanId || !onRescanComplete}
>
  {rescanning ? 'Re-scanning...' : 'Re-scan Website'}
</button>
              <button
                type="button"
                className="results-download-button"
                onClick={handleDownloadReport}
                disabled={rescanning || !Array.isArray(results?.violations)}
              >
                Download Report
              </button>
            </div>
          </section>

{/* Re-scan progress message */}
{rescanning && (
  <div
    className="results-rescan-loading"
    role="status"
    aria-live="polite"
  >
    <span
      className="results-rescan-spinner"
      aria-hidden="true"
    />

    <div>
      <strong>Re-scanning website...</strong>

      <p>
        Please wait while AccessPilot checks the website
        and compares the accessibility results.
      </p>
    </div>
  </div>
)}

{/* Re-scan error message */}
{rescanError && (
  <div
    className="results-rescan-error"
    role="alert"
  >
    {rescanError}
  </div>
)}

          {reportError && (
            <div className="results-rescan-error" role="alert">
              {reportError}
            </div>
          )}

          {/* Priority summary */}
          <section
            className="results-priority-stats"
            aria-label="Issues by priority"
          >
            <div className="results-priority-stat">
              <strong className="stat-red">
                {priorityCounts.High}
              </strong>

              <span>High priority</span>
            </div>

            <div className="results-priority-stat">
              <strong className="stat-orange">
                {priorityCounts.Medium}
              </strong>

              <span>Medium priority</span>
            </div>

            <div className="results-priority-stat">
              <strong className="stat-green">
                {priorityCounts.Low}
              </strong>

              <span>Low priority</span>
            </div>
          </section>

          {/* Detected accessibility issues */}
          <section className="results-table-panel">
            <h2>Detected accessibility issues</h2>

            {/* Filter controls */}
            <div className="results-filter-bar">

              <div className="results-filter-field">
                <label htmlFor="priority-filter">
                  Priority
                </label>

                <select
                  id="priority-filter"
                  value={selectedPriority}
                  onChange={(event) =>
                    setSelectedPriority(event.target.value)
                  }
                >
                  <option value="All">
                    All priorities
                  </option>

                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="results-filter-field">
                <label htmlFor="user-group-filter">
                  Affected user group
                </label>

                <select
                  id="user-group-filter"
                  value={selectedUserGroup}
                  onChange={(event) =>
                    setSelectedUserGroup(event.target.value)
                  }
                >
                  <option value="All">
                    All user groups
                  </option>

                  {Object.entries(userGroupNames).map(
                    ([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    )
                  )}
                </select>
              </div>

              <button
                type="button"
                className="results-reset-filters"
                onClick={resetFilters}
                disabled={
                  selectedPriority === 'All' &&
                  selectedUserGroup === 'All'
                }
              >
                Reset filters
              </button>

            </div>

            {/* Announce the filtered result count */}
            <p
              className="results-filter-count"
              role="status"
              aria-live="polite"
            >
              Showing {filteredViolations.length} of{' '}
              {violations.length} detected issue types
            </p>

            {/* Handle empty scan results */}
            {violations.length === 0 ? (
              <div className="results-empty-state">
                <h3>
                  No selected accessibility violations detected
                </h3>

              <p>
                The automated scan did not detect violations
                among the selected accessibility rules. Manual
                accessibility testing is still recommended.
              </p>
              </div>

            ) : filteredViolations.length === 0 ? (

              /* Handle empty filtered results */
              <div className="results-empty-state">
                <h3>No matching issues</h3>

                <p>
                  No detected issues match the selected
                  priority and affected user group.
                </p>

                <button
                  type="button"
                  className="results-reset-filters"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              </div>

            ) : (

              /* Display matching accessibility issues */
              <div className="results-table-wrapper">
                <table className="results-data-table">
                  <thead>
                    <tr>
                      <th scope="col">Issue</th>
                      <th scope="col">Priority</th>
                      <th scope="col">Affected users</th>
                      <th scope="col">WCAG</th>

                      <th scope="col">
                        <span className="results-visually-hidden">
                          Actions
                        </span>
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredViolations.map((issue) => (
                      <tr key={issue.id}>

                        <td>
                          <strong>
                            {issue.help || issue.id}
                          </strong>

                          <small>
                            {issue.totalAffectedElements || 0}
                            {' '}
                            {issue.totalAffectedElements === 1
                              ? 'affected element'
                              : 'affected elements'}
                          </small>
                        </td>

                        <td>
                          <span
                            className={`results-table-badge ${
                              issue.priority?.toLowerCase() || ''
                            }`}
                          >
                            {issue.priority || 'Unclassified'}
                          </span>
                        </td>

                        <td className="results-users-cell">
                          {getUserGroups(
                            issue.affectedUserGroups
                          )}
                        </td>

                        <td className="results-wcag-cell">
                          {issue.wcagCriteria?.join(', ') ||
                            'Best practice'}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="results-view-button"
                            onClick={() => onViewIssue(issue)}
                            aria-label={`View details for ${
                              issue.help || issue.id
                            }`}
                          >
                            View →
                          </button>
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

            </main>
  </DashboardLayout>
  );
}

export default ScanResults;
