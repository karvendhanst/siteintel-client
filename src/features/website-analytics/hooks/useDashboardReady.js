import {
  useWebAiReferrals,
  useWebBreakdown,
  useWebRealtime,
  useWebSummary,
  useWebTimeseries,
  useWebVisitors,
} from './useWebAnalytics';

const useDashboardReady = ({ location, source, page, tech }) => {
  const queries = [
    useWebSummary(),
    useWebTimeseries(),
    useWebRealtime(),
    useWebAiReferrals(),
    useWebBreakdown('country', { limit: 100 }),
    useWebVisitors({ page: 1, pageSize: 10 }),
    useWebBreakdown(location),
    useWebBreakdown(source),
    useWebBreakdown(page),
    useWebBreakdown(tech),
  ];
  return !queries.some(query => query.isLoading);
};

export default useDashboardReady;
