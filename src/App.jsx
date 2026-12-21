import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { WebsiteProvider } from './contexts/WebsiteContext';
import { AppShell } from './layouts/AppShell';
import AuthPage from './features/auth/AuthPage';
import WebsiteAnalytics from './features/website-analytics/WebsiteAnalytics';
import DomainsPage from './features/domains/DomainsPage';
import OverviewPage from './pages/OverviewPage';
import SiteAuditPage from './pages/SiteAuditPage';
import {
  BillingPage,
  IssuesPage,
  ReportsPage,
  SettingsPage,
  WorkspacePage,
} from './pages/PlaceholderPages';

const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <NdeCommonLoader height="100vh" title="Loading SiteIntel…" />;
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <WebsiteProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/websites" element={<DomainsPage />} />
          <Route path="/domains" element={<Navigate to="/websites" replace />} />
          <Route path="/analytics" element={<WebsiteAnalytics />} />
          <Route path="/audit" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId/lighthouse/:runId" element={<SiteAuditPage />} />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </AppShell>
    </WebsiteProvider>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
