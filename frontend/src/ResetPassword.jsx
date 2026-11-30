import { useState } from 'react';
import './ResetPassword.css';

function ResetPassword({ token, onBackToLogin }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const validToken = /^[a-f0-9]{64}$/.test(token || '');

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    if (!validToken) {
      setError('This password reset link is invalid.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      setError('Your password is too long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/reset-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token,
            newPassword,
            confirmPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to reset your password.');
        return;
      }

      setMessage(data.message);
      setCompleted(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="reset-password-page">
      <section className="reset-password-card">
        <span className="reset-password-brand">
          AccessPilot
        </span>

        <div className="reset-password-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V6a4 4 0 0 1 8 0v4" />
            <path d="M12 14v3" />
          </svg>
        </div>

        <h1>
          {completed ? 'Password reset successful' : 'Reset password'}
        </h1>

        <p className="reset-password-description">
          {completed
            ? 'You can now log in using your new password.'
            : 'Create a new password for your AccessPilot account.'}
        </p>

        {!validToken && !completed && (
          <p className="reset-password-error" role="alert">
            This password reset link is invalid.
            Please request a new reset link.
          </p>
        )}

        {!completed && validToken && (
          <form onSubmit={handleSubmit}>
            <div className="reset-password-field">
              <label htmlFor="reset-new-password">
                New password
              </label>

              <input
                id="reset-new-password"
                type="password"
                placeholder="Enter your new password"
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
                autoComplete="new-password"
                aria-describedby="reset-password-help"
                minLength={8}
                required
                disabled={loading}
              />

              <small id="reset-password-help">
                Must contain at least 8 characters.
              </small>
            </div>

            <div className="reset-password-field">
              <label htmlFor="reset-confirm-password">
                Confirm password
              </label>

              <input
                id="reset-confirm-password"
                type="password"
                placeholder="Confirm your new password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                autoComplete="new-password"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <p className="reset-password-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="reset-password-submit"
              disabled={loading}
            >
              {loading ? 'Resetting password...' : 'Reset password'}
            </button>
          </form>
        )}

        {message && (
          <p className="reset-password-success" role="status">
            {message}
          </p>
        )}

        <button
          type="button"
          className={
            completed
              ? 'reset-password-submit'
              : 'reset-password-back'
          }
          onClick={onBackToLogin}
          disabled={loading}
        >
          {completed ? 'Log in' : '← Back to login'}
        </button>
      </section>
    </main>
  );
}

export default ResetPassword;