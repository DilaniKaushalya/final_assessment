import UserDropdown from './UserDropdown';

function Header({
  title,
  breadcrumb = 'AccessPilot / Developer workspace',
  user,
  onSettings,
  onLogout,
  disabled = false,
}) {
  return (
    <header className="dashboard-header">
      <div>
        <p className="dashboard-breadcrumb">
          {breadcrumb}
        </p>

        <h1>{title}</h1>
      </div>

      <UserDropdown
        user={user}
        onSettings={onSettings}
        onLogout={onLogout}
        disabled={disabled}
      />
    </header>
  );
}

export default Header;