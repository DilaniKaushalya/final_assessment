
import { useEffect, useState } from 'react';
import Login from './Login';
import Signup from './Signup';
import Dashboard from './Dashboard';
import NewScan from './NewScan';
import ScanResults from './ScanResults';
import IssueDetails from './IssueDetails';

function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [user, setUser] = useState(null);
  const [scanResults, setScanResults] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check whether the user is already logged in.
  useEffect(() => {
    async function checkSession() {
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
        // The login page will remain available if the server is offline.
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

  // Store the completed assessment and display its results.
  function handleScanComplete(results) {
    setScanResults(results);
    setSelectedIssue(null);
    setCurrentPage('results');
  }

  // Navigate to the dashboard.
  function showDashboard() {
    setCurrentPage('dashboard');
  }

  // Navigate to the new scan page.
  function showNewScan() {
    setCurrentPage('newScan');
  }

  // Open the details of the selected accessibility issue.
  function showIssueDetails(issue) {
    setSelectedIssue(issue);
    setCurrentPage('issueDetails');
  }

  // Return to the assessment results.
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
      setCurrentPage('login');
    } catch {
      alert('Unable to log out. Please try again.');
    }
  }

  // Display a loading message while checking the session.
  if (checkingSession) {
    return <p>Loading AccessPilot...</p>;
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
      />
    );
  }

  // New accessibility assessment page.
  if (currentPage === 'newScan') {
    return (
      <NewScan
        user={user}
        onBack={showDashboard}
        onLogout={handleLogout}
        onScanComplete={handleScanComplete}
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
        issue={selectedIssue}
        websiteUrl={scanResults.url}
        onBack={showAssessmentResults}
        onLogout={handleLogout}
      />
    );
  }

  // Accessibility assessment results page.
  if (currentPage === 'results' && scanResults) {
    return (
      <ScanResults
        results={scanResults}
        onBack={showDashboard}
        onViewIssue={showIssueDetails}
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
    />
  );
}

export default App;
