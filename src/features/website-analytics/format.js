import dayjs from 'dayjs';
import { formatDuration, formatNumber, formatPercent } from '../../components';
import { WEB_METRICS } from './constants';

export const formatWebMetric = (key, value, { compact = false } = {}) => {
  const format = WEB_METRICS[key]?.format;
  if (format === 'percent') return formatPercent(value, WEB_METRICS[key]?.digits ?? 0);
  if (format === 'duration') return formatDuration(value);
  return formatNumber(value, { compact });
};

export const formatBucket = (value, interval, { long = false } = {}) => {
  if (!value) return '';
  if (interval === 'month') return dayjs(`${value}-01`).format('MMM YYYY');
  const date = dayjs(value);
  if (interval === 'hour')
    return long ? date.format('ddd, D MMM YYYY, h:mm A') : date.format('h A');
  if (interval === 'week')
    return long ? `Week of ${date.format('D MMM YYYY')}` : date.format('D MMM');
  return long ? date.format('dddd, D MMM YYYY') : date.format('D MMM');
};
