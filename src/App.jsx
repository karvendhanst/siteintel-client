import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import PublicSite from './features/public/PublicSite';
import { AuthProvider } from './features/auth/AuthContext';

const AccountRoutes = lazy(() => import('./AccountRoutes'));

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<PublicSite page="home" />} />
          <Route path="/pricing" element={<PublicSite page="pricing" />} />
          <Route path="/demo" element={<PublicSite page="demo" />} />
          <Route path="*" element={
            <Suspense fallback={<NdeCommonLoader height="100dvh" />}>
              <AccountRoutes />
            </Suspense>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
