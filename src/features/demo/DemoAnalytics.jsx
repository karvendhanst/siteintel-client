import { useMemo, useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { analytics } from './sampleData';

const labels = { visits: 'Visits', views: 'Pageviews', orders: 'Orders' };
const groups = { source: 'Traffic sources', page: 'Landing pages', country: 'Countries', device: 'Devices' };
const number = n => n.toLocaleString('en-IN');
const percentage = (part, total) => total ? (100 * part / total).toFixed(1) + '%' : 'No visits';

function DailyChart({ rows, metric }) {
  const [selected, setSelected] = useState(rows.length - 1);
  const max = Math.max(...rows.map(row => row[metric]), 1);
  const current = rows[selected];
  return (
    <Box sx={{ mt: 2 }}>
      <div className="demo-line">
        <Typography component="h2" fontWeight={500}>{labels[metric]} by day</Typography>
        <Typography variant="body2" aria-live="polite">{current.day} April · {number(current[metric])} {labels[metric].toLowerCase()}</Typography>
      </div>
      <Box className="demo-chart" sx={{ color: 'primary.main' }} role="group" aria-label="Daily totals">
        {rows.map((row, i) => (
          <button key={row.day} type="button" aria-label={row.day + ' April, ' + row[metric] + ' ' + labels[metric]}
            aria-pressed={selected === i} onClick={() => setSelected(i)} onFocus={() => setSelected(i)} onMouseEnter={() => setSelected(i)}>
            <span style={{ height: (100 * row[metric] / max) + '%' }} />
          </button>
        ))}
      </Box>
      <div className="demo-line">
        <Typography variant="caption">{rows[0].day} Apr</Typography>
        <Typography variant="caption">28 Apr</Typography>
      </div>
    </Box>
  );
}

export default function DemoAnalytics() {
  const [days, setDays] = useState(28);
  const [metric, setMetric] = useState('visits');
  const [filter, setFilter] = useState(null);
  const data = useMemo(() => analytics(days, filter), [days, filter]);
  const { totals } = data;
  return (
    <>
      <Paper variant="outlined" className="demo-panel">
        <div className="demo-line">
          <Typography component="h2" fontWeight={500}>{29 - days} to 28 April 2026</Typography>
          <label>Period
            <select value={days} onChange={event => setDays(Number(event.target.value))}>
              {[7,14,28].map(n => <option key={n} value={n}>{n} days</option>)}
            </select>
          </label>
        </div>
        {filter && <Stack direction="row" alignItems="center" useFlexGap flexWrap="wrap" gap={1} mt={1}>
          <Typography variant="body2">{groups[filter.key]} · {filter.value}</Typography>
          <Button onClick={() => setFilter(null)}>Clear filter</Button>
        </Stack>}
        <div className="demo-kpis">
          {Object.entries(labels).map(([key, label]) => (
            <Box component="button" type="button" key={key} onClick={() => setMetric(key)}
              sx={{ bgcolor: metric === key ? 'action.selected' : 'transparent', '&:hover': { bgcolor: 'action.hover' } }}
              aria-pressed={metric === key}>
              <Typography component="span" variant="body2">{label}</Typography>
              <strong>{number(totals[key])}</strong>
            </Box>
          ))}
          <div>
            <Typography component="span" variant="body2">Conversion rate</Typography>
            <strong>{percentage(totals.orders, totals.visits)}</strong>
          </div>
        </div>
        <DailyChart key={days} rows={data.daily} metric={metric} />
      </Paper>
      <Typography variant="body2" my={2}>Select a row to filter the dashboard. Selecting another category replaces the filter. Each order counts as one conversion.</Typography>
      <div className="demo-groups">
        {Object.entries(groups).map(([key, label]) => (
          <Paper variant="outlined" className="demo-panel" key={key}>
            <div className="demo-row">
              <Typography component="h2" fontWeight={500}>{label}</Typography>
              <Typography variant="caption">Visits</Typography>
              <Typography variant="caption">Orders</Typography>
            </div>
            {data.groups[key].map(item => (
              <Box key={item.value} className="demo-row" component="button" type="button"
                sx={{ '&:hover': { bgcolor: 'action.hover' } }}
                aria-pressed={filter?.key === key && filter.value === item.value}
                onClick={() => setFilter(filter?.key === key ? null : { key, value: item.value })}>
                <span>{item.value}</span><span>{number(item.visits)}</span><span>{number(item.orders)}</span>
              </Box>
            ))}
          </Paper>
        ))}
      </div>
    </>
  );
}
