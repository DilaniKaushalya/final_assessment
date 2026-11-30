import Sidebar from './Sidebar';
import Header from './Header';
import '../Dashboard.css';

function DashboardLayout({
  title,
  breadcrumb,
  activePage,
  user,
  onDashboard,
  onNewScan,
  onScanHistory,
  onReports,
  onSettings,
  onLogout,
  disabled = false,
  children,
}) {
  return (
    <div className="dashboard-layout">

      {/* Shared navigation */}
      <Sidebar
        activePage={activePage}
        onDashboard={disabled ? undefined : onDashboard}
        onNewScan={disabled ? undefined : onNewScan}
        onScanHistory={disabled ? undefined : onScanHistory}
        onReports={disabled ? undefined : onReports}
        onSettings={disabled ? undefined : onSettings}
        onLogout={onLogout}
      />

      {/* Main workspace */}
      <div className="dashboard-main">

        {/* Shared page header */}
        <Header
          title={title}
          breadcrumb={breadcrumb}
          user={user}
          onSettings={onSettings}
          onLogout={onLogout}
          disabled={disabled}
        />

        {/* Individual page content */}
        {children}

      </div>
    </div>
  );
}

export default DashboardLayout;