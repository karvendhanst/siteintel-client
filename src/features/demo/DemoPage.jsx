import { useAuth } from '../auth/AuthContext';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import ScoreGauge from '../site-audit/components/ScoreGauge';
import DemoAnalytics from './DemoAnalytics';
import { scans, labReports } from './sampleData';
import { performance } from './previewData';
import './demo.css';

const reports = { analytics: 'Analytics', audit: 'Site Audit', lighthouse: 'Lighthouse' };
const scores = ['Performance', 'Accessibility', 'Best practices', 'SEO'];

function Audit({ openReport }) {
  const [index, select] = useState(0);
  const [severity, setSeverity] = useState('All');
  const scan = scans[index];
  return (
    <Paper variant="outlined" className="demo-panel">
      <div className="demo-line">
        <label>Audit history
          <select value={index} onChange={e => select(Number(e.target.value))}>
            {scans.map((item,i) => <option key={item.date} value={i}>{item.date} 2026</option>)}
          </select>
        </label>
        <Button variant="outlined" onClick={openReport}>Latest Lighthouse report</Button>
      </div>
      <Stack direction="row" alignItems="center" gap={2.5} my={3}>
        <ScoreGauge score={scan.score} size={68} />
        <Box>
          <Typography component="h2" fontWeight={500}>Site health · {scan.pages} pages scanned</Typography>
          <Typography variant="body2">{scan.counts[0]} broken links need attention. Start with links on high-traffic pages.</Typography>
        </Box>
      </Stack>
      <div className="demo-line">
        <Typography component="h2" fontWeight={500}>Issues by priority</Typography>
        <label>Severity
          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            {['All','Critical','Warning'].map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {scan.issues.filter(issue => severity === 'All' || issue.severity === severity).map(issue => (
        <details key={scan.date + issue.title}>
          <summary>{issue.title} · {issue.urls.length} affected pages</summary>
          <Typography variant="body2" mb={1}>{issue.severity} · {issue.advice}</Typography>
          <ul>{issue.urls.map(url => <li key={url}>{url}</li>)}</ul>
        </details>
      ))}
    </Paper>
  );
}

function Lighthouse() {
  const [url, setUrl] = useState('/products/mug');
  const [device, setDevice] = useState('Mobile');
  const report = labReports[url][device];
  const suggestions = [
    device === 'Desktop' ? 'Keep the main image compressed and load it early.' :
      url === '/' ? 'Resize the homepage banner for mobile screens.' : performance[0][2],
    device === 'Desktop' ? 'Keep third-party scripts deferred.' : performance[1][2],
    performance[2][2],
  ];
  return (
    <Paper variant="outlined" className="demo-panel">
      <div className="demo-line">
        <label>Page
          <select value={url} onChange={e => setUrl(e.target.value)}>
            {Object.keys(labReports).map(path => <option key={path}>{path}</option>)}
          </select>
        </label>
        <Stack direction="row" gap={1} role="group" aria-label="Device">
          {['Mobile','Desktop'].map(name => <Button key={name} aria-pressed={device === name}
            variant={device === name ? 'contained' : 'outlined'} onClick={() => setDevice(name)}>{name}</Button>)}
        </Stack>
      </div>
      <div className="demo-scores">
        {scores.map((label,i) => <ScoreGauge key={label} score={report.scores[i]} label={label} size={68} />)}
      </div>
      <Typography component="h2" fontWeight={500}>Lab measurements · 28 April 2026</Typography>
      {performance.map(([name],i) => <Box key={name} sx={{ borderTop: 1, borderColor: 'divider', mt: 2, pt: 2 }}>
        <div className="demo-line"><Typography>{name}</Typography><strong>{report.values[i]}</strong></div>
        <Typography variant="body2" mt={.5}>{suggestions[i]}</Typography>
      </Box>)}
    </Paper>
  );
}

export default function DemoPage() {
  const { user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const selected = params.get('report');
  const report = Object.hasOwn(reports, selected) ? selected : 'analytics';
  const open = key => setParams({ report: key });
  return (
    <section className="demo">
      <div className="demo-line">
        <div>
          <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
            <Typography component="h1" fontWeight={500}>store.example</Typography>
          </Stack>
          <Typography variant="body2" mt={1}>Explore a simulated store. No real visitor data or scans are used.</Typography>
        </div>
        {!loading && <Button component={Link} to={user ? '/websites' : '/register'} variant="contained">
          {user ? 'Manage domains' : 'Connect your website'}
        </Button>}
      </div>
      <Box role="group" aria-label="Sample report" className="si-switch" sx={{ color: 'primary.main' }}>
        {Object.entries(reports).map(([key,name]) => <button type="button" key={key}
          aria-pressed={report === key} onClick={() => open(key)}>{name}</button>)}
      </Box>
      <section key={report} aria-label={reports[report]} className="si-report">
        {report === 'analytics' && <DemoAnalytics />}
        {report === 'audit' && <Audit openReport={() => open('lighthouse')} />}
        {report === 'lighthouse' && <Lighthouse />}
      </section>
    </section>
  );
}
