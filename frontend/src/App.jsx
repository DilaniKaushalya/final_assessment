import { useEffect, useState } from 'react';
import Login from './Login';
import Signup from './Signup';
import Dashboard from './Dashboard';
import NewScan from './NewScan';
import ScanResults from './ScanResults';
import IssueDetails from './IssueDetails';
import ScanHistory from './ScanHistory';
import ScanComparison from './ScanComparison';
import Reports from './Reports';
import Settings from './Settings';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';

function App() {
  const [resetRequest] = useState(() => {
  const params = new URLSearchParams(window.location.search);

  return {
    active: params.get('page') === 'reset-password',
    token: params.get('token') || '',
  };
});

const [currentPage, setCurrentPage] = useState(
  resetRequest.active ? 'resetPassword' : 'login'
);
  const [user, setUser] = useState(null);
  const [scanResults, setScanResults] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [resultsBackPage, setResultsBackPage] = useState('dashboard');


  const [settingsTarget, setSettingsTarget] = useState({
  section: 'profile',
  requestId: 0,
});


  // Check whether the user is already logged in.
  useEffect(() => {
    async function checkSession() {
      if (resetRequest.active) {
  window.history.replaceState(
    null,
    '',
    window.location.pathname
  );

  setCheckingSession(false);
  return;
}
      try {
        const response = await fetch(
          'http://localhost:5000/api/auth/me',
          {
            credentials: 'include',
          }
        );

        if (response.ok) {
          const data = await response.json();

          setUser(data.user);
          setCurrentPage('dashboard');
        }
      } catch {
        // Keep the login page available if the server is offline.
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  // Handle successful login.
  function handleLogin(loggedInUser) {
    setUser(loggedInUser);
    setCurrentPage('dashboard');
  }

  // Display the results of a newly completed scan.
  function handleScanComplete(results) {
    setScanResults(results);
    setSelectedIssue(null);
    setResultsBackPage('dashboard');
    setCurrentPage('results');
  }

  // Open the comparison page after a successful re-scan.
  function handleRescanComplete(results) {
    setScanResults(results);
    setSelectedIssue(null);
    setCurrentPage('comparison');
  }

  // Open an existing scan comparison.
  function showScanComparison() {
    if (scanResults?.comparison) {
      setCurrentPage('comparison');
    }
  }

  // Navigate to the dashboard.
  function showDashboard() {
    setCurrentPage('dashboard');
  }
  async function backToLogin() {
  try {
    const response = await fetch(
      'http://localhost:5000/api/auth/logout',
      {
        method: 'POST',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      throw new Error('Logout failed.');
    }

    setUser(null);
    setScanResults(null);
    setSelectedIssue(null);
    setResultsBackPage('dashboard');
    setCurrentPage('login');
  } catch {
    alert('Unable to return to login. Please try again.');
  }
}

  // Navigate to the new scan page.
  function showNewScan() {
    setCurrentPage('newScan');
  }

  // Navigate to the scan history page.
  function showScanHistory() {
    setCurrentPage('scanHistory');
  }

  // Navigate to the reports page.
  function showReports() {
    setCurrentPage('reports');
  }

  // Open settings and select the requested account section.
function showSettings(section = 'profile') {
  setSettingsTarget((previous) => ({
    section: section === 'password' ? 'password' : 'profile',
    requestId: previous.requestId + 1,
  }));

  setCurrentPage('settings');
}

  // Update the current user's profile information.
  function handleProfileUpdate(updatedUser) {
    setUser(updatedUser);
  }

  // Open a previously saved assessment from scan history.
  function showSavedScanResults(results) {
    setScanResults(results);
    setSelectedIssue(null);
    setResultsBackPage('scanHistory');
    setCurrentPage('results');
  }

  // Open assessment results from the reports page.
  function showReportResults(results) {
    setScanResults(results);
    setSelectedIssue(null);
    setResultsBackPage('reports');
    setCurrentPage('results');
  }

  // Return to the page where the results were opened.
  function goBackFromResults() {
    setCurrentPage(resultsBackPage);
  }

  // Open the selected accessibility issue.
  function showIssueDetails(issue) {
    setSelectedIssue(issue);
    setCurrentPage('issueDetails');
  }

  // Return to the current assessment results.
  function showAssessmentResults() {
    setCurrentPage('results');
  }

  // Log out and clear the current session data.
  async function handleLogout() {
    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/logout',
        {
          method: 'POST',
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error('Logout failed.');
      }

      setUser(null);
      setScanResults(null);
      setSelectedIssue(null);
      setResultsBackPage('dashboard');
      setCurrentPage('login');

    } catch {
      alert('Unable to log out. Please try again.');
    }
  }

  // Display a loading message while checking the session.
  if (checkingSession) {
    return <p>Loading AccessPilot...</p>;
  }

  if (currentPage === 'resetPassword') {
  return (
    <ResetPassword
      token={resetRequest.token}
      onBackToLogin={backToLogin}
    />
  );
}

if (currentPage === 'forgotPassword' && !user) {
  return (
    <ForgotPassword
      onBackToLogin={() => setCurrentPage('login')}
    />
  );
}

  // Authentication pages.
  if (!user) {
    if (currentPage === 'signup') {
      return (
        <Signup
          onSignIn={() => setCurrentPage('login')}
        />
      );
    }

    return (
      <Login
        onSignup={() => setCurrentPage('signup')}
        onLogin={handleLogin}
        onForgotPassword={() => setCurrentPage('forgotPassword')}
      />
    );
  }

  // New accessibility assessment page.
  if (currentPage === 'newScan') {
    return (
      <NewScan
        user={user}
        onBack={showDashboard}
        onScanHistory={showScanHistory}
        onReports={showReports}
        onSettings={showSettings}
        onLogout={handleLogout}
        onScanComplete={handleScanComplete}
      />
    );
  }

  // Scan history page.
  if (currentPage === 'scanHistory') {
    return (
      <ScanHistory
        user={user}
        onBack={showDashboard}
        onNewScan={showNewScan}
        onReports={showReports}
        onSettings={showSettings}
        onViewResults={showSavedScanResults}
        onLogout={handleLogout}
      />
    );
  }

  // Assessment reports page.
  if (currentPage === 'reports') {
    return (
      <Reports
        user={user}
        onDashboard={showDashboard}
        onNewScan={showNewScan}
        onScanHistory={showScanHistory}
        onSettings={showSettings}
        onViewResults={showReportResults}
        onLogout={handleLogout}
      />
    );
  }

  // Account settings page.
if (currentPage === 'settings') {
  return (
    <Settings
      user={user}
      settingsTarget={settingsTarget}
      onDashboard={showDashboard}
      onNewScan={showNewScan}
      onScanHistory={showScanHistory}
      onReports={showReports}
      onSettings={showSettings}
      onProfileUpdate={handleProfileUpdate}
      onLogout={handleLogout}
    />
  );
}

  // Selected issue details and remediation page.
  if (
    currentPage === 'issueDetails' &&
    selectedIssue &&
    scanResults
  ) {
    return (
      <IssueDetails
        user={user}
        issue={selectedIssue}
        websiteUrl={scanResults.url}
        backPage={resultsBackPage}
        onBack={showAssessmentResults}
        onDashboard={showDashboard}
        onNewScan={showNewScan}
        onScanHistory={showScanHistory}
        onReports={showReports}
        onSettings={showSettings}
        onLogout={handleLogout}
      />
    );
  }

  // Re-scan comparison page.
  if (
    currentPage === 'comparison' &&
    scanResults?.comparison
  ) {
    return (
      <ScanComparison
        user={user}
        results={scanResults}
        backPage={resultsBackPage}
        onBack={showAssessmentResults}
        onDashboard={showDashboard}
        onNewScan={showNewScan}
        onScanHistory={showScanHistory}
        onReports={showReports}
        onSettings={showSettings}
        onLogout={handleLogout}
      />
    );
  }

  // Accessibility assessment results page.
  if (currentPage === 'results' && scanResults) {
    return (
      <ScanResults
        user={user}
        results={scanResults}
        backPage={resultsBackPage}
        onBack={goBackFromResults}
        onDashboard={showDashboard}
        onNewScan={showNewScan}
        onScanHistory={showScanHistory}
        onReports={showReports}
        onSettings={showSettings}
        onViewIssue={showIssueDetails}
        onRescanComplete={handleRescanComplete}
        onViewComparison={showScanComparison}
        onLogout={handleLogout}
      />
    );
  }

  // Main developer dashboard.
  return (
    <Dashboard
      user={user}
      onLogout={handleLogout}
      onScanComplete={handleScanComplete}
      onNewScan={showNewScan}
      onScanHistory={showScanHistory}
      onReports={showReports}
      onSettings={showSettings}
    />
  );
}

export default App;