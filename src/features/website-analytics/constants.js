export const DIMENSION_GROUPS = ['URL', 'Sources', 'UTM', 'Location', 'Environment'];

export const WEB_DIMENSIONS = {
  page: { label: 'Page', group: 'URL' },
  entry_page: { label: 'Entry page', group: 'URL' },
  exit_page: { label: 'Exit page', group: 'URL' },
  title: { label: 'Page title', group: 'URL' },
  referrer: { label: 'Referrer', group: 'Sources' },
  channel: { label: 'Channel', group: 'Sources' },
  ai_assistant: { label: 'AI assistant', group: 'Sources' },
  utm_source: { label: 'UTM source', group: 'UTM' },
  utm_medium: { label: 'UTM medium', group: 'UTM' },
  utm_campaign: { label: 'UTM campaign', group: 'UTM' },
  utm_content: { label: 'UTM content', group: 'UTM' },
  utm_term: { label: 'UTM term', group: 'UTM' },
  country: { label: 'Country', group: 'Location' },
  region: { label: 'Region', group: 'Location' },
  city: { label: 'City', group: 'Location' },
  browser: { label: 'Browser', group: 'Environment' },
  os: { label: 'OS', group: 'Environment' },
  os_version: { label: 'OS version', group: 'Environment' },
  device: { label: 'Device', group: 'Environment' },
};

export const isWebDimension = key => Object.hasOwn(WEB_DIMENSIONS, key);

export const FILTER_OPERATORS = [
  { value: 'is', label: 'is' },
  { value: 'is_not', label: 'is not' },
  { value: 'contains', label: 'contains' },
];

export const WEB_METRICS = {
  visitors: { label: 'Visitors', format: 'number' },
  visits: { label: 'Visits', format: 'number' },
  views: { label: 'Pageviews', shortLabel: 'Views', format: 'number' },
  bounceRate: { label: 'Bounce rate', format: 'percent', goodWhen: 'down' },
  visitDuration: { label: 'Visit duration', format: 'duration' },
  timeOnPage: { label: 'Time on page', format: 'duration' },
  conversions: { label: 'Conversions', format: 'number' },
  conversionRate: {
    label: 'Conversion rate',
    shortLabel: 'Conv. rate',
    format: 'percent',
    digits: 2,
  },
};

export const KPI_METRICS = [
  'visitors',
  'visits',
  'views',
  'bounceRate',
  'visitDuration',
  'conversions',
  'conversionRate',
];

export const CONVERSION_TABS = [
  { dimension: 'event', label: 'Events' },
  { dimension: 'channel', label: 'Channels' },
  { dimension: 'utm_campaign', label: 'Campaigns' },
  { dimension: 'entry_page', label: 'Landing pages' },
  { dimension: 'country', label: 'Countries' },
  { dimension: 'device', label: 'Devices' },
];

export const VISITOR_SEGMENTS = [
  { key: 'newVisitors', label: 'New', color: '#14b8a6' },
  { key: 'returningVisitors', label: 'Returning', color: '#a78bfa' },
];

export const INTERVAL_OPTIONS = [
  { value: 'hour', label: 'Hourly' },
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];
