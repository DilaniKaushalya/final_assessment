import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import './Dashboard.css';
import './ScanHistory.css';

function ScanHistory({
  user,
  onBack,
  onNewScan,
  onViewResults,
  onLogout,
}) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openingScanId, setOpeningScanId] = useState(null);
  const [error, setError] = useState('');

  // Load the previous scans of the logged-in user.
  useEffect(() => {
    async function loadScanHistory() {
      try {
        const response = await fetch(
          'http://localhost:5000/api/scan/history',
          {
            credentials: 'include',
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Unable to load scan history.'
          );
        }

        setScans(data.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadScanHistory();
  }, []);

  // Open the results of a previously completed scan.
  async function viewScanResults(scanId) {
    setOpeningScanId(scanId);
    setError('');

    try {
      const response = await fetch(
        `http://localhost:5000/api/scan/history/${scanId}`,
        {
          credentials: 'include',
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to open scan results.'
        );
      }

      // Check whether the saved assessment contains valid results.
      if (
        !data.data ||
        !Array.isArray(data.data.violations)
      ) {
        throw new Error(
          'Saved assessment results are unavailable.'
        );
      }

      onViewResults(data.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setOpeningScanId(null);
    }
  }

  // Convert the stored date into the user's local time.
  function formatDate(date) {
    if (!date) return 'Not available';

    return new Date(
      date.replace(' ', 'T') + 'Z'
    ).toLocaleString();
  }

  return (
    <div className="dashboard-layout">

      {/* Shared sidebar */}
      <Sidebar
        activePage="scanHistory"
        onDashboard={
          openingScanId !== null ? undefined : onBack
        }
        onNewScan={
          openingScanId !== null ? undefined : onNewScan
        }
        onScanHistory={() => {}}
        onLogout={onLogout}
      />

      {/* Main workspace */}
      <div className="dashboard-main">

        {/* Page header */}
        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Developer workspace
            </p>

            <h1>Scan History</h1>
          </div>

          <div className="dashboard-user">
            <span>
              {user?.fullName || 'Developer'}
            </span>

            <span aria-hidden="true">⌄</span>
          </div>
        </header>

        {/* Scan history content */}
        <main className="dashboard-content scan-history-content">
          <p className="dashboard-welcome">
            View your previous accessibility assessments.
          </p>

          <section
            className="dashboard-panel history-panel"
            aria-labelledby="history-heading"
          >
            <div className="history-panel-header">
              <h2 id="history-heading">
                Previous assessments
              </h2>

              {!loading && !error && (
                <span className="history-scan-count">
                  {scans.length}{' '}
                  {scans.length === 1 ? 'scan' : 'scans'}
                </span>
              )}
            </div>

            {/* Loading message */}
            {loading && (
              <p
                className="history-loading"
                role="status"
              >
                Loading scan history...
              </p>
            )}

            {/* Error message */}
            {error && (
              <p
                className="history-error"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* Empty scan history */}
            {!loading && !error && scans.length === 0 && (
              <div className="history-empty">
                <h3>No previous scans</h3>

                <p>
                  Your completed accessibility assessments
                  will appear here.
                </p>

                <button
                  type="button"
                  className="history-start-button"
                  onClick={onNewScan}
                >
                  Start a new scan
                </button>
              </div>
            )}

            {/* Previously completed assessments */}
            {!loading && scans.length > 0 && (
              <div className="history-table-wrapper">
                <table className="history-table">
                  <caption className="sr-only">
                    Previous accessibility assessments
                  </caption>

                  <thead>
                    <tr>
                      <th scope="col">Website</th>
                      <th scope="col">Scan Date</th>
                      <th scope="col">Total Issues</th>
                      <th scope="col">High</th>
                      <th scope="col">Medium</th>
                      <th scope="col">Low</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {scans.map((scan) => (
                      <tr key={scan.id}>

                        <td className="history-website-cell">
                          <strong>
                            {scan.page_title ||
                              'Website assessment'}
                          </strong>

                          <span className="history-website-url">
                            {scan.url}
                          </span>
                        </td>

                        <td className="history-date-cell">
                          {formatDate(scan.created_at)}
                        </td>

                        <td className="history-total-cell">
                          {scan.total_violations}
                        </td>

                        <td>
                          <span className="history-priority high">
                            {scan.high_priority}
                          </span>
                        </td>

                        <td>
                          <span className="history-priority medium">
                            {scan.medium_priority}
                          </span>
                        </td>

                        <td>
                          <span className="history-priority low">
                            {scan.low_priority}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="history-view-button"
                            disabled={openingScanId !== null}
                            aria-label={
                              `View results for ${scan.url}, scan ${scan.id}`
                            }
                            onClick={() =>
                              viewScanResults(scan.id)
                            }
                          >
                            {openingScanId === scan.id
                              ? 'Opening...'
                              : 'View Results'}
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

export default ScanHistory;