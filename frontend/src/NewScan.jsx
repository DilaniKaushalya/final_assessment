import { useState } from 'react';
import Sidebar from './components/Sidebar';
import './Dashboard.css';
import './NewScan.css';

function NewScan({
  user,
  onBack,
  onScanHistory,
  onLogout,
  onScanComplete,
}) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // Start a new accessibility assessment.
  async function handleStartScan(event) {
    event.preventDefault();

    const url = websiteUrl.trim();

    if (!url) {
      setMessage('Please enter a website URL.');
      setMessageType('error');
      return;
    }

    setScanning(true);
    setMessage('');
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

      setMessage(
        'Accessibility assessment completed successfully.'
      );
      setMessageType('success');

      onScanComplete(data.data);
    } catch (error) {
      setMessage(
        error.message ||
          'Unable to complete the assessment.'
      );
      setMessageType('error');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="dashboard-layout">

      {/* Shared sidebar */}
      <Sidebar
        activePage="newScan"
        onDashboard={scanning ? undefined : onBack}
        onNewScan={() => {}}
        onScanHistory={scanning ? undefined : onScanHistory}
        onLogout={onLogout}
      />

      <div className="dashboard-main">

        {/* Page header */}
        <header className="dashboard-header">
          <div>
            <p className="dashboard-breadcrumb">
              AccessPilot / Developer workspace
            </p>

            <h1>Start a new scan</h1>
          </div>

          <div className="dashboard-user">
            <span>{user?.fullName || 'Developer'}</span>
            <span aria-hidden="true">⌄</span>
          </div>
        </header>

        <main className="dashboard-content new-scan-content">
          <p className="dashboard-welcome">
            Assess one publicly accessible webpage at a time.
          </p>

          {/* Website assessment form */}
          <section className="new-scan-panel">
            <h2>Website URL</h2>

            <form onSubmit={handleStartScan}>
              <p className="new-scan-intro">
                Enter the public webpage URL you want to assess.
              </p>

              <div className="new-scan-field">
                <label htmlFor="new-scan-url">
                  Website address
                </label>

                <input
                  id="new-scan-url"
                  type="url"
                  placeholder="https://example.com"
                  value={websiteUrl}
                  onChange={(event) =>
                    setWebsiteUrl(event.target.value)
                  }
                  autoComplete="url"
                  disabled={scanning}
                  required
                />
              </div>

              <span className="new-scan-https-badge">
                HTTPS recommended
              </span>

              <div className="new-scan-notes">
                <h3>Please note</h3>

                <ul>
                  <li>
                    Only one public page can be scanned at a time.
                  </li>

                  <li>
                    Pages requiring login are not supported.
                  </li>

                  <li>
                    The system checks ten selected
                    accessibility rules.
                  </li>

                  <li>
                    Only scan websites you own or are
                    authorised to assess.
                  </li>
                </ul>
              </div>

              <button
                type="submit"
                className="new-scan-submit"
                disabled={scanning}
              >
                {scanning
                  ? 'Scanning...'
                  : '▶ Start assessment'}
              </button>

              {message && (
                <p
                  className={`new-scan-message ${messageType}`}
                  role={
                    messageType === 'error'
                      ? 'alert'
                      : 'status'
                  }
                  aria-live="polite"
                >
                  {message}
                </p>
              )}
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}

export default NewScan;