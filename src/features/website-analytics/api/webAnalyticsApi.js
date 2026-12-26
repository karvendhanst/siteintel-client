import { demoMode } from '../../../demoMode';
import { createAnalyticsClient } from '../../../services/analyticsHttp';

const client = demoMode ? {} : createAnalyticsClient('/analytics/web');
const get = (path, params, signal) => demoMode
  ? import('../../demo/traffic').then(m => m.report(path, params))
  : client.get(path, params, signal);
const download = demoMode ? () => Promise.reject(Error('Demo report')) : client.download;

export const webAnalyticsApi = {
  context: (params, signal) => get('/context', params, signal),
  summary: (params, signal) => get('/summary', params, signal),
  timeseries: (params, signal) => get('/timeseries', params, signal),
  breakdown: (params, signal) => get('/breakdown', params, signal),
  conversionBreakdown: (params, signal) => get('/conversions/breakdown', params, signal),
  visitors: (params, signal) => get('/visitors', params, signal),
  ctaClicks: (params, signal) => get('/cta-clicks', params, signal),
  botTraffic: (params, signal) => get('/bot-traffic', params, signal),
  aiReferrals: (params, signal) => get('/ai-referrals', params, signal),
  realtime: (params, signal) => get('/realtime', params, signal),
  exportBreakdown: params => download('/breakdown/export', params),
};

const eventsPath = (domainId, path = '') => `/events/${encodeURIComponent(domainId)}${path}`;
const data = async promise => (await promise).data;

export const webEventsApi = {
  catalog: (domainId, params, signal) =>
    data(get(eventsPath(domainId, '/catalog'), params, signal)),
  params: (domainId, params, signal) => data(get(eventsPath(domainId, '/params'), params, signal)),
  paramValues: (domainId, params, signal) =>
    data(get(eventsPath(domainId, '/param-values'), params, signal)),
  definitions: (domainId, params, signal) =>
    data(get(eventsPath(domainId, '/definitions'), params, signal)),
  createDefinition: (domainId, body) => client.post(eventsPath(domainId, '/definitions'), body),
  updateDefinition: (domainId, id, body) =>
    client.put(eventsPath(domainId, `/definitions/${encodeURIComponent(id)}`), body),
  deleteDefinition: (domainId, id) =>
    client.delete(eventsPath(domainId, `/definitions/${encodeURIComponent(id)}`)),
  previewDefinition: (domainId, body) =>
    client.post(eventsPath(domainId, '/definitions/preview'), body, { showErrorToast: false }),
  conversions: (domainId, params, signal) =>
    data(get(eventsPath(domainId, '/conversions'), params, signal)),
  addConversion: (domainId, body) => client.post(eventsPath(domainId, '/conversions'), body),
  updateConversion: (domainId, eventName, body) =>
    client.patch(eventsPath(domainId, `/conversions/${encodeURIComponent(eventName)}`), body),
  removeConversion: (domainId, eventName) =>
    client.delete(eventsPath(domainId, `/conversions/${encodeURIComponent(eventName)}`)),
};
