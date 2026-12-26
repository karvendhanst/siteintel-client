import { visits, findings, performance } from './previewData.js';

// Synthetic sessions for one fixed reporting period, independent of customer data.
const sources = ['Organic search', 'Direct', 'Social', 'Email'];
const devices = ['Mobile', 'Desktop', 'Tablet'];
const countries = ['India', 'United States', 'United Kingdom', 'Singapore'];
const pages = ['/', '/products', '/collections', '/journal', '/offers'];
const pick = (value, cuts) => cuts.filter(cut => value >= cut).length;

function buildSessions() {
  let seed = 42;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return visits.flatMap((count, i) => Array.from({ length: count }, () => {
    const source = sources[pick(random(), [.46, .71, .91])];
    const device = devices[pick(random(), [.62, .94])];
    const country = countries[pick(random(), [.57, .82, .94])];
    const page = pages[pick(random(), [.41, .63, .8, .93])];
    const order = random() < (source === 'Email' ? .085 : device === 'Mobile' ? .024 : .045);
    const views = order ? 4 + Math.floor(random() * 4) : 1 + Math.floor(random() ** 2 * 6);
    return { day: i + 1, source, device, country, page, views, orders: Number(order) };
  }));
}
export const sessions = buildSessions();

export function analytics(days, filter) {
  const rows = sessions.filter(row => row.day > 28 - days && (!filter || row[filter.key] === filter.value));
  const daily = Array.from({ length: days }, (_, i) => ({
    day: 29 - days + i, visits: 0, views: 0, orders: 0,
  }));
  const totals = { visits: rows.length, views: 0, orders: 0 };
  for (const row of rows) {
    const day = daily[row.day - (29 - days)];
    day.visits++;
    for (const key of ['views', 'orders']) {
      totals[key] += row[key];
      day[key] += row[key];
    }
  }
  const groups = {};
  for (const key of ['source', 'device', 'country', 'page']) {
    const bucket = new Map();
    for (const row of rows) {
      const value = row[key];
      if (!bucket.has(value)) bucket.set(value, { value, visits: 0, orders: 0 });
      const item = bucket.get(value);
      item.visits++;
      item.orders += row.orders;
    }
    groups[key] = [...bucket.values()].sort((a,b) => b.visits - a.visits);
  }
  return { daily, totals, groups };
}

const affected = [
  ['/', '/offers', '/collections', '/products', '/journal', '/about', '/help', '/shipping'],
  ['/products/mug', '/products/throw', '/products/lamp', '/products/tray', '/about'],
  ['mug', 'throw', 'lamp', 'tray', 'vase', 'chair', 'desk', 'rug', 'clock', 'basket', 'mirror', 'frame', 'table', 'shelf'].map(name => '/products/' + name),
];
export const scans = [
  { date: '28 April', score: 84, pages: 48, counts: [6, 4, 12] },
  { date: '14 April', score: 76, pages: 46, counts: [8, 5, 14] },
].map(scan => ({
  ...scan,
  issues: findings.map(([title, , advice], i) => ({
    title, advice, severity: i === 0 ? 'Critical' : 'Warning',
    urls: affected[i].slice(0, scan.counts[i]),
  })),
}));

export const labReports = {
  '/products/mug': {
    Mobile: { scores: [72, 88, 96, 91], values: performance.map(row => row[1]) },
    Desktop: { scores: [94, 88, 96, 91], values: ['1.4 s', '90 ms', '0.02'] },
  },
  '/': {
    Mobile: { scores: [81, 94, 96, 92], values: ['3.1 s', '240 ms', '0.06'] },
    Desktop: { scores: [97, 94, 96, 92], values: ['1.1 s', '60 ms', '0.01'] },
  },
};
