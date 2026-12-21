import { memo, useEffect, useState } from 'react';
import { Alert, Box } from '@mui/material';
import { useShallow } from 'zustand/react/shallow';
import NdeCommonLoader from '../../loader/NdeCommonLoader';
import { WidgetState } from '../../components';
import BreakdownCard from './components/BreakdownCard';
import FilterChips from './components/FilterChips';
import DetailsDialog from './details/DetailsDialog';
import ActivityCard from './widgets/ActivityCard';
import MapCard from './widgets/MapCard';
import AiReferralsCard from './widgets/AiReferralsCard';
import ConversionsCard from './widgets/ConversionsCard';
import TrafficOverview from './widgets/TrafficOverview';
import WebHeader from './widgets/WebHeader';
import { useWebContext, useWebLiveUpdates } from './hooks/useWebAnalytics';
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

const useSelectedWebsite = () => {
  const context = useWebContext();
  const { domainId, setDomainId } = useWebAnalyticsStore(
    useShallow(state => ({ domainId: state.domainId, setDomainId: state.setDomainId }))
  );
  const websites = context.data?.websites;

  useEffect(() => {
    if (!websites) return;
    if (!websites.some(website => website.domainId === domainId)) {
      setDomainId(websites[0]?.domainId ?? null);
    }
  }, [websites, domainId, setDomainId]);

  const valid = websites?.some(website => website.domainId === domainId);
  return { context, websites: websites || [], domainId: valid ? domainId : null };
};

const PageLoader = () => (
  <NdeCommonLoader
    height="calc(100vh - 220px)"
    minHeight="50vh"
    title="Loading analytics…"
    aria-label="Loading website analytics"
  />
);

const DashboardBody = () => {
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
      <FilterChips />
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
  const { context, websites, domainId } = useSelectedWebsite();
  const { filters } = useWebFilters();
  useWebLiveUpdates(domainId);

  if (context.isLoading) return <PageLoader />;

  return (
    <Box
      component="main"
      sx={{
        p: { xs: 2, md: 3 },
        pb: filters.length ? { xs: 12, md: 14 } : { xs: 2, md: 3 },
        maxWidth: 1600,
        mx: 'auto',
        width: '100%',
      }}
    >
      <WebHeader title={dashboard?.title || dashboard?.label || 'Analytics'} websites={websites} />

      {context.isError && !context.data ? (
        <WidgetState state="error" onRetry={context.refetch} minHeight={360} />
      ) : !websites.length ? (
        <Alert severity="info">
          No website is registered for analytics yet. Go to the Domains tab to register and verify your domain, then install the tracking script.
        </Alert>
      ) : !domainId ? null : (
        <DashboardBody />
      )}
    </Box>
  );
};

export default memo(WebsiteAnalytics);
