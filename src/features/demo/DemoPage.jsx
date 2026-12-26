import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { WebsiteContext } from '../../contexts/WebsiteContext';
import { AppShell } from '../../layouts/AppShell';
import Home from '../../pages/HomePage';

const Settings = lazy(() => import('../../pages/Settings'));
const Analytics = lazy(() => import('../website-analytics/WebsiteAnalytics').then(m => ({default:m.Dashboard})));
const Audit = lazy(() => import('../../pages/SiteAuditPage'));
const Search = lazy(() => import('../../pages/SeoReports').then(m => ({default:m.SampleSearch})));
const site = {domainId:'sample', host:'store.example', verificationStatus:'verified', isActive:true};
const context = {websites:[site], verified:[site], selectedWebsite:site, selectedDomainId:site.domainId, selectWebsite(){}};

export default function DemoPage(){
  return <WebsiteContext.Provider value={context}><AppShell demo>
    <Routes>
      <Route path="settings" element={<Settings demo/>}/>
      <Route path="home" element={<Home/>}/>
      <Route path="analytics" element={<Analytics csvExport={false}/>}/>
      {['audit','audit/:auditId','audit/:auditId/lighthouse/:runId'].map(path=>
        <Route key={path} path={path} element={<Audit/>}/>)}
      <Route path="seo-reports" element={<Search/>}/>
      <Route path="*" element={<Navigate replace to="/home"/>}/>
    </Routes>
  </AppShell></WebsiteContext.Provider>;
}
