import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Box, Button, LinearProgress, MenuItem, Paper, Stack, Tab, Tabs, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import Insights from '@mui/icons-material/InsightsOutlined';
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
  return useQuery({ queryKey: ['seo', body], enabled, retry: false, staleTime: 60000, gcTime: 300000,
    queryFn: () => api.post('/reports', body, quiet) });
}

function Status({ query }) {
  if (query.isError) return <Alert severity="error" action={<Button onClick={() => query.refetch()}>Retry</Button>}>
    {query.error.response?.data?.message || 'Unable to load Search Console data.'}</Alert>;
  return query.isFetching ? <LinearProgress /> : null;
}

function Results({ columns, rows }) {
  if (!rows.length) return <Box p={3}>No data returned by Google for this report.</Box>;
  return <TableContainer sx={{ maxHeight: 480 }}>
    <Table stickyHeader size="small">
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
    <Tabs variant="scrollable" scrollButtons="auto" value={dimension}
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
  const [type, setType] = useState('web');
  const [startDate, start] = useState(() => dateAgo(30));
  const [endDate, end] = useState(() => dateAgo(3));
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
    <Stack {...row}>
      <TextField select size="small" label="Search type" value={type} sx={{ minWidth: 160 }}
        onChange={e => { setType(e.target.value); choose('clicks'); }}>
        {Object.entries(types).map(([k,v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
      </TextField>
      {[['From', startDate, start], ['To', endDate, end]].map(([label, value, change]) =>
        <TextField key={label} type="date" size="small" label={label} value={value} inputProps={{ max: dateAgo(0) }}
          InputLabelProps={{ shrink: true }} onChange={e => change(e.target.value)} />)}
      <Typography variant="body2" color="text.secondary">Final data · Pacific time</Typography>
    </Stack>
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
                borderRadius: '3px 3px 0 0', '&:hover': { opacity: 0.7 } }} />)}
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
      <TextField required type="url" name="url" label="URL in this property" size="small" sx={{ flex: 1, minWidth: 220 }} />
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

function Reports() {
  const sites = useReport({ kind: 'sites' });
  const [selected, select] = useState('');
  const [tab, change] = useState(0);
  const site = sites.data?.includes(selected) ? selected : sites.data?.[0];
  return <>
    <Status query={sites} />
    {sites.data?.length === 0 && <Alert severity="info">No verified properties found. Verify a property in Search Console or reconnect with another account.</Alert>}
    {site && <>
      <Stack {...row}>
        <TextField label="Search Console property" select size="small" sx={{ width: '100%', maxWidth: 420 }}
          value={site} onChange={e => select(e.target.value)}>
          {sites.data.map(url => <MenuItem key={url} value={url}>{url}</MenuItem>)}
        </TextField>
        <Button href={'https://search.google.com/search-console?resource_id=' + encodeURIComponent(site)}
          target="_blank" rel="noopener noreferrer">Open Search Console ↗</Button>
      </Stack>
      <Tabs variant="scrollable" value={tab} onChange={(_, t) => change(t)}>
        <Tab label="Performance" /><Tab label="Sitemaps" /><Tab label="URL inspection" />
      </Tabs>
      {tab === 0 ? <Performance site={site} /> : tab === 1 ? <Sitemaps site={site} /> : <Inspection key={site} site={site} />}
    </>}
  </>;
}

export default function SeoReports() {
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [oauth, setOauth] = useState(() => new URLSearchParams(location.search).get('google'));
  const connection = useQuery({ queryKey: ['seo-connection'], queryFn: () => api.get('/connection', {}, undefined, quiet), retry: false });
  const linked = connection.data?.connected;
  async function manage(disconnect) {
    if (disconnect && !window.confirm('Remove the saved Google credentials from SiteIntel?')) return;
    setBusy(true);
    try {
      if (!disconnect) return window.location.assign((await api.post('/connect', {})).url);
      await api.delete('/connection');
      cache.setQueryData(['seo-connection'], { connected: false });
      cache.removeQueries({ queryKey: ['seo'] });
      setOauth(null);
    } catch {
      // The shared HTTP client displays the error.
    } finally { setBusy(false); }
  }
  return <Stack spacing={2.5}>
    <Stack {...row} justifyContent="space-between">
      <Typography component="h1" variant="body1" fontWeight={500}>SEO Reports</Typography>
      {linked && <Stack {...row}>
        <Button onClick={() => cache.invalidateQueries({ queryKey: ['seo'] })}>Refresh</Button>
        <Button disabled={busy} onClick={() => manage(false)}>Reconnect</Button>
        <Button disabled={busy} color="error" onClick={() => manage(true)}>Disconnect</Button>
      </Stack>}
    </Stack>
    {oauth && oauth !== 'connected' && <Alert severity="warning" onClose={() => setOauth(null)}>
      {oauth === 'cancelled' ? 'Google authorization was cancelled.' : 'Google connection failed or expired. Please try again.'}</Alert>}
    <Status query={connection} />
    {linked ? <Reports /> : linked === false && <Paper variant="outlined">
      <Stack spacing={2} alignItems="center" textAlign="center" sx={{ px: 3, py: 7 }}>
        <Insights color="primary" sx={{ fontSize: 40 }} />
        <Typography variant="h6">Connect Google Search Console</Typography>
        <Typography variant="body2" color="text.secondary" maxWidth={440}>
          See how people find your site on Google, review sitemaps and check indexed URLs. SiteIntel requests read-only access.
        </Typography>
        <Button variant="contained" disabled={busy} onClick={() => manage(false)}>Connect with Google</Button>
      </Stack>
    </Paper>}
  </Stack>;
}
