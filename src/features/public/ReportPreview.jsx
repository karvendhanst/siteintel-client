import { useState } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';

const reports = ['Analytics', 'Site Audit', 'Lighthouse'];
import { visits, findings, performance } from '../demo/previewData';
const line = visits.map((count, i) => [i * 20, 160 - count / 3]).join(' ');
const weekly = [0, 7, 14, 21].map(start => visits.slice(start, start + 7).reduce((a,b) => a + b, 0));

function Analytics() {
  const total = weekly.reduce((a,b) => a+b, 0);
  return (
    <>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <div>
          <Typography variant="body2">Visits in 28 days</Typography>
          <Box sx={{ fontSize: 28, fontWeight: 500 }}>{total.toLocaleString('en-IN')}</Box>
        </div>
        <Box sx={{ color: 'success.main', textAlign: 'right' }}>
          +{Math.round((weekly[3] / weekly[2] - 1) * 100)}%
          <Typography variant="caption" display="block">Week 4 vs week 3</Typography>
        </Box>
      </Stack>
      <svg viewBox="0 0 540 164" width="100%" role="img" aria-label="Daily visits rose from 118 on day one to 326 on day 28, peaking at 405.">
        {[10,60,110,160].map(y => <line key={y} x1="0" x2="540" y1={y} y2={y} stroke="currentColor" opacity=".13" />)}
        <polygon points={'0,160 ' + line + ' 540,160'} fill="currentColor" opacity=".06" />
        <polyline className="traffic-line" pathLength="1" points={line} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <Stack direction="row" justifyContent="space-between">
        {weekly.map((count,i) => <div key={i}>
          <Typography variant="caption">Week {i+1}</Typography>
          <Typography variant="body1">{count.toLocaleString('en-IN')}</Typography>
        </div>)}
      </Stack>
    </>
  );
}

export default function ReportPreview() {
  const [index, setIndex] = useState(0);
  return (
    <Paper variant="outlined" className="si-preview">
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Typography fontWeight={500}>store.example</Typography>
      </Stack>
      <Box role="group" aria-label="Sample report" className="si-switch" sx={{ borderColor: 'divider', color: 'primary.main' }}>
        {reports.map((name,i) => <button key={name} type="button" aria-pressed={index === i}
          onClick={() => setIndex(i)}>{name}</button>)}
      </Box>
      <Box key={index} className="si-report" sx={{ '& svg': { color: 'primary.main' } }}>
        {index === 0 ? <Analytics /> : <>
          <Typography variant="body1" fontWeight={500}>
            {index === 1 ? '48 pages scanned' : 'Mobile performance · 72/100'}
          </Typography>
          {(index === 1 ? findings : performance).map(([name,value,action]) => (
            <Box key={name} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.25, mt: 1.25 }}>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography fontWeight={500}>{name}</Typography>
                <Typography sx={{ whiteSpace: 'nowrap' }} color="primary">{value}</Typography>
              </Stack>
              <Typography variant="body2" mt={.5}>{action}</Typography>
            </Box>
          ))}
        </>}
      </Box>
    </Paper>
  );
}
