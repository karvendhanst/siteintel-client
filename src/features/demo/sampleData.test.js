import test from 'node:test';
import assert from 'node:assert/strict';
import { visits } from './previewData.js';
import { analytics, scans, labReports } from './sampleData.js';

const sum = (items, key) => items.reduce((n, row) => n + row[key], 0);

for (const days of [7, 14, 28]) {
  test(days + ' day metrics agree with the landing preview and all breakdowns', () => {
    const result = analytics(days);
    assert.deepEqual(result.daily.map(row => row.visits), visits.slice(-days));
    for (const [key, rows] of Object.entries(result.groups)) {
      for (const metric of ['orders', 'visits']) assert.equal(sum(rows, metric), result.totals[metric]);
      for (const row of rows) {
        const filtered = analytics(days, { key, value: row.value });
        assert.equal(filtered.totals.visits, row.visits);
        assert.equal(filtered.totals.orders, row.orders);
        for (const metric of Object.keys(filtered.totals)) {
          assert.equal(sum(filtered.daily, metric), filtered.totals[metric]);
        }
        assert.ok(filtered.totals.orders <= filtered.totals.visits);
        assert.ok(filtered.totals.visits <= filtered.totals.views);
      }
    }
  });
}

test('audit details and lab report samples are complete', () => {
  for (const scan of scans) {
    assert.deepEqual(scan.issues.map(issue => issue.urls.length), scan.counts);
  }
  for (const page of Object.values(labReports)) {
    for (const device of ['Mobile', 'Desktop']) {
      assert.equal(page[device].scores.length, 4);
      assert.equal(page[device].values.length, 3);
    }
  }
});
