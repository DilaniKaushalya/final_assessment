import { useEffect, useState } from 'react';
import DashboardLayout from './components/DashboardLayout';
import { generateReport } from './utils/generateReport';
import './Dashboard.css';
import './Reports.css';

const API_URL = 'http://localhost:5000/api/scan';

function Reports({
  user,
  onDashboard,
  onNewScan,
  onScanHistory,
  onSettings,
  onViewResults,
  onLogout,
}) {
  const [reports, setReports] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeReportId, setActiveReportId] = useState(null);
  const [activeAction, setActiveAction] = useState('');

  // Load saved assessments from the database.
  useEffect(() => {
    const controller = new AbortController();

    async function loadReports() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `${API_URL}/history`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Unable to load reports.'
          );
        }

        setReports(data.data || []);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setError(
            error.message || 'Unable to load reports.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => controller.abort();
  }, []);

  // Calculate report statistics.
  const totalReports = reports.length;

  const rescanReports = reports.filter(
    (report) => report.previous_scan_id != null
  ).length;

  const initialReports = totalReports - rescanReports;

  // Search reports by website URL or page title.
  const filteredReports = reports.filter((report) => {
    const search = searchText.trim().toLowerCase();

    const matchesSearch =
      (report.url || '').toLowerCase().includes(search) ||
      (report.page_title || '').toLowerCase().includes(search);

    const isRescan = report.previous_scan_id != null;

    const matchesType =
      selectedType === 'All' ||
      (selectedType === 'Initial' && !isRescan) ||
      (selectedType === 'Rescan' && isRescan);

    return matchesSearch && matchesType;
  });

  // Convert the database date into a readable format.
  function formatDate(value) {
    if (!value) return 'Not available';

    const date = new Date(
      value.includes('T')
        ? value
        : value.replace(' ', 'T') + 'Z'
    );

    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleString('en-GB');
  }

  // Retrieve the full assessment before opening or exporting it.
  async function handleReportAction(reportId, action) {
    if (activeReportId !== null) return;

    setActiveReportId(reportId);
    setActiveAction(action);
    setError('');

    try {
      const response = await fetch(
        `${API_URL}/history/${reportId}`,
        {
          credentials: 'include',
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to retrieve the report.'
        );
      }

      if (action === 'download') {
        generateReport(data.data);
      } else {
        onViewResults(data.data);
      }
    } catch (error) {
      setError(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setActiveReportId(null);
      setActiveAction('');
    }
  }

  function resetFilters() {
    setSearchText('');
    setSelectedType('All');
  }

  return (
  <DashboardLayout
    title="Assessment reports"
    breadcrumb="AccessPilot / Reports"
    activePage="reports"
    user={user}
    onDashboard={onDashboard}
    onNewScan={onNewScan}
    onScanHistory={onScanHistory}
    onReports={() => {}}
    onSettings={onSettings}
    onLogout={onLogout}
    disabled={activeReportId !== null}
  >
    <main className="dashboard-content reports-content">

          <p className="dashboard-welcome">
            View and download your accessibility
            assessment reports.
          </p>

          {/* Report statistics */}
          <section
            className="reports-stats"
            aria-label="Report statistics"
          >
            <div className="reports-stat-card">
              <span>Total reports</span>
              <strong>
                {loading ? '—' : totalReports}
              </strong>
              <small>Saved assessments</small>
            </div>

            <div className="reports-stat-card">
              <span>Initial scans</span>
              <strong>
                {loading ? '—' : initialReports}
              </strong>
              <small>Website assessments</small>
            </div>

            <div className="reports-stat-card">
              <span>Re-scan reports</span>
              <strong>
                {loading ? '—' : rescanReports}
              </strong>
              <small>Comparison assessments</small>
            </div>
          </section>

          {/* Saved reports */}
          <section className="reports-panel">

            <div className="reports-panel-heading">
              <div>
                <h2>Available reports</h2>

                <p>
                  Download PDF reports from your
                  completed assessments.
                </p>
              </div>
            </div>

            {/* Search and filter controls */}
            <div className="reports-filters">

              <div className="reports-filter-field">
                <label htmlFor="report-search">
                  Search reports
                </label>

                <input
                  id="report-search"
                  type="search"
                  placeholder="Search website or page title..."
                  value={searchText}
                  onChange={(event) =>
                    setSearchText(event.target.value)
                  }
                />
              </div>

              <div className="reports-filter-field">
                <label htmlFor="report-type">
                  Assessment type
                </label>

                <select
                  id="report-type"
                  value={selectedType}
                  onChange={(event) =>
                    setSelectedType(event.target.value)
                  }
                >
                  <option value="All">
                    All assessments
                  </option>

                  <option value="Initial">
                    Initial scans
                  </option>

                  <option value="Rescan">
                    Re-scans
                  </option>
                </select>
              </div>

              <button
                type="button"
                className="reports-reset-button"
                onClick={resetFilters}
                disabled={
                  !searchText && selectedType === 'All'
                }
              >
                Reset filters
              </button>

            </div>

            {error && (
              <div
                className="reports-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {loading ? (
              <div
                className="reports-empty"
                role="status"
              >
                Loading assessment reports...
              </div>

            ) : reports.length === 0 ? (
              <div className="reports-empty">
                <h3>
                  {error
                    ? 'Reports unavailable'
                    : 'No reports available'}
                </h3>

                <p>
                  {error
                    ? 'Unable to retrieve saved assessments.'
                    : 'Complete a website assessment to generate your first report.'}
                </p>

                {!error && (
                  <button
                    type="button"
                    className="reports-download-button"
                    onClick={onNewScan}
                  >
                    Start New Scan
                  </button>
                )}
              </div>

            ) : filteredReports.length === 0 ? (
              <div className="reports-empty">
                <h3>No matching reports</h3>

                <p>
                  Try a different website or assessment type.
                </p>

                <button
                  type="button"
                  className="reports-reset-button"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              </div>

            ) : (
              <>
                <p
                  className="reports-count"
                  role="status"
                  aria-live="polite"
                >
                  Showing {filteredReports.length} of{' '}
                  {totalReports} reports
                </p>

                <div className="reports-table-wrapper">
                  <table className="reports-table">

                    <thead>
                      <tr>
                        <th scope="col">Website</th>
                        <th scope="col">Assessment date</th>
                        <th scope="col">Type</th>
                        <th scope="col">Issues</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredReports.map((report) => (
                        <tr key={report.id}>

                          <td className="reports-website-cell">
                            <strong>{report.url}</strong>

                            <small>
                              {report.page_title ||
                                'Untitled webpage'}
                            </small>

                            <small>
                              Assessment #{report.id}
                            </small>
                          </td>

                          <td>
                            {formatDate(report.created_at)}
                          </td>

                          <td>
                            <span
                              className={`reports-type-badge ${
                                report.previous_scan_id != null
                                  ? 'reports-type-rescan'
                                  : 'reports-type-initial'
                              }`}
                            >
                              {report.previous_scan_id != null
                                ? 'Re-scan'
                                : 'Initial scan'}
                            </span>
                          </td>

                          <td>
                            {report.total_violations ?? 0}
                          </td>

                          <td>
                            <div className="reports-actions">

                              <button
                                type="button"
                                className="reports-view-button"
                                disabled={
                                  activeReportId !== null
                                }
                                onClick={() =>
                                  handleReportAction(
                                    report.id,
                                    'view'
                                  )
                                }
                                aria-label={`View results for assessment ${report.id}`}
                              >
                                {activeReportId === report.id &&
                                activeAction === 'view'
                                  ? 'Opening...'
                                  : 'View Results'}
                              </button>

                              <button
                                type="button"
                                className="reports-download-button"
                                disabled={
                                  activeReportId !== null
                                }
                                onClick={() =>
                                  handleReportAction(
                                    report.id,
                                    'download'
                                  )
                                }
                                aria-label={`Download PDF for assessment ${report.id}`}
                              >
                                {activeReportId === report.id &&
                                activeAction === 'download'
                                  ? 'Generating...'
                                  : 'Download PDF'}
                              </button>

                            </div>
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              </>
            )}

          </section>

          <div className="reports-note">
            <strong>About assessment reports</strong>

            <p>
              Reports contain detected accessibility issues,
              priority levels, potentially affected user groups,
              remediation guidance and re-scan comparisons
              when available. They do not certify full WCAG
              compliance.
            </p>
          </div>

            </main>
  </DashboardLayout>
  );
}

export default Reports;