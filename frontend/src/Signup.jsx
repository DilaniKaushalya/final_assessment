
import { useState } from 'react';
import './Signup.css';

function Signup({ onSignIn }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage('');
  }

  async function handleSignup(event) {
    event.preventDefault();

    setMessage('');
    setMessageType('');

    if (formData.password !== formData.confirmPassword) {
      setMessage('Passwords do not match.');
      setMessageType('error');
      return;
    }

    if (formData.password.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      setMessageType('error');
      return;
    }

    if (!agreeTerms) {
      setMessage('Please accept the Terms and Conditions.');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        'http://localhost:5000/api/auth/signup',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.email,
            password: formData.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Unable to create your account.');
        setMessageType('error');
        return;
      }

      setMessage('Account created successfully! Please sign in.');
      setMessageType('success');

      setFormData({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
      });

      setAgreeTerms(false);
    } catch {
  setMessage('Unable to connect to the server. Please try again.');
  setMessageType('error');
} finally {
      setLoading(false);
    }
  }

  return (
    <main className="signup-page">
      <section className="signup-brand">
        <div className="signup-logo">
          <span className="signup-logo-icon">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M8 3H5C3.9 3 3 3.9 3 5V8M16 3H19C20.1 3 21 3.9 21 5V8M3 16V19C3 20.1 3.9 21 5 21H8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle
                cx="13"
                cy="13"
                r="4"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M16 16L20 20"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>AccessPilot</span>
        </div>

        <div className="signup-brand-content">
          <h1>
            Accessibility
            <span>for a better web.</span>
          </h1>

          <p>
            Find, understand and prioritise website
            accessibility issues with developer-focused guidance.
          </p>
        </div>

        <div className="illustration-placeholder">
          <div className="illustration-screen">
            <div className="screen-top">
              <span></span>
              <span></span>
              <span></span>
            </div>

            <div className="screen-content">
              <div className="screen-sidebar"></div>
              <div className="screen-main">
                <div className="screen-line"></div>
                <div className="screen-line short"></div>
                <div className="screen-check">✓</div>
                <div className="screen-line"></div>
              </div>
            </div>
          </div>

          <div className="illustration-check">✓</div>
          <div className="illustration-circle"></div>
        </div>
      </section>

      <section className="signup-form-section">
        <div className="signup-form-card">
          <div className="signup-heading">
            <h2>Create your account</h2>
            <p>Get started with website accessibility assessment</p>
          </div>

          <form onSubmit={handleSignup}>
            <div className="signup-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Your name"
                value={formData.fullName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="signup-field">
              <label htmlFor="signupEmail">Email address</label>
              <input
                id="signupEmail"
                name="email"
                type="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="signup-field">
              <label htmlFor="signupPassword">Password</label>
              <input
                id="signupPassword"
                name="password"
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="signup-field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <label className="signup-terms">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(event) => setAgreeTerms(event.target.checked)}
              />
              <span>
                I agree to the Terms & Conditions and Privacy Policy
              </span>
            </label>

            <button
              type="submit"
              className="signup-submit"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>

            {message && (
              <p
                className={`signup-message ${messageType}`}
                role="status"
                aria-live="polite"
              >
                {message}
              </p>
            )}
          </form>

          <p className="signup-login-link">
            Already have an account?{' '}
            <button type="button" onClick={onSignIn}>
              Sign in
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

export default Signup;
