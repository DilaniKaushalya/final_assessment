
import './Dashboard.css';
import './ScanResults.css';

// Sidebar navigation items
const navigationItems = [
  { label: 'Overview', icon: '◫' },
  { label: 'New Scan', icon: '⌕' },
  { label: 'Scan History', icon: '◷' },
  { label: 'Reports', icon: '▤' },
  { label: 'Settings', icon: '⚙' },
];

// Names used for affected user groups
const userGroupNames = {
  B: 'Blind / screen reader',
  LV: 'Low vision / colour vision',
  M: 'Motor impairment',
  C: 'Cognitive / learning',
};

// Display high-priority issues first
const priorityOrder = {
  High: 1,
  Medium: 2,
  Low: 3,
};

function ScanResults({ results, onBack, onViewIssue }) {
  const violations = results?.violations || [];

  // Count detected issue types by priority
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

  // Sort issues by priority
  const sortedViolations = [...violations].sort(
    (first, second) =>
      (priorityOrder[first.priority] || 4) -
      (priorityOrder[second.priority] || 4)
  );

  // Convert user group codes into readable names
  function getUserGroups(groups = []) {
    if (!groups.length) {
      return 'Not specified';
    }

    return groups
      .map((group) => userGroupNames[group] || group)
      .join(', ');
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
          {navigationItems.map((item) => {
            const canNavigate =
              item.label === 'Overview' ||
              item.label === 'New Scan';

            return (
              <button
                key={item.label}
                type="button"
                className={`dashboard-nav-item ${
                  item.label === 'New Scan' ? 'active' : ''
                }`}
                onClick={canNavigate ? onBack : undefined}
                disabled={!canNavigate}
              >
                <span aria-hidden="true">
                  {item.icon}
                </span>

                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="results-sidebar-footer">
          <button
            type="button"
            className="dashboard-logout"
            onClick={onBack}
          >
            <span aria-hidden="true">←</span>
            Back to Dashboard
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Developer workspace
            </p>

            <h1>Assessment results</h1>
          </div>

          <div className="dashboard-user">
            <span>Developer</span>
            <span aria-hidden="true">⌄</span>
          </div>
        </header>

        <main className="dashboard-content results-dashboard-content">
          <p className="dashboard-welcome">
            Review findings, priorities and potentially
            affected user groups.
          </p>

          {/* Website information */}
          <section className="results-website-bar">
            <div className="results-website-name">
              <strong>
                {results?.url || 'Unknown website'}
              </strong>

              {results?.pageTitle && (
                <span>{results.pageTitle}</span>
              )}
            </div>

            <div className="results-website-actions">
              <span className="results-completed-badge">
                Completed
              </span>

              <button
                type="button"
                className="results-rescan-button"
                onClick={onBack}
              >
                New scan
              </button>
            </div>
          </section>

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

          {/* Accessibility issues table */}
          <section className="results-table-panel">
            <h2>Detected accessibility issues</h2>

            {sortedViolations.length === 0 ? (
              <div className="results-empty-state">
                <h3>
                  No selected accessibility violations detected
                </h3>

                <p>
                  The automated scan did not detect violations
                  among the ten selected rules. Manual accessibility
                  testing is still recommended.
                </p>
              </div>
            ) : (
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
                    {sortedViolations.map((issue) => (
                      <tr key={issue.id}>
                        {/* Issue information */}
                        <td>
                          <strong>
                            {issue.help || issue.id}
                          </strong>

                          <small>
                            {issue.totalAffectedElements || 0}
                            {' '}affected elements
                          </small>
                        </td>

                        {/* Priority */}
                        <td>
                          <span
                            className={`results-table-badge ${
                              issue.priority?.toLowerCase() || ''
                            }`}
                          >
                            {issue.priority || 'Unclassified'}
                          </span>
                        </td>

                        {/* Affected users */}
                        <td className="results-users-cell">
                          {getUserGroups(
                            issue.affectedUserGroups
                          )}
                        </td>

                        {/* WCAG criteria */}
                        <td className="results-wcag-cell">
                          {issue.wcagCriteria?.join(', ') ||
                            'Best practice'}
                        </td>

                        {/* Open separate issue details page */}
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
      </div>
    </div>
  );
}

export default ScanResults;
