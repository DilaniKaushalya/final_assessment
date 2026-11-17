
import { useState } from 'react';
import './App.css';

function Login({ onSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState('');

  function handleLogin(event) {
    event.preventDefault();

    if (!email || !password) {
      setMessage('Please enter your email and password.');
      return;
    }

    setMessage('Login authentication is not connected yet.');
  }

  return (
    <main className="login-page">
      <section className="brand-section">
        <div className="brand-logo">
          <span className="brand-symbol">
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

        <div className="brand-content">
          <h1>
            Make the web
            <span>accessible to everyone.</span>
          </h1>

          <p>
            Discover accessibility issues, understand their impact
            and improve your website with developer-focused guidance.
          </p>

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
        </div>

        <p className="brand-footer">
          Making the digital world more inclusive.
        </p>
      </section>

      <section className="login-section">
        <div className="login-card">
          <div className="login-heading">
            <h2>Welcome Back!</h2>
            <p>Sign in to continue to your workspace</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            <div className="login-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                Remember me
              </label>

              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setMessage('Password recovery is not available yet.')
                }
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="sign-in-button">
              Sign In
            </button>

            {message && (
              <p className="login-message" role="status">
                {message}
              </p>
            )}
          </form>

          <div className="login-divider">
            <span>Or continue with</span>
          </div>

          <div className="social-buttons">
            <button
              type="button"
              onClick={() => setMessage('Google sign-in is not connected yet.')}
            >
              <span className="google-icon">G</span>
              Google
            </button>

            <button
              type="button"
              onClick={() => setMessage('GitHub sign-in is not connected yet.')}
            >
              <span>GitHub</span>
            </button>
          </div>

          <p className="signup-text">
            Don't have an account?{' '}
            <button type="button" onClick={onSignup}>
              Create Account
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
