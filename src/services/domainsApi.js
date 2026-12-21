import { createAnalyticsClient } from './analyticsHttp';

const client = createAnalyticsClient('/analytics/domains');

export const domainsApi = {
  list: () => client.get('/'),
  get: (domainId) => client.get(`/${encodeURIComponent(domainId)}`),
  register: (body) => client.post('/', body),
  update: (domainId, body) => client.patch(`/${encodeURIComponent(domainId)}`, body),
  remove: (domainId) => client.delete(`/${encodeURIComponent(domainId)}`),
  verify: (domainId, method) =>
    client.post(`/${encodeURIComponent(domainId)}/verify`, method ? { method } : {}),
  trackingScript: (domainId) => client.get(`/${encodeURIComponent(domainId)}/tracking-script`),
  rotateKey: (domainId) => client.post(`/${encodeURIComponent(domainId)}/tracking-key/rotate`),
};
