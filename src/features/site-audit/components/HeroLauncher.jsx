import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useWebsites } from '../../../contexts/WebsiteContext';
import { createAnalyticsClient } from '../../../services/analyticsHttp';

const api = createAnalyticsClient();
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
  TextField,
} from '@mui/material';

const PAGE_PRESETS = [25, 100, 250, 500];

export default function HeroLauncher({ onStarted }) {
  const [showOptions, setShowOptions] = useState(false);
  const { selectedDomainId } = useWebsites();
  const policy = useQuery({
    queryKey: ['billing', 'audit-policy', selectedDomainId],
    queryFn: ({ signal }) => api.get('/analytics/domains/' + selectedDomainId + '/access', {}, signal, { showErrorToast: false }),
    enabled: !!selectedDomainId, retry: false,
  });
  const capped = policy.data?.enforceAudits;
  const cap = capped ? Math.min(1000, Math.max(0, ...policy.data.data
    .filter(item => item.active && item.auditSlots > 0 && item.remaining.auditRuns > 0)
    .map(item => item.limits.pagesPerAudit))) : 500;
  const presets = [...new Set([...PAGE_PRESETS.filter(n => n < cap), cap])];
  const [requested, setRequested] = useState(100);
  const maxPages = Math.min(requested, cap);
  const metered = policy.data?.enforceLighthouse;
  const available = policy.data?.data.reduce((sum, grant) => sum + grant.remaining.lighthouseRuns, 0) ?? 0;
  const singles = policy.data?.data.filter(g => g.code === 'LIGHTHOUSE_SINGLE')
    .reduce((n, g) => n + g.remaining.lighthouseRuns, 0) ?? 0;
  const [singleDevice, setSingleDevice] = useState('mobile');
  const [device, setDevice] = useState('none');
  const [sampleSize, setSampleSize] = useState(1);
  const strategies = device === 'both' ? ['mobile', 'desktop'] : [device];
  const pageLimit = Math.min(10, maxPages, Math.floor(available / strategies.length));
  const reportPages = Math.min(sampleSize, pageLimit);
  const includeReports = metered && device !== 'none' && reportPages > 0;
  const requestId = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e, single = false) => {
    e.preventDefault();
    if ((!single && !cap) || submitting || policy.isLoading) return;
    setSubmitting(true);
    setError(null);
    try {
      requestId.current ||= crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
      await onStarted(single ? {
        requestId: requestId.current, standaloneReport: true, maxPages: 1,
        lighthouse: { mode: 'sample', strategies: [singleDevice], maxPages: 1 },
      } : {
        requestId: requestId.current,
        maxPages,
        lighthouse: includeReports ? { mode: 'sample', strategies, maxPages: reportPages }
          : metered === false ? { mode: 'sample', strategies: ['mobile', 'desktop'] } : { mode: 'none' },
      });
    } catch (err) {
      if (err.status) requestId.current = null;
      if (err.status === 402) policy.refetch();
      setError(err.message || 'Failed to start audit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 1,
        borderWidth: 1,
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography component="h1" variant="body1" fontWeight={500}>Site Audit</Typography>
          </Box>

          {policy.isError && <Alert severity="warning" action={<Button onClick={() => policy.refetch()}>Retry</Button>}>
            Usage limits could not be loaded. The server will check access when you start.
          </Alert>}
          {capped && <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="body2" color="text.secondary">
              {cap ? 'Up to ' + cap + ' pages per audit' : 'No audit slots available for this website.'}
            </Typography>
            <Button component={Link} to="/billing" size="small">Usage &amp; Billing</Button>
            {!cap && <Button size="small" onClick={() => policy.refetch()}>Refresh</Button>}
          </Stack>}
          {!!cap && <Box component="form" onSubmit={handleSubmit}>
            {metered && <Stack gap={1.5} mb={2}>
              <Typography variant="body2" color="text.secondary">
                {available ? available.toLocaleString() + ' Lighthouse reports left. Each page uses one report per device.'
                  : 'No Lighthouse reports available. You can still run a site audit.'}
              </Typography>
              {available > 0 && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5}>
                <TextField select size="small" label="Lighthouse reports" value={device}
                  sx={{ minWidth: 200 }} onChange={e => {
                    setDevice(e.target.value); setSampleSize(1); requestId.current = null;
                  }}>
                  <MenuItem value="none">Off</MenuItem>
                  <MenuItem value="mobile">Mobile</MenuItem>
                  <MenuItem value="desktop">Desktop</MenuItem>
                  {available >= 2 && <MenuItem value="both">Mobile and desktop</MenuItem>}
                </TextField>
                {includeReports && <TextField select size="small" label="Sample pages"
                  value={reportPages} sx={{ minWidth: 160 }}
                  onChange={e => { setSampleSize(e.target.value); requestId.current = null; }}>
                  {Array.from({ length: pageLimit }, (_, i) =>
                    <MenuItem key={i} value={i + 1}>{i + 1}</MenuItem>)}
                </TextField>}
              </Stack>}
              {includeReports && <Typography variant="body2">
                This audit will use up to {reportPages * strategies.length} of your available reports.
              </Typography>}
            </Stack>}
            <Stack direction="row" spacing={1.25} alignItems="center" useFlexGap flexWrap="wrap">
              <Button
                type="button"
                variant="outlined"
                size="small"
                onClick={() => setShowOptions((v) => !v)}
                sx={{ height: 38, px: 2, whiteSpace: 'nowrap' }}
              >
                Options
              </Button>
              <Button
                type="submit"
                variant="contained"
                size="small"
                loading={submitting} disabled={policy.isLoading || submitting}
                sx={{ height: 38, px: 2.5, whiteSpace: 'nowrap' }}
              >
                Run Audit
              </Button>
            </Stack>

            <Collapse in={showOptions}>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2.5}
                sx={{
                  mt: 2.5,
                  pt: 2.5,
                  borderTop: '1px solid',
                  borderColor: 'divider',
                }}
                alignItems={{ xs: 'stretch', md: 'center' }}
              >
                <FormControl size="small" sx={{ minWidth: 170 }}>
                  <InputLabel>Max Pages</InputLabel>
                  <Select
                    label="Max Pages"
                    value={maxPages}
                    onChange={(e) => { requestId.current = null; setRequested(Number(e.target.value)); }}
                  >
                    {presets.map((n) => (
                      <MenuItem key={n} value={n}>
                        {n} pages
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
            </Collapse>
          </Box>}

          {metered && singles > 0 && <Stack spacing={1}>
            <Typography variant="body2">Run a Lighthouse report on your homepage without using a site audit.</Typography>
            <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
              <TextField select size="small" label="Device" value={singleDevice} sx={{ minWidth: 140 }}
                onChange={e => { setSingleDevice(e.target.value); requestId.current = null; }}>
                <MenuItem value="mobile">Mobile</MenuItem>
                <MenuItem value="desktop">Desktop</MenuItem>
              </TextField>
              <Button variant="outlined" disabled={submitting} onClick={e => handleSubmit(e, true)}>Run report</Button>
            </Stack>
          </Stack>}
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}
