import { useEffect, useRef, useState } from 'react';
import DashboardLayout from './components/DashboardLayout';
import './Dashboard.css';
import './Settings.css';

const API_URL = 'http://localhost:5000/api/auth';

function Settings({
  user,
  settingsTarget,
  onDashboard,
  onNewScan,
  onScanHistory,
  onReports,
  onSettings,
  onProfileUpdate,
  onLogout,
}) {
  const [fullName, setFullName] = useState(
    user?.fullName || ''
  );

  const [email, setEmail] = useState(
    user?.email || ''
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const isBusy = savingProfile || changingPassword;

  const profileRef = useRef(null);
const passwordRef = useRef(null);

// Move to the selected account settings section.
useEffect(() => {
  if (!settingsTarget) return;

  const section =
    settingsTarget.section === 'password'
      ? passwordRef.current
      : profileRef.current;

  if (section) {
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  }
}, [settingsTarget]);

  const profileChanged =
    fullName.trim() !== (user?.fullName || '') ||
    email.trim().toLowerCase() !== (user?.email || '');

  // Update the user's profile information.
  async function handleProfileUpdate(event) {
    event.preventDefault();

    if (isBusy) return;

    setProfileSuccess('');
    setProfileError('');

    if (!fullName.trim() || !email.trim()) {
      setProfileError('Please complete all profile fields.');
      return;
    }

    setSavingProfile(true);

    try {
      const response = await fetch(
        `${API_URL}/profile`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to update your profile.'
        );
      }

      setFullName(data.user.fullName);
      setEmail(data.user.email);

      onProfileUpdate(data.user);

      setProfileSuccess(data.message);

    } catch (error) {
      setProfileError(
        error.message || 'Something went wrong.'
      );
    } finally {
      setSavingProfile(false);
    }
  }

  // Change the user's account password.
  async function handlePasswordChange(event) {
    event.preventDefault();

    if (isBusy) return;

    setPasswordSuccess('');
    setPasswordError('');

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setPasswordError('Please complete all password fields.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        'New password must contain at least 8 characters.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError('Please choose a different password.');
      return;
    }

    setChangingPassword(true);

    try {
      const response = await fetch(
        `${API_URL}/password`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to change your password.'
        );
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setPasswordSuccess(data.message);

    } catch (error) {
      setPasswordError(
        error.message || 'Something went wrong.'
      );
    } finally {
      setChangingPassword(false);
    }
  }

  // Restore the original profile information.
  function resetProfile() {
    setFullName(user?.fullName || '');
    setEmail(user?.email || '');
    setProfileError('');
    setProfileSuccess('');
  }

  return (
  <DashboardLayout
    title="Account settings"
    breadcrumb="AccessPilot / Settings"
    activePage="settings"
    user={user}
    onDashboard={onDashboard}
    onNewScan={onNewScan}
    onScanHistory={onScanHistory}
    onReports={onReports}
    onSettings={onSettings}
    onLogout={onLogout}
    disabled={isBusy}
  >
    <main className="dashboard-content settings-content">

          <p className="settings-description">
            Manage your account information and security settings.
          </p>

          {/* Profile information */}
<section
  className="settings-panel"
  ref={profileRef}
  tabIndex={-1}
  aria-labelledby="profile-heading"
>

            <div className="settings-panel-heading">
             <h2 id="profile-heading">Profile information</h2>

              <p>
                View and update your personal account details.
              </p>
            </div>

            <form onSubmit={handleProfileUpdate}>

              <div className="settings-form-grid">

                <div className="settings-field">
                  <label htmlFor="settings-full-name">
                    Full name
                  </label>

                  <input
                    id="settings-full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) =>
                      setFullName(event.target.value)
                    }
                    disabled={isBusy}
                    required
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="settings-email">
                    Email address
                  </label>

                  <input
                    id="settings-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    disabled={isBusy}
                    required
                  />
                </div>

              </div>

              {profileSuccess && (
                <div
                  className="settings-success"
                  role="status"
                >
                  {profileSuccess}
                </div>
              )}

              {profileError && (
                <div
                  className="settings-error"
                  role="alert"
                >
                  {profileError}
                </div>
              )}

              <div className="settings-actions">

                <button
                  type="button"
                  className="settings-secondary-button"
                  onClick={resetProfile}
                  disabled={isBusy || !profileChanged}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="settings-primary-button"
                  disabled={isBusy || !profileChanged}
                >
                  {savingProfile
                    ? 'Saving changes...'
                    : 'Save Changes'}
                </button>

              </div>

            </form>

          </section>

          {/* Account security */}
<section
  className="settings-panel"
  ref={passwordRef}
  tabIndex={-1}
  aria-labelledby="password-heading"
>

            <div className="settings-panel-heading">
              <h2 id="password-heading">Account security</h2>

              <p>
                Change your password to keep your account secure.
              </p>
            </div>

            <form onSubmit={handlePasswordChange}>

              <div className="settings-password-fields">

                <div className="settings-field">
                  <label htmlFor="current-password">
                    Current password
                  </label>

                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(event) =>
                      setCurrentPassword(event.target.value)
                    }
                    disabled={isBusy}
                    required
                  />
                </div>

                <div className="settings-form-grid">

                  <div className="settings-field">
                    <label htmlFor="new-password">
                      New password
                    </label>

                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      aria-describedby="password-hint"
                      minLength={8}
                      disabled={isBusy}
                      required
                    />

                    <small id="password-hint">
                      Use at least 8 characters.
                    </small>
                  </div>

                  <div className="settings-field">
                    <label htmlFor="confirm-new-password">
                      Confirm new password
                    </label>

                    <input
                      id="confirm-new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      disabled={isBusy}
                      required
                    />
                  </div>

                </div>

              </div>

              {passwordSuccess && (
                <div
                  className="settings-success"
                  role="status"
                >
                  {passwordSuccess}
                </div>
              )}

              {passwordError && (
                <div
                  className="settings-error"
                  role="alert"
                >
                  {passwordError}
                </div>
              )}

              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-primary-button"
                  disabled={isBusy}
                >
                  {changingPassword
                    ? 'Updating password...'
                    : 'Update Password'}
                </button>
              </div>

            </form>

          </section>

          {/* System information */}
          <section className="settings-panel">

            <div className="settings-panel-heading">
              <h2>About AccessPilot</h2>

              <p>
                Developer-focused website accessibility
                assessment system.
              </p>
            </div>

            <dl className="settings-system-info">

              <div>
                <dt>Application</dt>
                <dd>AccessPilot</dd>
              </div>

              <div>
                <dt>Version</dt>
                <dd>1.0</dd>
              </div>

              <div>
                <dt>Assessment engine</dt>
                <dd>axe-core and Playwright</dd>
              </div>

              <div>
                <dt>Assessment scope</dt>
                <dd>Selected automated accessibility rules</dd>
              </div>

            </dl>

            <div className="settings-note">
              Automated assessments help identify accessibility
              barriers but do not guarantee full WCAG compliance.
            </div>

          </section>

            </main>
  </DashboardLayout>
  );
}

export default Settings;