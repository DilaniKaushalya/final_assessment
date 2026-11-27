import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import './Dashboard.css';

function Dashboard({
  user,
  onLogout,
  onScanComplete,
  onNewScan,
  onScanHistory,
}) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  // Load the user's saved accessibility assessments.
  useEffect(() => {
    const controller = new AbortController();

    async function loadAssessments() {
      setLoading(true);
      setDashboardError('');

      try {
        const response = await fetch(
          'http://localhost:5000/api/scan/history',
          {
            credentials: 'include',
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Unable to load assessments.'
          );
        }

        if (!Array.isArray(result.data)) {
          throw new Error('Invalid assessment data.');
        }

        setAssessments(result.data);

      } catch (error) {
        if (error.name !== 'AbortError') {
          setDashboardError(
            error.message || 'Unable to load dashboard data.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAssessments();

    return () => controller.abort();
  }, []);

  // Calculate statistics using saved assessments.
  const totalScans = assessments.length;

  const totalIssues = assessments.reduce(
    (total, assessment) =>
      total + Number(assessment.total_violations || 0),
    0
  );

  const completedRescans = assessments.filter(
    (assessment) => assessment.previous_scan_id != null
  ).length;

  // The history API returns the newest assessment first.
  const latestAssessment = assessments[0];

  const latestIssues = Number(
    latestAssessment?.total_violations || 0
  );

  // Display the five most recent assessments.
  const recentAssessments = assessments.slice(0, 5);

  // Priority distribution for the latest assessment.
  const priorityCounts = {
    High: Number(latestAssessment?.high_priority || 0),
    Medium: Number(latestAssessment?.medium_priority || 0),
    Low: Number(latestAssessment?.low_priority || 0),
  };

  function getPercentage(count) {
    if (latestIssues === 0) {
      return 0;
    }

    return Math.round((count / latestIssues) * 100);
  }

  // Convert the saved UTC date into local time.
  function formatDate(date) {
    if (!date) {
      return 'Not available';
    }

    return new Date(
      date.replace(' ', 'T') + 'Z'
    ).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  // Avoid displaying misleading zero values if loading fails.
  function displayStat(value) {
    return loading || dashboardError ? '—' : value;
  }

  // Display feedback when a scan cannot be completed.
  function showScanMessage(message, type = 'error') {
    setScanMessage(message);
    setMessageType(type);
  }

  // Start a new accessibility assessment.
  async function handleStartScan(event) {
    event.preventDefault();

    if (scanning) {
      return;
    }

    const url = websiteUrl.trim();

    if (!url) {
      showScanMessage('Please enter a website URL.');
      return;
    }

    setScanning(true);
    setScanMessage('');
    setMessageType('');

    try {
      const response = await fetch(
        'http://localhost:5000/api/scan',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ url }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to scan this website.'
        );
      }

      onScanComplete(data.data);

    } catch (error) {
      showScanMessage(
        error.message ||
          'Something went wrong. Please try again.'
      );
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="dashboard-layout">

      {/* Shared sidebar */}
      <Sidebar
        activePage="dashboard"
        onDashboard={() => {}}
        onNewScan={scanning ? undefined : onNewScan}
        onScanHistory={scanning ? undefined : onScanHistory}
        onLogout={onLogout}
      />

      <div className="dashboard-main">

        {/* Dashboard header */}
        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Developer workspace
            </p>

            <h1>Dashboard</h1>
          </div>

          <div className="dashboard-user">
            <span>{user?.fullName || 'Developer'}</span>
            <span aria-hidden="true">⌄</span>
          </div>
        </header>

        <main className="dashboard-content">

          <p className="dashboard-welcome">
            Welcome back! Here is your accessibility
            assessment overview.
          </p>

          {/* Dashboard loading and error messages */}
          {loading && (
            <p
              className="dashboard-data-loading"
              role="status"
            >
              Loading your assessment overview...
            </p>
          )}

          {dashboardError && (
            <p
              className="dashboard-data-error"
              role="alert"
            >
              {dashboardError}
            </p>
          )}

          {/* Assessment statistics */}
          <section
            className="dashboard-stats"
            aria-label="Assessment statistics"
          >
            <div className="dashboard-stat-card">
              <strong className="stat-blue">
                {displayStat(totalScans)}
              </strong>

              <span>Total scans</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-red">
                {displayStat(totalIssues)}
              </strong>

              <span>Total detected issue types</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-green">
                {displayStat(completedRescans)}
              </strong>

              <span>Re-scans completed</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-orange">
                {displayStat(latestIssues)}
              </strong>

              <span>Latest scan issues</span>
            </div>
          </section>

          {/* Recent assessments and priority overview */}
          <section className="dashboard-overview">

            <div className="dashboard-panel assessments-panel">

              <div className="dashboard-panel-heading">
                <h2>Recent assessments</h2>

                <button
                  type="button"
                  className="dashboard-view-history"
                  onClick={onScanHistory}
                  disabled={scanning}
                >
                  View all
                </button>
              </div>

              {loading ? (
                <p className="dashboard-empty-message">
                  Loading assessments...
                </p>
              ) : dashboardError ? (
                <p className="dashboard-empty-message">
                  Assessment history is unavailable.
                </p>
              ) : recentAssessments.length === 0 ? (
                <div className="dashboard-empty-message">
                  <strong>No assessments yet</strong>

                  <p>
                    Start your first accessibility scan
                    to see your results here.
                  </p>
                </div>
              ) : (
                <div className="dashboard-table-wrapper">
                  <table className="dashboard-table">

                    <thead>
                      <tr>
                        <th scope="col">Website</th>
                        <th scope="col">Date</th>
                        <th scope="col">Issues</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentAssessments.map((assessment) => (
                        <tr key={assessment.id}>

                          <td>
                            <span className="dashboard-assessment-url">
                              {assessment.url}
                            </span>

                            <small className="dashboard-assessment-type">
                              {assessment.previous_scan_id != null
                                ? 'Re-scan'
                                : 'Initial scan'}
                            </small>
                          </td>

                          <td>
                            {formatDate(assessment.created_at)}
                          </td>

                          <td className="issue-count">
                            {assessment.total_violations}
                          </td>

                          <td>
                            <span className="assessment-status">
                              Completed
                            </span>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Priority distribution for the latest scan */}
            <div className="dashboard-panel priority-panel">

              <h2>Issues by priority</h2>

              <p className="dashboard-priority-description">
                Based on your latest assessment
              </p>

              {loading || dashboardError ? (
                <p className="dashboard-empty-message">
                  Priority data unavailable while loading
                  or when an error occurs.
                </p>
              ) : !latestAssessment ? (
                <p className="dashboard-empty-message">
                  Complete a scan to view priority statistics.
                </p>
              ) : latestIssues === 0 ? (
                <p className="dashboard-empty-message">
                  No selected accessibility violations
                  were detected in the latest scan.
                </p>
              ) : (
                <div className="dashboard-priority-chart">

                  {Object.entries(priorityCounts).map(
                    ([priority, count]) => (
                      <div
                        className="dashboard-priority-item"
                        key={priority}
                      >
                        <div className="dashboard-priority-label">

                          <span>{priority}</span>

                          <strong>
                            {count} ({getPercentage(count)}%)
                          </strong>

                        </div>

                        <div
                          className="dashboard-priority-track"
                          aria-hidden="true"
                        >
                          <div
                            className={`dashboard-priority-fill ${priority.toLowerCase()}`}
                            style={{
                              width: `${getPercentage(count)}%`,
                            }}
                          />
                        </div>
                      </div>
                    )
                  )}

                </div>
              )}

            </div>
          </section>

          {/* Start a new scan */}
          <section className="dashboard-panel quick-start-panel">

            <h2>Quick start</h2>

            <p>
              Enter a public webpage URL to begin a new
              accessibility assessment.
            </p>

            <form
              className="quick-start-form"
              onSubmit={handleStartScan}
            >
              <label
                className="sr-only"
                htmlFor="dashboard-website-url"
              >
                Website URL
              </label>

              <input
                id="dashboard-website-url"
                type="url"
                placeholder="https://your-website.com"
                value={websiteUrl}
                onChange={(event) =>
                  setWebsiteUrl(event.target.value)
                }
                disabled={scanning}
                required
              />

              <button
                type="submit"
                disabled={scanning}
              >
                {scanning ? 'Scanning...' : 'Start scan'}
              </button>
            </form>

            {scanning && (
              <p
                className="dashboard-data-loading"
                role="status"
              >
                Assessing your website. Please wait...
              </p>
            )}

            {scanMessage && (
              <p
                className={`dashboard-scan-message ${messageType}`}
                role={
                  messageType === 'error'
                    ? 'alert'
                    : 'status'
                }
                aria-live="polite"
              >
                {scanMessage}
              </p>
            )}

          </section>

        </main>
      </div>
    </div>
  );
}

export default Dashboard;