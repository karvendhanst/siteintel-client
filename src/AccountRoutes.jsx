import { lazy, Suspense } from 'react';
import { useLocation, Navigate, Route, Routes } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import { useAuth } from './features/auth/AuthContext';
import { WebsiteProvider } from './contexts/WebsiteContext';
import { AppShell } from './layouts/AppShell';
import AuthPage from './features/auth/AuthPage';
const Settings = lazy(() => import('./pages/Settings'));
const BillingPage = lazy(() => import('./features/billing/BillingPage'));
const WebsiteAnalytics = lazy(() => import('./features/website-analytics/WebsiteAnalytics'));
const DomainsPage = lazy(() => import('./features/domains/DomainsPage'));
import HomePage from './pages/HomePage';
const SiteAuditPage = lazy(() => import('./pages/SiteAuditPage'));
const SeoReports = lazy(() => import('./pages/SeoReports'));


export default function AccountRoutes() {
  const { pathname, state } = useLocation();
  const authRoute = /^\/(sign-in|register|forgot-password)\/?$/i.test(pathname);
  const { user, loading } = useAuth();

  if (loading) {
    return <NdeCommonLoader immediate height="100dvh" title="Loading SiteIntel…" />;
  }

  if (!user) {
    return <AuthPage key={pathname} reset={/^\/forgot-password\/?$/i.test(pathname)} signup={/^\/register\/?$/i.test(pathname)} />;
  }

  if (authRoute) {
    return <Navigate to={state?.from && /^\/(home|overview|websites|analytics|audit|seo-reports|billing|settings)([/?]|$)/.test(state.from) ? state.from : '/home'} replace />;
  }

  return (
    <WebsiteProvider>
      <AppShell>
        <Suspense fallback={<NdeCommonLoader height="calc(100dvh - 112px)" />}>
        <Routes>
          <Route path="/settings" element={<Settings />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/overview" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/websites" element={<DomainsPage />} />
          <Route path="/domains" element={<Navigate to="/websites" replace />} />
          <Route path="/analytics" element={<WebsiteAnalytics />} />
          <Route path="/seo-reports" element={<SeoReports />} />
          <Route path="/audit" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId/lighthouse/:runId" element={<SiteAuditPage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
        </Suspense>
      </AppShell>
    </WebsiteProvider>
  );
}
