import { demoMode } from '../../demoMode';
import SetupState from '../../components/SetupState';
import { useQuery } from '@tanstack/react-query';
import { createAnalyticsClient } from '../../services/analyticsHttp';
import { Link } from 'react-router-dom';
import { WidgetState } from '../../components';
import { useWebsites } from '../../contexts/WebsiteContext';
import { memo, useEffect, useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import NdeCommonLoader from '../../loader/NdeCommonLoader';
import BreakdownCard from './components/BreakdownCard';
import FilterChips from './components/FilterChips';
import DetailsDialog from './details/DetailsDialog';
import ActivityCard from './widgets/ActivityCard';
import MapCard from './widgets/MapCard';
import AiReferralsCard from './widgets/AiReferralsCard';
import ConversionsCard from './widgets/ConversionsCard';
import TrafficOverview from './widgets/TrafficOverview';
import WebHeader from './widgets/WebHeader';
import { useWebLiveUpdates, useWebSummary, useWebRealtime } from './hooks/useWebAnalytics';
import useWebAnalyticsStore from './store/useWebAnalyticsStore';
import useWebFilters from './hooks/useWebFilters';
import useDashboardReady from './hooks/useDashboardReady';

const SOURCE_TABS = [
  { dimension: 'referrer', label: 'Referrers' },
  { dimension: 'channel', label: 'Channels' },
  { dimension: 'utm_campaign', label: 'Campaigns' },
];
const LOCATION_TABS = [
  { dimension: 'country', label: 'Countries' },
  { dimension: 'region', label: 'Regions' },
  { dimension: 'city', label: 'Cities' },
];
const PAGE_TABS = [
  { dimension: 'page', label: 'Pages' },
  { dimension: 'entry_page', label: 'Entry pages' },
  { dimension: 'exit_page', label: 'Exit pages' },
];
const TECH_TABS = [
  { dimension: 'browser', label: 'Browsers' },
  { dimension: 'os', label: 'OS' },
  { dimension: 'os_version', label: 'OS versions' },
  { dimension: 'device', label: 'Devices' },
];

const TwoColumns = ({ children }) => (
  <Box
    sx={{
      display: 'grid',
      gap: 2.5,
      mb: 2.5,
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
    }}
  >
    {children}
  </Box>
);

const PageLoader = () => (
  <NdeCommonLoader
    height="calc(100vh - 220px)"
    minHeight="50vh"
    title="Loading analytics…"
    aria-label="Loading website analytics"
  />
);

const EmptyTraffic = ({ refresh, refreshing }) => {
  const { selectedWebsite } = useWebsites();
  const { filters, clearFilters } = useWebFilters();
  const { data } = useWebRealtime();
  const filtered = filters.length > 0;
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={1} alignItems="center" textAlign="center">
        <Typography variant="body1" fontWeight={500}>
          {filtered ? 'No visits match these filters' : 'No visits recorded for this period'}
        </Typography>
        <Typography variant="body2" maxWidth={480}>
          {filtered ? 'Clear the filters to see all visits in this date range.' :
            'Check the date range or test tracking. Accept analytics on your site, switch tabs to send the pageview, then refresh here.'}
        </Typography>
        {data?.activeVisitors > 0 && <Typography variant="body2">Users right now: {data.activeVisitors}</Typography>}
        <Stack direction="row" alignItems="center" spacing={1} useFlexGap flexWrap="wrap" justifyContent="center">
          {filtered ? <Button variant="outlined" onClick={clearFilters}>Clear filters</Button> :
            <Button variant="outlined" component={Link} to="/websites" state={{ setupDomainId: selectedWebsite.domainId }}>
              Check tracking setup
            </Button>}
          <Button disabled={refreshing} onClick={() => refresh()}>Refresh</Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

const DashboardBody = ({ csvExport }) => {
  const summary = useWebSummary();
  if (summary.isLoading) return <PageLoader />;
  if (summary.isError && !summary.data) {
    return <WidgetState state="error" title="Could not load traffic" onRetry={() => summary.refetch()} />;
  }
  const metrics = summary.data?.metrics || [];
  const hasTraffic = metrics.some(metric => metric.value > 0 || metric.previous > 0);
  return (
    <>
      <FilterChips />
      {hasTraffic ? <TrafficPanels csvExport={csvExport} /> : <EmptyTraffic refresh={summary.refetch} refreshing={summary.isFetching} />}
    </>
  );
};

const TrafficPanels = ({ csvExport }) => {
  const [details, setDetails] = useState(null);
  const ready = useDashboardReady({
    location: LOCATION_TABS[0].dimension,
    source: SOURCE_TABS[0].dimension,
    page: PAGE_TABS[0].dimension,
    tech: TECH_TABS[0].dimension,
  });

  if (!ready) return <PageLoader />;

  return (
    <>
      <TrafficOverview />
      <ConversionsCard />
      <TwoColumns>
        <BreakdownCard tabs={LOCATION_TABS} onExpand={setDetails} />
        <BreakdownCard tabs={SOURCE_TABS} onExpand={setDetails} />
      </TwoColumns>
      <TwoColumns>
        <BreakdownCard tabs={PAGE_TABS} onExpand={setDetails} />
        <BreakdownCard tabs={TECH_TABS} onExpand={setDetails} />
      </TwoColumns>
      <TwoColumns>
        <MapCard />
        <AiReferralsCard onExpand={setDetails} />
      </TwoColumns>
      <ActivityCard />
      {!demoMode && <Typography variant="caption" component="p" sx={{mt:1.5,color:'text.secondary'}}>
        Approximate IP locations by <a style={{color:'inherit'}} href="https://db-ip.com/" target="_blank" rel="noopener noreferrer">DB-IP</a> (City Lite).
      </Typography>}
      <DetailsDialog csvExport={csvExport}
        dimension={details}
        onClose={() => setDetails(null)}
        onDimensionChange={setDetails}
      />
    </>
  );
};

export const Dashboard = ({ csvExport = true }) => {
  const { selectedWebsite } = useWebsites();
  const domainId = useWebAnalyticsStore(state => state.domainId);
  const setDomainId = useWebAnalyticsStore(state => state.setDomainId);
  const ready = domainId === selectedWebsite.domainId;
  useEffect(() => {
    if (!ready) setDomainId(selectedWebsite.domainId);
  }, [ready, selectedWebsite.domainId, setDomainId]);
  useWebLiveUpdates(ready ? domainId : null);
  const { filters } = useWebFilters();
  if (!ready) return null;
  return (
    <Box key={domainId} sx={{ pb: filters.length ? 12 : 2 }}>
      <WebHeader host={selectedWebsite.host} />
      <DashboardBody csvExport={csvExport} />
    </Box>
  );
};

const billing = createAnalyticsClient();

function WebsiteAnalytics(props) {
  const { selectedDomainId } = useWebsites();
  const query = useQuery({
    queryKey: ['billing', 'analytics-policy', selectedDomainId],
    queryFn: ({ signal }) => billing.get('/analytics/domains/' + selectedDomainId + '/access', {}, signal, { showErrorToast: false }),
    enabled: !!selectedDomainId, retry: false, refetchInterval: 30000,
  });
  const [now, setNow] = useState(Date.now);
  const grants = query.data?.data.filter(item => item.active && item.features.analytics &&
    (!item.expiresAt || Date.parse(item.expiresAt) > now)) ?? [];
  const nextExpiry = Math.min(...grants.filter(g => g.expiresAt).map(g => Date.parse(g.expiresAt)));
  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, nextExpiry - Date.now())));
    return () => clearTimeout(timer);
  }, [nextExpiry, now]);
  if (query.isLoading) return <PageLoader />;
  if (query.isError) return <Button onClick={() => query.refetch()}>Retry loading analytics access</Button>;
  if (!query.data?.enforceAnalytics) return null;
  if (!grants.length) {
    const expired = query.data.data.some(g=>g.features.analytics && Date.parse(g.expiresAt)<=Date.now());
    return <SetupState kind={expired?'expired':'locked'} action={expired?'Review renewal':'View Analytics options'} to="/billing?offer=website_analytics"/>;
  }
  const days = Math.max(...grants.map(item => item.limits.retentionDays));
  const events = grants.reduce((n, item) => n + item.remaining.analyticsEvents, 0);
  return <>
    <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
      <Typography variant="body2" color="text.secondary">
        {grants.some(g=>g.trial)?'Trial active':'Active'} · {days} days of history · {events ? events.toLocaleString()+' events left' : 'Event collection paused'} · {Number.isFinite(nextExpiry) && 'Expires '+new Date(nextExpiry).toLocaleString()}
      </Typography>
      <Button size="small" component={Link} to="/billing">Billing &amp; Usage</Button>
    </Stack>
    <Dashboard key={selectedDomainId + ':' + days} {...props} csvExport={grants.some(g => g.features.csvExport)} />
  </>;
}

export default memo(WebsiteAnalytics);
