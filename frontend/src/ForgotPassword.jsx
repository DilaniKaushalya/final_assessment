import { useState } from 'react';
import './ForgotPassword.css';

function ForgotPassword({ onBackToLogin }) {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/forgot-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to process your request.');
        return;
      }

      setMessage(data.message);
    } catch {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="forgot-password-page">
      <section className="forgot-password-card">
        <span className="forgot-password-brand">
          AccessPilot
        </span>

        <div className="forgot-password-icon" aria-hidden="true">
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

        <h1>Forgot password?</h1>

        <p className="forgot-password-description">
          Enter your registered email address and we will send
          you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="forgot-password-field">
            <label htmlFor="forgot-email">
              Email address
            </label>

            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          {error && (
            <p className="forgot-password-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="forgot-password-success" role="status">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="forgot-password-submit"
            disabled={loading}
          >
            {loading ? 'Sending reset link...' : 'Send reset link'}
          </button>
        </form>

        <button
          type="button"
          className="forgot-password-back"
          onClick={onBackToLogin}
          disabled={loading}
        >
          ← Back to login
        </button>
      </section>
    </main>
  );
}

export default ForgotPassword;