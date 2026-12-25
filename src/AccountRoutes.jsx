import { lazy, Suspense } from 'react';
import { useLocation, Navigate, Route, Routes } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import { useAuth } from './features/auth/AuthContext';
import { WebsiteProvider } from './contexts/WebsiteContext';
import { AppShell } from './layouts/AppShell';
import AuthPage from './features/auth/AuthPage';
const BillingPage = lazy(() => import('./features/billing/BillingPage'));
const WebsiteAnalytics = lazy(() => import('./features/website-analytics/WebsiteAnalytics'));
const DomainsPage = lazy(() => import('./features/domains/DomainsPage'));
import OverviewPage from './pages/OverviewPage';
const SiteAuditPage = lazy(() => import('./pages/SiteAuditPage'));
const SeoReports = () => <section><h1>SEO Reports</h1><p>Coming Soon</p>
  <p>Search Console performance, queries and growth opportunities will be available here.</p></section>;


export default function AccountRoutes() {
  const { pathname, state } = useLocation();
  const authRoute = /^\/(sign-in|register)\/?$/i.test(pathname);
  const { user, loading } = useAuth();

  if (loading) {
    return <NdeCommonLoader immediate height="100dvh" title="Loading SiteIntel…" />;
  }

  if (!user) {
    return <AuthPage key={pathname} signup={/^\/register\/?$/i.test(pathname)} />;
  }

  if (authRoute) {
    return <Navigate to={state?.from && /^\/(overview|websites|analytics|audit|seo-reports|billing)(\/|$)/.test(state.from) ? state.from : '/overview'} replace />;
  }

  return (
    <WebsiteProvider>
      <AppShell>
        <Suspense fallback={<NdeCommonLoader height="calc(100dvh - 112px)" />}>
        <Routes>
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/websites" element={<DomainsPage />} />
          <Route path="/domains" element={<Navigate to="/websites" replace />} />
          <Route path="/analytics" element={<WebsiteAnalytics />} />
          <Route path="/seo-reports" element={<SeoReports />} />
          <Route path="/audit" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId" element={<SiteAuditPage />} />
          <Route path="/audit/:auditId/lighthouse/:runId" element={<SiteAuditPage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
        </Suspense>
      </AppShell>
    </WebsiteProvider>
  );
}
