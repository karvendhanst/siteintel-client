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
            'Try a different date range. If you just added this domain, check that the tracking script is installed and open your site to record a visit.'}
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

const DashboardBody = () => {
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
      {hasTraffic ? <TrafficPanels /> : <EmptyTraffic refresh={summary.refetch} refreshing={summary.isFetching} />}
    </>
  );
};

const TrafficPanels = () => {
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
      <DetailsDialog
        dimension={details}
        onClose={() => setDetails(null)}
        onDimensionChange={setDetails}
      />
    </>
  );
};

const WebsiteAnalytics = ({ dashboard }) => {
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
      <WebHeader title={dashboard?.title || dashboard?.label || 'Analytics'} host={selectedWebsite.host} />
      <DashboardBody />
    </Box>
  );
};

export default memo(WebsiteAnalytics);
