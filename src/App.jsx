import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { WebsiteProvider } from './contexts/WebsiteContext';
import { AppShell } from './layouts/AppShell';
import AuthPage from './features/auth/AuthPage';
const WebsiteAnalytics = lazy(() => import('./features/website-analytics/WebsiteAnalytics'));
const DomainsPage = lazy(() => import('./features/domains/DomainsPage'));
import OverviewPage from './pages/OverviewPage';
const SiteAuditPage = lazy(() => import('./pages/SiteAuditPage'));


const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <NdeCommonLoader immediate height="100dvh" title="Loading SiteIntel…" />;
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <WebsiteProvider>
      <AppShell>
        <Suspense fallback={<NdeCommonLoader height="calc(100dvh - 112px)" />}>
        <Routes>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/websites" element={<DomainsPage />} />
          <Route path="/domains" element={<Navigate to="/websites" replace />} />
          <Route path="/analytics" element={<WebsiteAnalytics />} />
          <Route path="/audit" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId/lighthouse/:runId" element={<SiteAuditPage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
        </Suspense>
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
