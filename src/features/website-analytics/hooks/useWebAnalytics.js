import { demoMode } from '../../../demoMode';
import { useCallback, useEffect, useMemo } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useShallow } from 'zustand/react/shallow';
import { browserTimezone, compactParams } from '../../../hooks/queryParams';
import { getAnalyticsSocket } from '../../../services/analyticsSocket';
import { webAnalyticsApi } from '../api/webAnalyticsApi';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import useWebFilters from './useWebFilters';

export const WEB_QUERY_ROOT = ['analytics', 'web'];
const STALE_TIME_MS = 60 * 1000;
const REALTIME_FALLBACK_MS = 60 * 1000;

export const useWebParams = () => {
  const { domainId, dateRange, interval } = useWebAnalyticsStore(
    useShallow(state => ({
      domainId: state.domainId,
      dateRange: state.dateRange,
      interval: state.interval,
    }))
  );
  const { filters } = useWebFilters();

  return useMemo(() => {
    const custom = dateRange.preset === 'custom';
    const customCompare = dateRange.isCompare && dateRange.compareMode === 'custom';
    return compactParams({
      domainId,
      timezone: browserTimezone(),
      preset: custom ? null : dateRange.preset,
      startDate: custom ? dateRange.startDate : null,
      endDate: custom ? dateRange.endDate : null,
      isCompare: String(Boolean(dateRange.isCompare)),
      compareMode: dateRange.isCompare ? dateRange.compareMode : null,
      compareStartDate: customCompare ? dateRange.compareStartDate : null,
      compareEndDate: customCompare ? dateRange.compareEndDate : null,
      interval,
      filters: filters.length ? JSON.stringify(filters) : null,
    });
  }, [domainId, dateRange, interval, filters]);
};

const useWebQuery = (name, fetcher, params, options = {}) => {
  const query = useQuery({
    queryKey: [...WEB_QUERY_ROOT, name, params],
    queryFn: ({ signal }) => fetcher(params, signal),
    staleTime: STALE_TIME_MS,
    placeholderData: keepPreviousData,
    retry: 1,
    enabled: Boolean(params.domainId),
    ...options,
  });
  return { ...query, data: query.data?.data, meta: query.data?.meta };
};

export const useWebContext = () => {
  const params = useMemo(() => ({ timezone: browserTimezone() }), []);
  return useWebQuery('context', webAnalyticsApi.context, params, {
    enabled: true,
    staleTime: 5 * 60 * 1000,
  });
};

const PAGE_DIMENSIONS = new Set(['page', 'entry_page', 'exit_page']);

export const useWebPageLink = () => {
  const { data } = useWebContext();
  const domainId = useWebAnalyticsStore(state => state.domainId);
  const siteUrl = data?.websites?.find(website => website.domainId === domainId)?.url;

  return useCallback(
    (dimension, value) => {
      if (!siteUrl || !PAGE_DIMENSIONS.has(dimension) || !String(value).startsWith('/')) {
        return null;
      }
      try {
        const base = new URL(/^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`);
        const url = new URL(value, base);
        return /^https?:$/.test(url.protocol) && url.host === base.host ? url.href : null;
      } catch {
        return null;
      }
    },
    [siteUrl]
  );
};

const useWebPagedQuery = (name, fetcher, baseParams, { page, pageSize, enabled = true }) => {
  const queryClient = useQueryClient();
  const params = useMemo(
    () => ({ ...baseParams, page, limit: pageSize }),
    [baseParams, page, pageSize]
  );
  const query = useWebQuery(name, fetcher, params, {
    enabled: enabled && Boolean(params.domainId),
  });
  const total = query.data?.total;

  useEffect(() => {
    if (!enabled || !params.domainId || total == null || page * pageSize >= total) return;
    const next = { ...params, page: page + 1 };
    queryClient.prefetchQuery({
      queryKey: [...WEB_QUERY_ROOT, name, next],
      queryFn: ({ signal }) => fetcher(next, signal),
      staleTime: STALE_TIME_MS,
    });
  }, [enabled, fetcher, name, page, pageSize, params, queryClient, total]);

  return query;
};

export const useWebSummary = () => useWebQuery('summary', webAnalyticsApi.summary, useWebParams());

export const useWebTimeseries = () =>
  useWebQuery('timeseries', webAnalyticsApi.timeseries, useWebParams());

export const useWebCtaClicks = ({ page, pageSize }) =>
  useWebPagedQuery('cta-clicks', webAnalyticsApi.ctaClicks, useWebParams(), { page, pageSize });

export const useWebBotTraffic = () =>
  useWebQuery('bot-traffic', webAnalyticsApi.botTraffic, useWebParams());

export const useWebAiReferrals = () =>
  useWebQuery('ai-referrals', webAnalyticsApi.aiReferrals, useWebParams());

export const useWebConversionBreakdown = (dimension, { page = 1, limit = 10 } = {}) => {
  const base = useWebParams();
  const params = useMemo(
    () => ({ ...base, dimension, page, limit }),
    [base, dimension, page, limit]
  );
  return useWebQuery('conversions', webAnalyticsApi.conversionBreakdown, params);
};

export const useWebBreakdown = (dimension, { limit = 10 } = {}) => {
  const base = useWebParams();
  const params = useMemo(() => ({ ...base, dimension, limit }), [base, dimension, limit]);
  return useWebQuery('breakdown', webAnalyticsApi.breakdown, params);
};

export const useWebBreakdownPage = (dimension, { search, sort, order, page, pageSize }) => {
  const base = useWebParams();
  const params = useMemo(
    () => compactParams({ ...base, dimension, search, sort, order }),
    [base, dimension, search, sort, order]
  );
  return useWebPagedQuery('breakdown-page', webAnalyticsApi.breakdown, params, {
    page,
    pageSize,
    enabled: Boolean(dimension),
  });
};

export const useWebVisitors = ({ page, pageSize }) =>
  useWebPagedQuery('visitors', webAnalyticsApi.visitors, useWebParams(), { page, pageSize });

export const useWebRealtime = () => {
  const domainId = useWebAnalyticsStore(state => state.domainId);
  const query = useQuery({
    queryKey: [...WEB_QUERY_ROOT, 'realtime', domainId],
    queryFn: async ({ signal }) =>
      (await webAnalyticsApi.realtime({ domainId, timezone: browserTimezone() }, signal)).data,
    enabled: Boolean(domainId),
    staleTime: Infinity,
    refetchInterval: demoMode ? 12000 : REALTIME_FALLBACK_MS,
    refetchOnWindowFocus: false,
  });
  return query;
};

const isLiveQuery = query => ['realtime', 'context'].includes(query.queryKey[2]);

// Subscribes to web:live / web:changed for the selected website.
export const useWebLiveUpdates = domainId => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (demoMode || !domainId) return undefined;
    const socket = getAnalyticsSocket();
    const subscribe = () => socket.emit('web:subscribe', { domainId });

    const onLive = payload => {
      if (payload?.domainId !== domainId) return;
      queryClient.setQueryData([...WEB_QUERY_ROOT, 'realtime', domainId], payload);
    };
    // "Users right now": only the count changes, the rest of the live payload stays.
    const onPresence = payload => {
      if (payload?.domainId !== domainId) return;
      queryClient.setQueryData([...WEB_QUERY_ROOT, 'realtime', domainId], current =>
        current ? { ...current, activeVisitors: payload.activeVisitors } : current
      );
    };
    const onChanged = payload => {
      if (payload?.domainId !== domainId) return;
      queryClient.invalidateQueries({
        queryKey: WEB_QUERY_ROOT,
        predicate: query => !isLiveQuery(query),
      });
    };

    socket.on('connect', subscribe);
    socket.on('web:live', onLive);
    socket.on('web:changed', onChanged);
    socket.on('web:presence', onPresence);
    if (socket.connected) subscribe();

    return () => {
      socket.off('connect', subscribe);
      socket.off('web:live', onLive);
      socket.off('web:changed', onChanged);
      socket.off('web:presence', onPresence);
      socket.emit('web:unsubscribe');
    };
  }, [domainId, queryClient]);
};
