import {responsiveTable} from '../components/responsiveTable';
import {searchReport} from '../features/demo/search';
﻿import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Box, Button, MenuItem, Paper, Stack, Tab, Tabs, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import VerifiedDomain from '../components/VerifiedDomain';
import Refresh from '@mui/icons-material/Refresh';
import Reconnect from '@mui/icons-material/Link';
import Disconnect from '@mui/icons-material/LinkOff';
import { useMediaQuery, IconButton, Tooltip } from '@mui/material';
import SetupState from '../components/SetupState';
import { useWebsites } from '../contexts/WebsiteContext';
import { Link } from 'react-router-dom';
const Snapshot = createContext(null);
import { createAnalyticsClient } from '../services/analyticsHttp';

const api = createAnalyticsClient('/seo');
const quiet = { showErrorToast: false };
const row = { direction: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 };
const labels = { query: 'Queries', page: 'Pages', country: 'Countries', device: 'Devices',
  searchAppearance: 'Search appearance', date: 'Dates' };
const types = { web: 'Web', image: 'Images', video: 'Video', news: 'News', discover: 'Discover', googleNews: 'Google News' };
const metrics = { clicks: 'Clicks', impressions: 'Impressions', ctr: 'Average CTR', position: 'Average position' };
const dateAgo = days => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' })
  .format(new Date(Date.now() - days * 86400000));
const format = (value, key) => value == null || (key === 'position' && !value) ? '—'
  : key === 'ctr' ? (100 * value).toFixed(2) + '%' : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

function useReport(body, enabled = true) {
  const {selectedDomainId:domainId} = useWebsites();
  const snapshot = useContext(Snapshot);
  const query = useQuery({ queryKey: ['seo', domainId, body], enabled:enabled && !snapshot,
    retry: false, staleTime: 60000, gcTime: 300000,
    queryFn: () => api.post('/reports', {...body,domainId}, quiet) });
  if (!snapshot) return query;
  if(snapshot.demo) return {data:enabled?searchReport(body,snapshot.dates):null,refetch:()=>{}};
  return {data:body.offset ? [] : snapshot.rows[body.dimension] || []};
}

function Status({ query }) {
  if (query.isError) return <Alert severity="error" action={<Button onClick={() => query.refetch()}>Retry</Button>}>
    {query.error.response?.data?.message || 'Unable to load Search Console data.'}</Alert>;
  return query.isFetching ? <NdeCommonLoader height={40} title="Loading SEO reports" /> : null;
}

function Results({ columns, rows }) {
  if (!rows.length) return <Box p={3}>No data returned by Google for this report.</Box>;
  return <TableContainer sx={{ maxHeight: 480 }}>
    <Table stickyHeader size="small" sx={responsiveTable(columns.map((c,i)=>i && String(c).length<20?c:""), 'md')}>
      <TableHead><TableRow>{columns.map((name, i) =>
        <TableCell key={name} align={i ? 'right' : 'left'} sx={{ whiteSpace: 'nowrap' }}>{name}</TableCell>)}</TableRow></TableHead>
      <TableBody>{rows.map((values, index) => <TableRow hover key={index}>
        {values.map((value, i) => <TableCell key={i} align={i ? 'right' : 'left'}
          sx={{ py: 1.5, overflowWrap: 'anywhere', minWidth: i ? 94 : 200 }}>{value ?? '—'}</TableCell>)}
      </TableRow>)}</TableBody>
    </Table>
  </TableContainer>;
}

function Breakdown({ filters, dimensions, keys }) {
  const [dimension, select] = useState(dimensions[0]);
  const [offset, setOffset] = useState(0);
  const report = useReport({ ...filters, dimension, offset });
  const rows = report.data;
  return <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
    <Tabs allowScrollButtonsMobile variant="scrollable" scrollButtons="auto" value={dimension}
      onChange={(_, value) => { select(value); setOffset(0); }}>
      {dimensions.map(d => <Tab key={d} value={d} label={labels[d]} />)}
    </Tabs>
    <Status query={report} />
    {rows && <>
      <Results columns={[labels[dimension], ...keys.map(k => metrics[k])]}
        rows={rows.map(item => [item.keys[0], ...keys.map(k => format(item[k], k))])} />
      <Stack {...row} justifyContent="flex-end" p={1.5}>
        <Typography variant="body2" color="text.secondary">{rows.length ? (offset + 1) + '–' + (offset + rows.length) : 'End of results'}</Typography>
        <Button disabled={!offset} onClick={() => setOffset(offset - 1000)}>Previous</Button>
        <Button disabled={rows.length < 1000} onClick={() => setOffset(offset + 1000)}>Next</Button>
      </Stack>
    </>}
  </Paper>;
}

function Performance({ site }) {
  const snapshot = useContext(Snapshot);
  const [type, setType] = useState('web');
  const [startDate, start] = useState(() => snapshot?.startDate || dateAgo(30));
  const [endDate, end] = useState(() => snapshot?.endDate || dateAgo(3));
  const [metric, choose] = useState('clicks');
  const valid = Boolean(startDate && endDate && startDate <= endDate && endDate <= dateAgo(0));
  const filters = { site, kind: 'performance', type, startDate, endDate };
  const summary = useReport({ ...filters, dimension: 'summary' }, valid);
  const days = useReport({ ...filters, dimension: 'date' }, valid);
  const feed = ['discover', 'googleNews'].includes(type);
  const keys = Object.keys(metrics).filter(k => !feed || k !== 'position');
  const dimensions = Object.keys(labels).filter(k => !feed || !['query', 'searchAppearance'].includes(k));
  const series = days.data || [];
  const max = Math.max(0.00001, ...series.map(d => d[metric] || 0));
  return <>
    {snapshot && !snapshot.demo ? <Typography variant="body2" color="text.secondary">Web search from {startDate} to {endDate} (Pacific time). Saved report for {snapshot.site}.</Typography> :
    <Stack {...row}>
      <TextField select size="small" label="Search type" value={type} sx={{ minWidth: 160 }}
        onChange={e => { setType(e.target.value); choose('clicks'); }}>
        {Object.entries(types).map(([k,v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      {[['From', startDate, start], ['To', endDate, end]].map(([label, value, change]) =>
        <TextField key={label} type="date" size="small" label={label} value={value} inputProps={{ max: dateAgo(0) }}
          InputLabelProps={{ shrink: true }} onChange={e => change(e.target.value)} />)}
      <Typography variant="body2" color="text.secondary">Final data · Pacific time</Typography>
    </Stack>}
    {!valid ? <Alert severity="info">Choose a valid date range ending today or earlier.</Alert> : <>
      <Status query={summary} />
      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <Box display="grid" sx={{ gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(' + keys.length + ', 1fr)' } }}>
          {keys.map(k => <Button key={k} aria-pressed={metric === k} onClick={() => choose(k)}
            sx={{ p: 2, borderRadius: 0, alignItems: 'start', flexDirection: 'column',
              color: metric === k ? 'primary.main' : 'text.primary', bgcolor: metric === k ? 'action.selected' : 'transparent' }}>
            <Typography variant="body2">{metrics[k]}</Typography>
            <Typography variant="h5">{format(summary.data?.[0]?.[k], k)}</Typography>
          </Button>)}
        </Box>
        <Status query={days} />
        {series.length > 0 && <Box p={2}>
          <Stack direction="row" alignItems="end" height={150} gap="1px" role="img" aria-label={metrics[metric] + ' by day'}>
            {series.map(d => <Box key={d.keys[0]} title={d.keys[0] + ' · ' + format(d[metric], metric)}
              sx={{ flex: 1, height: ((d[metric] || 0) / max * 100) + '%', bgcolor: 'primary.main',
                borderRadius: 1, '&:hover': { opacity: 0.7 } }} />)}
          </Stack>
          <Stack {...row} justifyContent="space-between" color="text.secondary" typography="caption" mt={1}>
            <span>{series[0].keys[0]}</span><span>{series.at(-1).keys[0]}</span>
          </Stack>
        </Box>}
      </Paper>
      <Breakdown key={JSON.stringify(filters)} filters={filters} dimensions={dimensions} keys={keys} />
    </>}
  </>;
}

function Sitemaps({ site }) {
  const report = useReport({ kind: 'sitemaps', site });
  return <Paper variant="outlined">
    <Status query={report} />
    {report.data && <Results columns={['Sitemap', 'Status', 'Last read', 'Errors', 'Warnings']}
      rows={report.data.map(s => [s.path, s.isPending ? 'Pending' : Number(s.errors) ? 'Error' : 'Processed',
        s.lastDownloaded?.slice(0,10), s.errors || 0, s.warnings || 0])} />}
  </Paper>;
}

function Inspection({ site }) {
  const demo=useContext(Snapshot)?.demo;
  const [inspectionUrl, inspect] = useState('');
  const report = useReport({ kind: 'inspect', site, inspectionUrl }, Boolean(inspectionUrl));
  const result = report.data?.indexStatusResult;
  return <>
    <Stack {...row} component="form" onSubmit={event => {
      event.preventDefault();
      const url = event.currentTarget.elements.url.value.trim();
      if (url === inspectionUrl) report.refetch();
      else inspect(url);
    }}>
      <TextField required defaultValue={demo?site+"products/mug":undefined} type="url" name="url" label="URL in this property" size="small" sx={{ flex: 1, minWidth: 220 }} />
      <Button variant="contained" type="submit" disabled={report.isFetching}>Inspect URL</Button>
    </Stack>
    <Status query={report} />
    {result && <Paper variant="outlined"><Results columns={['Indexed version', inspectionUrl]} rows={[
      ['Coverage', result.coverageState], ['Last crawl', result.lastCrawlTime], ['Indexing', result.indexingState],
      ['Page fetch', result.pageFetchState], ['Robots.txt', result.robotsTxtState], ['Google canonical', result.googleCanonical],
      ['Declared canonical', result.userCanonical], ['Rich results', report.data.richResultsResult?.verdict]
    ]} /></Paper>}
  </>;
}

function Reports({access}) {
  const demo=useContext(Snapshot)?.demo;
  const {selectedDomainId:domainId} = useWebsites();
  const cache = useQueryClient();
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const sites = useReport({ kind: 'sites' }, !!access && !access.snapshot && (access.eligible || access.active));
  const [selected, select] = useState('');
  const [tab, change] = useState(0);
  const site = sites.data?.includes(selected) ? selected : sites.data?.[0];
  async function activate() {
    setLoading(true);
    setError('');
    try {
      await api.post('/trial',{domainId,site},quiet);
      await Promise.all(['seo-access','billing'].map(key=>cache.invalidateQueries({queryKey:[key]})));
    } catch (err) { setError(err.response?.data?.message || 'Could not sync with Google. Please retry.'); }
    finally { setLoading(false); }
  }
  if (!access) return null;
  if (access.snapshot) return <Snapshot.Provider value={access.snapshot}>
    <Performance site={access.snapshot.site}/>
  </Snapshot.Provider>;
  if (!access.active && !access.eligible) return <Alert severity="info">Your account has already used its SEO trial. <Link to="/billing?offer=seo_reports">View access</Link></Alert>;
  return <>
    <Status query={sites} />
    {sites.data?.length === 0 && <Alert severity="info">No verified properties found. Verify a property in Search Console or reconnect with another account.</Alert>}
    {site && <>
      <Stack {...row}>
        <TextField label="Search Console property" select size="small" sx={{ width: '100%', maxWidth: 420 }}
          value={site} onChange={e => select(e.target.value)}>
          {sites.data.map(url => <MenuItem key={url} value={url}>{url}</MenuItem>)}
        </TextField>
        {!demo && <Button href={'https://search.google.com/search-console?resource_id=' + encodeURIComponent(site)}
          target="_blank" rel="noopener noreferrer">Open Search Console ↗</Button>}
      </Stack>
      {!access.active ? <Paper variant="outlined" sx={{p:3}}>
        <Stack spacing={2} alignItems="flex-start">
          <Typography variant="h6">Explore your Google search performance</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {access.emailVerified ? <Button variant="contained" loading={loading} onClick={activate}>
            Start free SEO trial
          </Button> : <Button component={Link} to="/billing">Verify email to continue</Button>}
        </Stack>
      </Paper> : <>
      <Tabs allowScrollButtonsMobile variant="scrollable" value={tab} onChange={(_, t) => change(t)}>
        <Tab label="Performance" /><Tab label="Sitemaps" /><Tab label="URL inspection" />
      </Tabs>
      {tab === 0 ? <Performance site={site} /> : tab === 1 ? <Sitemaps site={site} /> : <Inspection key={site} site={site} />}
      </>}
    </>}
  </>;
}

export default function SeoReports() {
  const {selectedDomainId} = useWebsites();
  return <WebsiteReports key={selectedDomainId} domainId={selectedDomainId}/>;
}

function WebsiteReports({domainId}) {
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [oauth, setOauth] = useState(() => new URLSearchParams(location.search).get('google'));
  const connection = useQuery({ queryKey: ['seo-connection'], queryFn: () => api.get('/connection', {}, undefined, quiet), retry: false });
  const linked = connection.data?.connected;
  const access = useQuery({queryKey:['seo-access',domainId], enabled:!!linked,
    queryFn:()=>api.get('/access',{domainId},undefined,quiet),retry:false});
  const expiry = Date.parse(access.data?.expiresAt);
  const [now, setNow] = useState(Date.now);
  useEffect(()=>{
    if (!Number.isFinite(expiry)) return;
    const timer = setTimeout(()=>setNow(Date.now()),Math.min(2147483647,Math.max(0,expiry-Date.now())));
    return ()=>clearTimeout(timer);
  },[expiry]);
  const compact = useMediaQuery('(max-width:639px)');
  async function manage(disconnect) {
    if (disconnect && !window.confirm('Remove the saved Google credentials from SiteIntel?')) return;
    setBusy(true);
    try {
      if (!disconnect) return window.location.assign((await api.post('/connect', {})).url);
      await api.delete('/connection');
      cache.setQueryData(['seo-connection'], { connected: false });
      cache.removeQueries({ queryKey: ['seo'] });
      cache.removeQueries({ queryKey: ['seo-access'] });
      setOauth(null);
    } catch {
      // The shared HTTP client displays the error.
    } finally { setBusy(false); }
  }
  return <Stack spacing={2.5}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
      <VerifiedDomain inline/>
      {linked && <Stack direction="row" role="group" aria-label="Search Console actions"
        sx={{flexShrink:0,gap:{xs:0,md:1}}}>
        {[
          ['Refresh', Refresh, () => {access.refetch();cache.invalidateQueries({queryKey:['seo']});}],
          ['Reconnect', Reconnect, () => manage(false)],
          ['Disconnect', Disconnect, () => manage(true)]
        ].map(([label,Icon,onClick])=>{
          const color = label==='Disconnect'?'error':'primary';
          return compact ? <Tooltip key={label} title={label}>
            <span><IconButton aria-label={label} disabled={busy} color={color} onClick={onClick}><Icon fontSize="small"/></IconButton></span>
          </Tooltip> : <Button key={label} disabled={busy} color={color} onClick={onClick}>{label}</Button>;
        })}
      </Stack>}
    </Stack>
    {oauth && oauth !== 'connected' && <Alert severity="warning" onClose={() => setOauth(null)}>
      {oauth === 'cancelled' ? 'Google authorization was cancelled.' : 'Google connection failed or expired. Please try again.'}</Alert>}
    <Status query={connection} />
    {linked ? <>
      <Status query={access}/>
      {expiry <= now ? <Alert severity="info">Your SEO access has expired. <Link to="/billing?offer=seo_reports">Review access</Link></Alert> :
        !access.isError && <Reports access={access.data}/>}
    </> : linked === false && <SetupState kind="google" action="Connect with Google" disabled={busy} onAction={()=>manage(false)}/>}
  </Stack>;
}

export function SampleSearch() {
  const dates=Array.from({length:28},(_,i)=>dateAgo(30-i));
  return <Snapshot.Provider value={{demo:true,dates,startDate:dates[0],endDate:dates.at(-1)}}>
    <Stack spacing={2}>
      <Reports access={{active:true}}/>
    </Stack>
  </Snapshot.Provider>;
}
