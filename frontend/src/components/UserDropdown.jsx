import { useEffect, useId, useRef, useState } from 'react';
import './UserDropdown.css';

function UserDropdown({
  user,
  onSettings,
  onLogout,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const fullName = user?.fullName || 'Developer';

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join('');

  // Close the dropdown when clicking outside.
  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event) {
      if (!dropdownRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  function handleAction(action) {
    setIsOpen(false);
    buttonRef.current?.focus();
    action?.();
  }

  return (
    <div
      className="user-dropdown"
      ref={dropdownRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="user-dropdown-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <span>{fullName}</span>

        <svg
          className={`user-dropdown-arrow ${isOpen ? 'is-open' : ''}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div
        id={panelId}
        className="user-dropdown-panel"
        hidden={!isOpen}
      >
        <div className="user-dropdown-account">
          <div
            className="user-dropdown-avatar"
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="user-dropdown-information">
            <strong>{fullName}</strong>
            <span>{user?.email || 'My account'}</span>
          </div>
        </div>

        <div className="user-dropdown-divider" />

        <button
          type="button"
          className="user-dropdown-item"
          disabled={disabled || !onSettings}
          onClick={() => handleAction(() => onSettings('profile'))}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-2a8 8 0 0116 0v2" />
          </svg>

          My Profile
        </button>

        <button
          type="button"
          className="user-dropdown-item"
          disabled={disabled || !onSettings}
          onClick={() => handleAction(() => onSettings('password'))}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <rect x="5" y="10" width="14" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 018 0v3" />
            <path d="M12 14v3" />
          </svg>

          Change Password
        </button>

        <div className="user-dropdown-divider" />

        <button
          type="button"
          className="user-dropdown-item user-dropdown-logout"
          disabled={disabled || !onLogout}
          onClick={() => handleAction(onLogout)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path d="M10 17l5-5-5-5M15 12H3" />
            <path d="M14 3h5a2 2 0 012 2v14a2 2 0 01-2 2h-5" />
          </svg>

          Log out
        </button>
      </div>
    </div>
  );
}

export default UserDropdown;