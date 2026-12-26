import { Box, Button, Card, Chip, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import { responsiveTable } from '../components/responsiveTable';
import { useWebsites } from '../contexts/WebsiteContext';
import { siteAuditApi } from '../features/site-audit/api/siteAuditApi';
import { webAnalyticsApi } from '../features/website-analytics/api/webAnalyticsApi';
import { createAnalyticsClient } from '../services/analyticsHttp';
import { browserTimezone } from '../hooks/queryParams';
import { demoMode } from '../demoMode';

const billing = createAnalyticsClient();
const seo = createAnalyticsClient('/seo');
const quiet = { showErrorToast: false };
const format = n => n == null ? '—' : n.toLocaleString();

function ReportCard({ title, to, subtitle, rows, action, loading, error }) {
  return <Card variant="outlined" sx={{display:'flex',flexDirection:'column',p:2,gap:1,minWidth:0,borderRadius:1}}>
    <Typography component="h2" fontWeight={500}>{title}</Typography>
    <Typography variant="body2">{loading?<NdeCommonLoader height={32} title={'Loading '+title}/>:error?'Report unavailable. Open the report to retry.':subtitle}</Typography>
    <Stack component="dl" spacing={1} sx={{my:1,flex:1}}>
      {!loading && !error && rows.map(([label,value])=><Stack component="div" direction="row" key={label}
        justifyContent="space-between" alignItems="baseline" gap={1} sx={{borderBottom:1,borderColor:'divider',pb:1}}>
        <Typography component="dt" variant="body2">{label}</Typography>
        <Typography component="dd" sx={{fontSize:16,fontWeight:500,fontVariantNumeric:'tabular-nums'}}>{value}</Typography>
      </Stack>)}
    </Stack>
    <Button variant="outlined" component={Link} to={to}>{action}</Button>
  </Card>;
}

function Traffic({ domainId }) {
  const policy=useQuery({
    queryKey:['billing','analytics-policy',domainId],enabled:!demoMode,retry:false,refetchInterval:30000,
    queryFn:({signal})=>billing.get('/analytics/domains/'+domainId+'/access',{},signal,quiet)
  });
  const allowed=demoMode || (policy.data?.enforceAnalytics && policy.data.data.some(g=>g.active && g.features.analytics &&
    (!g.expiresAt || Date.parse(g.expiresAt)>Date.now())));
  const params={domainId,preset:'28days',timezone:browserTimezone(),isCompare:'false'};
  const summary=useQuery({
    queryKey:['analytics','web','summary',params],enabled:Boolean(allowed),retry:false,staleTime:60000,
    queryFn:({signal})=>webAnalyticsApi.summary(params,signal)
  });
  const metrics=summary.data?.data?.metrics || [];
  const value=key=>format(metrics.find(m=>m.key===key)?.value);
  return <ReportCard title="Website Analytics" to="/analytics" action="View analytics"
    loading={policy.isLoading||summary.isLoading} error={policy.isError||summary.isError}
    subtitle={allowed?'Last 28 days':'Review access and tracker installation to start measuring visits.'}
    rows={allowed?[['Visitors',value('visitors')],['Pageviews',value('views')],['Conversions',value('conversions')]]:[]}/>;
}

function Search({ domainId }) {
  const connection=useQuery({queryKey:['seo-connection'],enabled:!demoMode,retry:false,
    queryFn:({signal})=>seo.get('/connection',{},signal,quiet)});
  const access=useQuery({queryKey:['seo-access',domainId],enabled:!demoMode && !!connection.data?.connected,
    queryFn:({signal})=>seo.get('/access',{domainId},signal,quiet),retry:false,refetchInterval:30000});
  const preview=useQuery({queryKey:['demo-search-home'],enabled:demoMode,staleTime:Infinity,
    queryFn:async()=>{
      const {searchReport}=await import('../features/demo/search');
      return searchReport({dimension:'summary',type:'web'},Array.from({length:28},(_,i)=>i))[0];
    }});
  const snapshot=access.data?.active && Date.parse(access.data.expiresAt)>Date.now() && access.data.snapshot;
  const row=demoMode?preview.data:snapshot?.rows?.summary?.[0];
  const subtitle=demoMode?'28 days of Google Search':snapshot?snapshot.startDate+' – '+snapshot.endDate:
    connection.data?.connected?'Open Search Console reports to review your property.':'Connect Google Search Console to view search performance.';
  return <ReportCard title="SEO Reports" to="/seo-reports" action="View search reports" subtitle={subtitle}
    loading={connection.isLoading||access.isLoading||preview.isLoading} error={connection.isError||access.isError||preview.isError}
    rows={row?[['Clicks',format(row.clicks)],['Impressions',format(row.impressions)],['Average CTR',row.ctr==null?'—':(100*row.ctr).toFixed(2)+'%']]:[]}/>;
}

export default function HomePage(){
  const {selectedDomainId:domainId,websites,verified}=useWebsites();
  const {data:audits=[],isLoading,isError,refetch}=useQuery({
    queryKey:['overview-audits',domainId],enabled:!!domainId,staleTime:15000,
    queryFn:()=>siteAuditApi.listAudits({projectId:domainId,limit:6})
  });
  const latest=audits.find(a=>a.status==='completed');
  const pending=websites.filter(w=>w.verificationStatus!=='verified').length;
  return <Stack spacing={2}>
    {pending>0 && <Button component={Link} to="/websites" sx={{alignSelf:'start'}}>
      {verified.length} verified · {pending} awaiting verification — Review setup
    </Button>}
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(3,minmax(0,1fr))'}}}>
      <Traffic domainId={domainId}/>
      <ReportCard title="Site Audit" loading={isLoading} error={isError}
        subtitle={latest?'Latest completed scan':audits.length?'Latest scan · '+audits[0].status:'Run an audit to check technical issues and page health.'}
        rows={latest?[['Health score',latest.healthScore==null?'—':Math.round(latest.healthScore)+'/100'],
          ['Pages crawled',format(latest.pagesCrawled)],['Critical issues',format(latest.criticalIssues)]]:[]}
        to={latest?'/audit/'+encodeURIComponent(latest.id):'/audit'} action={latest?.criticalIssues?'Review critical issues':'View site audit'}/>
      <Search domainId={domainId}/>
    </Box>
    <Card variant="outlined" sx={{p:2,borderRadius:1}}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography component="h2" fontWeight={500}>Recent audits</Typography>
        <Button component={Link} to="/audit">View all</Button>
      </Stack>
      {isError?<Button onClick={()=>refetch()}>Retry loading audits</Button>:!audits.length?
        <Typography variant="body2">{isLoading?<NdeCommonLoader height={48} title="Loading audits"/>:'No audits yet for this website.'}</Typography>:
        <TableContainer><Table size="small" sx={responsiveTable(['','Status','Health','Critical issues','Created',''],'md')}>
          <TableHead><TableRow>{['Website','Status','Health','Critical issues','Created','Action'].map(h=><TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
          <TableBody>{audits.map(a=><TableRow key={a.id}>
            <TableCell sx={{overflowWrap:'anywhere'}}>{a.startUrl}</TableCell>
            <TableCell><Chip label={a.status} size="small" variant="outlined" color={a.status==='completed'?'success':'default'}/></TableCell>
            <TableCell>{a.healthScore==null?'—':Math.round(a.healthScore)+'/100'}</TableCell>
            <TableCell>{format(a.criticalIssues)}</TableCell>
            <TableCell>{a.createdAt?new Date(a.createdAt).toLocaleDateString():'—'}</TableCell>
            <TableCell><Button component={Link} to={'/audit/'+encodeURIComponent(a.id)}>Open</Button></TableCell>
          </TableRow>)}</TableBody>
        </Table></TableContainer>}
    </Card>
  </Stack>;
}
