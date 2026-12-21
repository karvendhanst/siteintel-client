export const STATUS_META = {
  queued: { label: 'Queued', color: 'default' },
  running: { label: 'Running', color: 'info' },
  cancelling: { label: 'Cancelling', color: 'warning' },
  completed: { label: 'Completed', color: 'success' },
  failed: { label: 'Failed', color: 'error' },
  cancelled: { label: 'Cancelled', color: 'default' },
};

export const SEVERITY_META = {
  critical: { label: 'Critical', color: 'error' },
  warning: { label: 'Warning', color: 'warning' },
  info: { label: 'Info', color: 'info' },
};

export function extractHostname(url) {
  if (!url) return '—';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function formatRelativeDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

export function scoreColor(score) {
  if (score == null) return 'text.secondary';
  if (score >= 90) return 'success.main';
  if (score >= 50) return 'warning.main';
  return 'error.main';
}

export function scoreHex(score) {
  if (score == null) return '#94A3B8';
  if (score >= 90) return '#10B981';
  if (score >= 50) return '#F59E0B';
  return '#EF4444';
}
