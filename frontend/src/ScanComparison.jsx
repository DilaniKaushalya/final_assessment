import { useState } from 'react';
import Sidebar from './components/Sidebar';
import './Dashboard.css';
import './ScanComparison.css';

function ScanComparison({
  user,
  results,
  backPage,
  onBack,
  onDashboard,
  onNewScan,
  onScanHistory,
  onLogout,
}) {
  const [selectedStatus, setSelectedStatus] = useState('All');

  const comparison = results?.comparison;
  const summary = comparison?.summary;

  // Combine the three comparison categories.
  const allIssues = [
    ...(comparison?.resolvedIssues || []),
    ...(comparison?.remainingIssues || []),
    ...(comparison?.newIssues || []),
  ];

  // Filter issues according to their comparison status.
  const filteredIssues = allIssues.filter(
    (issue) =>
      selectedStatus === 'All' ||
      issue.status === selectedStatus
  );

  const statusOptions = [
    'All',
    'Resolved',
    'Remaining',
    'New',
  ];

  const activePage =
    backPage === 'scanHistory'
      ? 'scanHistory'
      : 'newScan';

  return (
    <div className="dashboard-layout">

      <Sidebar
        activePage={activePage}
        onDashboard={onDashboard}
        onNewScan={onNewScan}
        onScanHistory={onScanHistory}
        onLogout={onLogout}
      />

      <div className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Assessment / Comparison
            </p>

            <h1>Re-scan comparison</h1>
          </div>

          <div className="dashboard-user">
            <span>{user?.fullName || 'Developer'}</span>
            <span aria-hidden="true">⌄</span>
          </div>
        </header>

        <main className="dashboard-content comparison-content">

          <button
            type="button"
            className="comparison-back-button"
            onClick={onBack}
          >
            ← Back to assessment results
          </button>

          <p className="dashboard-welcome">
            Compare previous and current accessibility
            findings to track remediation progress.
          </p>

          {!summary ? (
            <section className="comparison-panel">
              <h2>Comparison unavailable</h2>

              <p>
                No comparison results are available for
                this assessment.
              </p>
            </section>
          ) : (
            <>
              {/* Website and scan information */}
              <section className="comparison-website">
                <div>
                  <h2>{results.url}</h2>

                  <p>{results.pageTitle}</p>

                  <span>
                    Scan #{results.previousScanId}
                    {' compared with scan #'}
                    {results.scanId}
                  </span>
                </div>

                <span className="comparison-completed">
                  Re-scan completed
                </span>
              </section>

              {/* Previous and current scan totals */}
              <section
                className="comparison-total-grid"
                aria-label="Scan totals"
              >
                <div className="comparison-stat-card">
                  <span>Previous issue types</span>
                  <strong>{summary.previousTotal}</strong>
                </div>

                <div className="comparison-stat-card">
                  <span>Current issue types</span>
                  <strong>{summary.currentTotal}</strong>
                </div>
              </section>

              {/* Comparison status summary */}
              <section
                className="comparison-status-grid"
                aria-label="Comparison summary"
              >
                <div className="comparison-stat-card">
                  <span>Resolved issues</span>

                  <strong className="comparison-green">
                    {summary.resolvedCount}
                  </strong>

                  <small>
                    No longer detected
                  </small>
                </div>

                <div className="comparison-stat-card">
                  <span>Remaining issues</span>

                  <strong className="comparison-orange">
                    {summary.remainingCount}
                  </strong>

                  <small>
                    Still detected
                  </small>
                </div>

                <div className="comparison-stat-card">
                  <span>New issues</span>

                  <strong className="comparison-red">
                    {summary.newCount}
                  </strong>

                  <small>
                    Newly detected
                  </small>
                </div>
              </section>

              {/* Overall change in detected issues */}
              <section className="comparison-progress">
                <h2>Assessment progress</h2>

                <p>
                  {summary.netIssueReduction > 0
                    ? `${summary.netIssueReduction} fewer issue types detected.`
                    : summary.netIssueReduction < 0
                    ? `${Math.abs(summary.netIssueReduction)} more issue types detected.`
                    : 'No net change in the number of detected issue types.'}
                </p>
              </section>

              {/* Comparison details */}
              <section className="comparison-panel">
                <h2>Issue comparison</h2>

                <p className="comparison-description">
                  Review how each detected accessibility
                  issue type has changed between scans.
                </p>

                <div
                  className="comparison-filters"
                  role="group"
                  aria-label="Filter comparison results"
                >
                  {statusOptions.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={
                        selectedStatus === status
                          ? 'comparison-filter active'
                          : 'comparison-filter'
                      }
                      aria-pressed={selectedStatus === status}
                      onClick={() => setSelectedStatus(status)}
                    >
                      {status === 'All'
                        ? 'All issues'
                        : status}
                    </button>
                  ))}
                </div>

                <p
                  className="comparison-result-count"
                  role="status"
                >
                  Showing {filteredIssues.length} of{' '}
                  {allIssues.length} issue types
                </p>

                {filteredIssues.length === 0 ? (
                  <div className="comparison-empty">
                    <h3>No issues in this category</h3>

                    <p>
                      Select another status to review
                      the comparison results.
                    </p>
                  </div>
                ) : (
                  <div className="comparison-table-wrapper">
                    <table className="comparison-table">
                      <thead>
                        <tr>
                          <th scope="col">Issue</th>
                          <th scope="col">Priority</th>
                          <th scope="col">Previous elements</th>
                          <th scope="col">Current elements</th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredIssues.map((issue) => (
                          <tr key={issue.id}>
                            <td>
                              <strong>
                                {issue.help || issue.id}
                              </strong>

                              <small>{issue.id}</small>
                            </td>

                            <td>
                              <span
                                className={`comparison-badge ${
                                  issue.priority?.toLowerCase() || ''
                                }`}
                              >
                                {issue.priority || 'Unclassified'}
                              </span>
                            </td>

                            <td>
                              {issue.previousAffectedElements}
                            </td>

                            <td>
                              {issue.currentAffectedElements}
                            </td>

                            <td>
                              <span
                                className={`comparison-badge ${
                                  issue.status.toLowerCase()
                                }`}
                              >
                                {issue.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Explain the limitations of the comparison */}
              <section className="comparison-note">
                <strong>About these results</strong>

                <p>
                  Comparisons are based on detected
                  accessibility rule types and affected
                  element counts. A resolved issue means
                  that the rule violation was not detected
                  during the current scan. Manual testing
                  is still required to confirm accessibility.
                </p>
              </section>
            </>
          )}

        </main>
      </div>
    </div>
  );
}

export default ScanComparison;