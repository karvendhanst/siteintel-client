import { useMemo } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { webEventsApi } from '../api/webAnalyticsApi';
import { WEB_QUERY_ROOT, useWebParams } from './useWebAnalytics';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import { isAnalyticsPermissionError } from '../../../permissions/analyticsPermissions';

const eventsKey = (domainId, ...parts) => [...WEB_QUERY_ROOT, 'events', domainId, ...parts];

export const fieldErrorsOf = error =>
  Object.fromEntries(
    (error?.response?.data?.errors || [])
      .filter(item => item?.field)
      .map(item => [item.field, item.message])
  );

export const errorMessageOf = error =>
  error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';

const useDomainId = () => useWebAnalyticsStore(state => state.domainId);

const useEventRangeParams = () => {
  const params = useWebParams();
  return useMemo(() => {
    const { domainId: _domainId, filters: _filters, interval: _interval, ...rangeParams } = params;
    return rangeParams;
  }, [params]);
};

export const useEventCatalog = ({ enabled = true } = {}) => {
  const domainId = useDomainId();
  const params = useWebParams();
  const catalogParams = useMemo(() => {
    const { domainId: _domainId, filters: _filters, interval: _interval, ...rest } = params;
    return rest;
  }, [params]);
  return useQuery({
    queryKey: eventsKey(domainId, 'catalog', catalogParams),
    queryFn: ({ signal }) => webEventsApi.catalog(domainId, catalogParams, signal),
    enabled: enabled && Boolean(domainId),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
};

export const useEventParams = eventName => {
  const domainId = useDomainId();
  return useQuery({
    queryKey: eventsKey(domainId, 'params', eventName || null),
    queryFn: ({ signal }) => webEventsApi.params(domainId, eventName ? { eventName } : {}, signal),
    enabled: Boolean(domainId),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
};

export const useParamValues = ({ param, type, enabled = true }) => {
  const domainId = useDomainId();
  const params = useMemo(() => ({ param, type }), [param, type]);
  return useQuery({
    queryKey: eventsKey(domainId, 'values', params),
    queryFn: ({ signal }) => webEventsApi.paramValues(domainId, params, signal),
    enabled: enabled && Boolean(domainId && param && type === 'string'),
    staleTime: 10 * 60 * 1000,
  });
};

export const useEventDefinitions = () => {
  const domainId = useDomainId();
  const params = useEventRangeParams();
  return useQuery({
    queryKey: eventsKey(domainId, 'definitions', params),
    queryFn: ({ signal }) => webEventsApi.definitions(domainId, params, signal),
    enabled: Boolean(domainId),
    staleTime: 60 * 1000,
  });
};

export const useConversionConfigs = () => {
  const domainId = useDomainId();
  const params = useEventRangeParams();
  return useQuery({
    queryKey: eventsKey(domainId, 'conversions', params),
    queryFn: ({ signal }) => webEventsApi.conversions(domainId, params, signal),
    enabled: Boolean(domainId),
    staleTime: 60 * 1000,
  });
};

export const useEventsMutation = (mutationFn, { success, onSuccess, onError } = {}) => {
  const queryClient = useQueryClient();
  const domainId = useDomainId();
  return useMutation({
    mutationFn: variables => mutationFn(domainId, variables),
    onSuccess: (result, variables) => {
      if (success)
        toast.success(typeof success === 'function' ? success(result, variables) : success);
      queryClient.invalidateQueries({ queryKey: WEB_QUERY_ROOT });
      onSuccess?.(result, variables);
    },
    onError: (error, variables) => {
      if (isAnalyticsPermissionError(error)) {
        toast.error("You don't have permission to make this change.");
      }
      onError?.(error, variables);
    },
  });
};

export const usePreviewDefinition = () => {
  const domainId = useDomainId();
  return useMutation({ mutationFn: body => webEventsApi.previewDefinition(domainId, body) });
};
