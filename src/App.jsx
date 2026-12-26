import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import NdeCommonLoader from './loader/NdeCommonLoader';
import PublicSite from './features/public/PublicSite';
import { AuthProvider } from './features/auth/AuthContext';
import { demoMode } from './demoMode';
import { pages } from './features/public/content';
import Metadata from './features/public/Metadata';

const AccountRoutes = lazy(() => import('./AccountRoutes'));
const Demo = lazy(() => import('./features/demo/DemoPage'));

export function App() {
  return <BrowserRouter basename={demoMode ? '/demo' : '/'}>
    <Metadata/>
    <Suspense fallback={<NdeCommonLoader height="100dvh"/>}>
      {demoMode ? <Demo/> : <AuthProvider><Routes>
        {Object.keys(pages).map(path => <Route key={path} path={path} element={<PublicSite path={path}/>}/>)}
        <Route path="/login" element={<Navigate replace to="/sign-in"/>}/>
        <Route path="/signup" element={<Navigate replace to="/register"/>}/>
        <Route path="*" element={<AccountRoutes/>}/>
      </Routes></AuthProvider>}
    </Suspense>
  </BrowserRouter>;
}
export default App;
