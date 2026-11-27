import '../Dashboard.css';

function Sidebar({
  activePage,
  onDashboard,
  onNewScan,
  onScanHistory,
  onReports,
  onSettings,
  onLogout,
}) {
  // Navigation options shared across the developer workspace.
  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: '◫',
      action: onDashboard,
    },
    {
      id: 'newScan',
      label: 'New Scan',
      icon: '⌕',
      action: onNewScan,
    },
    {
      id: 'scanHistory',
      label: 'Scan History',
      icon: '◷',
      action: onScanHistory,
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: '▤',
      action: onReports,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: '⚙',
      action: onSettings,
    },
  ];

  return (
    <aside className="dashboard-sidebar">

      {/* AccessPilot branding */}
      <div className="dashboard-logo">
        <span
          className="dashboard-logo-icon"
          aria-hidden="true"
        >
          ◉
        </span>

        <span>AccessPilot</span>
      </div>

      {/* Main navigation */}
      <nav
        className="dashboard-navigation"
        aria-label="Main navigation"
      >
        {navigationItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`dashboard-nav-item ${
              activePage === item.id ? 'active' : ''
            }`}
            onClick={item.action}
            disabled={!item.action}
            aria-current={
              activePage === item.id ? 'page' : undefined
            }
          >
            <span aria-hidden="true">
              {item.icon}
            </span>

            {item.label}
          </button>
        ))}
      </nav>

      {/* Logout */}
      <button
        type="button"
        className="dashboard-logout"
        onClick={onLogout}
      >
        <span aria-hidden="true">↪</span>
        Log out
      </button>

    </aside>
  );
}

export default Sidebar;