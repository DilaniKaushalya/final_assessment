
import { useState } from 'react';
import './Dashboard.css';

const navigationItems = [
  { label: 'Overview', icon: '◫' },
  { label: 'New Scan', icon: '⌕' },
  { label: 'Scan History', icon: '◷' },
  { label: 'Reports', icon: '▤' },
  { label: 'Settings', icon: '⚙' },
];

const recentAssessments = [
  {
    website: 'https://example.com',
    date: 'Nov 15, 2026',
    issues: 14,
    status: 'Completed',
  },
  {
    website: 'https://mywebsite.com',
    date: 'Nov 14, 2026',
    issues: 8,
    status: 'Completed',
  },
  {
    website: 'https://sample.org',
    date: 'Nov 12, 2026',
    issues: 11,
    status: 'Completed',
  },
];

function Dashboard({ user, onLogout, onScanComplete, onNewScan }) {
  const [activePage, setActivePage] = useState('Overview');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  function showScanMessage(message, type = 'error') {
    setScanMessage(message);
    setMessageType(type);
  }

  async function handleStartScan(event) {
    event.preventDefault();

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

      console.log('Accessibility scan results:', data.data);

onScanComplete(data.data);
    } catch (error) {
      showScanMessage(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-logo">
          <span className="dashboard-logo-icon">◉</span>
          <span>AccessPilot</span>
        </div>

        <nav
          className="dashboard-navigation"
          aria-label="Main navigation"
        >
          {navigationItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`dashboard-nav-item ${
                activePage === item.label ? 'active' : ''
              }`}
              onClick={() => {
  if (item.label === 'New Scan') {
    onNewScan();
  } else {
    setActivePage(item.label);
  }
}}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button
          className="dashboard-logout"
          type="button"
          onClick={onLogout}
        >
          <span aria-hidden="true">↪</span>
          Log out
        </button>
      </aside>

      <div className="dashboard-main">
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
            Welcome back! Here is your accessibility assessment overview.
          </p>

          <section
            className="dashboard-stats"
            aria-label="Assessment statistics"
          >
            <div className="dashboard-stat-card">
              <strong className="stat-blue">12</strong>
              <span>Total scans</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-red">247</strong>
              <span>Issues found</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-green">180</strong>
              <span>Resolved</span>
            </div>

            <div className="dashboard-stat-card">
              <strong className="stat-orange">87%</strong>
              <span>Average score</span>
            </div>
          </section>

          <section className="dashboard-overview">
            <div className="dashboard-panel assessments-panel">
              <h2>Recent assessments</h2>

              <div className="dashboard-table-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Website</th>
                      <th>Date</th>
                      <th>Issues</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentAssessments.map((assessment) => (
                      <tr key={assessment.website}>
                        <td>{assessment.website}</td>
                        <td>{assessment.date}</td>
                        <td className="issue-count">
                          {assessment.issues}
                        </td>
                        <td>
                          <span className="assessment-status">
                            {assessment.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="dashboard-panel priority-panel">
              <h2>Issues by priority</h2>

              <div className="priority-list">
                <span className="priority-high">High 40%</span>
                <span className="priority-medium">Medium 35%</span>
                <span className="priority-low">Low 25%</span>
              </div>
            </div>
          </section>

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

            {scanMessage && (
              <p
                className={`dashboard-scan-message ${messageType}`}
                role={messageType === 'error' ? 'alert' : 'status'}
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
