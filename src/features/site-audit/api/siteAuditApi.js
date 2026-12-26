import { demoMode } from '../../../demoMode';
import { useSyncExternalStore } from 'react';

import { auditBase as BASE_URL } from '../../../services/apiOrigin';

let inFlightCount = 0;
const loadingListeners = new Set();

function notifyLoading() {
  for (const listener of loadingListeners) listener();
}

export function useIsFetching() {
  return useSyncExternalStore(
    (listener) => {
      loadingListeners.add(listener);
      return () => loadingListeners.delete(listener);
    },
    () => inFlightCount > 0
  );
}

async function request(path, { method = 'GET', body, raw = false } = {}) {
  if (demoMode) return import('../../demo/audits').then(m => m.report(path, method));
  inFlightCount += 1;
  notifyLoading();
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (raw && response.ok) return response;

    const isJson = response.headers.get('content-type')?.includes('json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const serverMsg =
        data?.error?.message ||
        data?.message ||
        (typeof data?.error === 'string' ? data.error : null);
      const error = new Error(serverMsg || `Request failed (${response.status})`);
      error.status = response.status;
      error.code = data?.error?.code;
      error.details = data?.error?.details;
      throw error;
    }

    return data;
  } finally {
    inFlightCount = Math.max(0, inFlightCount - 1);
    notifyLoading();
  }
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

let issueTypesCachePromise = null;

export const siteAuditApi = {
  baseUrl: BASE_URL,
  getLimits: () => request('/limits'),
  getIssueTypes: () => {
    if (!issueTypesCachePromise) {
      issueTypesCachePromise = request('/issue-types').catch((err) => {
        issueTypesCachePromise = null;
        throw err;
      });
    }
    return issueTypesCachePromise;
  },
  startAudit: (input) => request('/audits', { method: 'POST', body: input }),
  listAudits: (params) => request(`/audits${buildQuery(params)}`),
  getAudit: (id) => request(`/audits/${id}`),
  getSummary: (id) => request(`/audits/${id}/summary`),
  getProgress: (id) => request(`/audits/${id}/progress`),
  getCrawlability: (id) => request(`/audits/${id}/crawlability`),
  listIssues: (id, params) => request(`/audits/${id}/issues${buildQuery(params)}`),
  listPages: (id, params) => request(`/audits/${id}/pages${buildQuery(params)}`),
  getPage: (id, pageId) => request(`/audits/${id}/pages/${encodeURIComponent(pageId)}`),
  listLighthouse: (id, params) => request(`/audits/${id}/lighthouse${buildQuery(params)}`),
  getLighthouseRun: (id, runId) => request(`/audits/${id}/lighthouse/${runId}`),
  getLighthouseScreenshots: (id, runId) =>
    request(`/audits/${id}/lighthouse/${runId}/screenshots`),
  getLighthouseReportHtml: async (id, runId) =>
    (await request(`/audits/${id}/lighthouse/${runId}/report.html`, { raw: true })).text(),
  cancelAudit: (id) => request(`/audits/${id}/cancel`, { method: 'POST' }),
  deleteAudit: (id) => request(`/audits/${id}`, { method: 'DELETE' }),
  getAuditStreamUrl: (id) => demoMode ? null : `${BASE_URL}/audits/${id}/events`,
  getAllAuditsStreamUrl: (projectId) => demoMode ? null : `${BASE_URL}/audits/events` + buildQuery({ projectId }),
  downloadIssuesCsv: async (id) => {
    const blob = await (await request(`/audits/${id}/issues.csv`, { raw: true })).blob();
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), {
      href: url,
      download: `site-audit-${id}-issues.csv`,
    });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
