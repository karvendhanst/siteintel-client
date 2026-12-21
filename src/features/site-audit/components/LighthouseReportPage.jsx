import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import ComputerIcon from '@mui/icons-material/Computer';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { siteAuditApi } from '../api/siteAuditApi.js';
import { formatMs, SEVERITY_META } from '../utils/format.js';
import ScoreGauge from './ScoreGauge.jsx';

const CATEGORY_LABELS = {
  performance: 'Performance',
  accessibility: 'Accessibility',
  'best-practices': 'Best Practices',
  seo: 'SEO',
};

function formatRunTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

function formatBytes(bytes) {
  if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round(bytes)} B`;
}

function cleanDescription(text) {
  if (!text) return '';
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
}

function metricStatusColor(value, goodMax, poorMin) {
  if (value == null || !Number.isFinite(value)) return 'text.secondary';
  if (value <= goodMax) return 'success.main';
  if (value < poorMin) return 'warning.main';
  return 'error.main';
}

export default function LighthouseReportPage({ auditId, runId, onBack }) {
  const [run, setRun] = useState(null);
  const [runError, setRunError] = useState(null);
  const [screenshots, setScreenshots] = useState(null);
  const [screenshotsError, setScreenshotsError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [zoomImage, setZoomImage] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setRunError(null);
      setScreenshotsError(null);

      const [runRes, shotsRes] = await Promise.allSettled([
        siteAuditApi.getLighthouseRun(auditId, runId),
        siteAuditApi.getLighthouseScreenshots(auditId, runId),
      ]);

      if (!active) return;

      if (runRes.status === 'fulfilled') {
        setRun(runRes.value);
      } else {
        setRunError(runRes.reason?.message || 'Failed to load report details.');
      }

      if (shotsRes.status === 'fulfilled') {
        setScreenshots(shotsRes.value);
      } else {
        setScreenshotsError(shotsRes.reason?.message || 'Failed to load screenshots.');
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [auditId, runId]);

  const timestamp = formatRunTimestamp(run?.completedAt || run?.createdAt || run?.updatedAt);
  const hasScreenshots = Boolean(
    screenshots?.finalScreenshot ||
      screenshots?.fullPageScreenshot?.data ||
      (screenshots?.filmstrip && screenshots.filmstrip.length > 0)
  );

  const metrics = run
    ? [
        {
          label: 'Largest Contentful Paint (LCP)',
          hint: 'Main content load time',
          value: formatMs(run.lcpMs),
          color: metricStatusColor(run.lcpMs, 2500, 4000),
        },
        {
          label: 'First Contentful Paint (FCP)',
          hint: 'First visual render',
          value: formatMs(run.fcpMs),
          color: metricStatusColor(run.fcpMs, 1800, 3000),
        },
        {
          label: 'Total Blocking Time (TBT)',
          hint: 'Input responsiveness delay',
          value: formatMs(run.tbtMs),
          color: metricStatusColor(run.tbtMs, 200, 600),
        },
        {
          label: 'Cumulative Layout Shift (CLS)',
          hint: 'Visual layout stability',
          value: run.cls != null ? Number(run.cls).toFixed(3) : '—',
          color: metricStatusColor(run.cls, 0.1, 0.25),
        },
        {
          label: 'Time to First Byte (TTFB)',
          hint: 'Server response speed',
          value: formatMs(run.ttfbMs),
          color: metricStatusColor(run.ttfbMs, 800, 1800),
        },
        {
          label: 'Speed Index',
          hint: 'Overall visual load speed',
          value: formatMs(run.speedIndexMs),
          color: metricStatusColor(run.speedIndexMs, 3400, 5800),
        },
      ]
    : [];

  const findings = Array.isArray(run?.findings) ? run.findings : [];

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: 0 }}>
        <Button size="small" startIcon={<ArrowBackIcon />} onClick={onBack}>
          Back
        </Button>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="body1" fontWeight={500} noWrap>
              Page Performance Report
            </Typography>
            {run?.strategy && (
             <Chip
  size="small"
  label={run.strategy === 'mobile' ? 'Mobile' : 'Desktop'}
  color="primary"
  variant="filled"
  sx={{
    height: 28,
    minWidth: 76,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',

    bgcolor: (theme) => `${theme.palette.primary.main}18`,

    color: (theme) =>
      theme.palette.mode === 'dark'
        ? theme.palette.primary.light
        : theme.palette.primary.dark,

    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
            )}
            {timestamp && (
              <Chip size="small" icon={<AccessTimeIcon />} label={timestamp} variant="outlined" />
            )}
          </Stack>
          {run?.url && (
            <Typography variant="body2" color="text.secondary" noWrap title={run.url}>
              {run.url}
            </Typography>
          )}
        </Box>
      </Stack>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <NdeCommonLoader height="auto" />
        </Box>
      )}

      {!loading && runError && <Alert severity="error">{runError}</Alert>}
      {!loading && run?.errorMessage && <Alert severity="error">{run.errorMessage}</Alert>}

      {/* Scores & Key Speed Metrics */}
      {!loading && run && !run.errorMessage && (
        <>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack spacing={2.5}>
                <Typography variant="body1" fontWeight={500}>
                  Overall Scores
                </Typography>
                <Grid container spacing={3} sx={{ py: 1 }}>
                  <Grid size={{ xs: 6, sm: 3 }} sx={{ display: 'flex', justifyContent: 'center' }}>
                    <ScoreGauge score={run.performanceScore} label="Performance" size={84} variant="h6" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }} sx={{ display: 'flex', justifyContent: 'center' }}>
                    <ScoreGauge score={run.accessibilityScore} label="Accessibility" size={84} variant="h6" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }} sx={{ display: 'flex', justifyContent: 'center' }}>
                    <ScoreGauge score={run.bestPracticesScore} label="Best Practices" size={84} variant="h6" />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }} sx={{ display: 'flex', justifyContent: 'center' }}>
                    <ScoreGauge score={run.seoScore} label="SEO" size={84} variant="h6" />
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                <Typography variant="body1" fontWeight={500}>
                  Key Speed &amp; Experience Metrics
                </Typography>
                <Grid container spacing={2}>
                  {metrics.map((m) => (
                    <Grid key={m.label} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: 'divider',
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <Typography variant="body1" fontWeight={500}>
                          {m.label}
                        </Typography>
                        <Typography
                          variant="body1"
                          fontWeight={500}
                          sx={{ color: m.color, my: 0.5, fontVariantNumeric: 'tabular-nums' }}
                        >
                          {m.value}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {m.hint}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Stack>
            </CardContent>
          </Card>
        </>
      )}

      {/* Screenshots with Time */}
      {!loading && (
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack spacing={2.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Typography variant="body1" fontWeight={500}>
                  Screenshots &amp; Load Timeline
                </Typography>
                {timestamp && (
                  <Typography variant="body2" color="text.secondary">
                    Captured: {timestamp}
                  </Typography>
                )}
              </Stack>

              {screenshotsError && <Alert severity="error">{screenshotsError}</Alert>}

              {!screenshotsError && !hasScreenshots && (
                <Alert severity="info">No screenshots were captured for this run.</Alert>
              )}

              {screenshots?.filmstrip?.length > 0 && (
                <Box>
                  <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                    Loading Filmstrip (by capture time)
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{
                      overflowX: 'auto',
                      pb: 1,
                      scrollbarWidth: 'none',
                      msOverflowStyle: 'none',
                      '&::-webkit-scrollbar': { display: 'none' },
                    }}
                  >
                    {screenshots.filmstrip.map((frame, idx) => (
                      <Card
                        key={idx}
                        variant="outlined"
                        sx={{ minWidth: 165, cursor: 'zoom-in', flexShrink: 0 }}
                        onClick={() => setZoomImage(frame.data)}
                      >
                        <Box
                          component="img"
                          src={frame.data}
                          alt={`Frame ${idx + 1}`}
                          sx={{ width: '100%', height: 115, objectFit: 'cover', display: 'block' }}
                        />
                        <Box sx={{ p: 0.75, textAlign: 'center', bgcolor: 'action.hover' }}>
                          <Typography variant="body2" fontWeight={500}>
                            {frame.timingMs != null ? formatMs(frame.timingMs) : `Frame ${idx + 1}`}
                          </Typography>
                        </Box>
                      </Card>
                    ))}
                  </Stack>
                </Box>
              )}

              {(screenshots?.finalScreenshot || screenshots?.fullPageScreenshot?.data) && (
                <Grid container spacing={2.5}>
                  {screenshots.finalScreenshot && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                        Final Viewport Screenshot
                      </Typography>
                      <Box
                        component="img"
                        src={screenshots.finalScreenshot}
                        alt="Final screenshot"
                        onClick={() => setZoomImage(screenshots.finalScreenshot)}
                        sx={{
                          width: '100%',
                          maxHeight: 420,
                          objectFit: 'contain',
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: 'divider',
                          cursor: 'zoom-in',
                          bgcolor: 'action.hover',
                        }}
                      />
                    </Grid>
                  )}

                  {screenshots.fullPageScreenshot?.data && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                        Full-Page Screenshot
                      </Typography>
                      <Box
                        component="img"
                        src={screenshots.fullPageScreenshot.data}
                        alt="Full-page screenshot"
                        onClick={() => setZoomImage(screenshots.fullPageScreenshot.data)}
                        sx={{
                          width: '100%',
                          maxHeight: 420,
                          objectFit: 'contain',
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: 'divider',
                          cursor: 'zoom-in',
                          bgcolor: 'action.hover',
                        }}
                      />
                    </Grid>
                  )}
                </Grid>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Easy-to-understand Recommendations */}
      {!loading && run && !run.errorMessage && (
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack spacing={2}>
              <Typography variant="body1" fontWeight={500}>
                What to Improve ({findings.length})
              </Typography>

              {findings.length === 0 ? (
                <Alert severity="success">
                  No major issues found — this page passed all key checks.
                </Alert>
              ) : (
                <Stack divider={<Divider />} spacing={2}>
                  {findings.map((item) => {
                    const sev = SEVERITY_META[item.severity] ?? SEVERITY_META.info;
                    const savingsParts = [];
                    if (item.savingsMs > 0) savingsParts.push(`Save ${formatMs(item.savingsMs)}`);
                    const savedBytes = formatBytes(item.savingsBytes);
                    if (savedBytes) savingsParts.push(`Save ${savedBytes}`);

                    return (
                      <Box key={`${item.category}-${item.id}`} sx={{ pt: 0.5 }}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          flexWrap="wrap"
                          gap={1}
                          sx={{ mb: 0.5 }}
                        >
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            <Chip
  size="small"
  label={sev.label}
  color={sev.color}
  variant="filled"
  sx={{
    height: 28,
    minWidth: 76,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',
    bgcolor: (theme) => {
      const palette = theme.palette[sev.color] || theme.palette.grey;
      return `${palette.main}18`;
    },
    color: (theme) => {
      const palette = theme.palette[sev.color] || theme.palette.grey;
      return theme.palette.mode === 'dark'
        ? palette.light
        : palette.dark;
    },
   
    '& .MuiChip-label': { px: 1.25 },
  }}
/>

<Chip
  size="small"
  variant="outlined"
  label={CATEGORY_LABELS[item.category] || item.category}
  sx={{
    height: 28,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',
    color: 'text.secondary',
    borderColor: 'divider',
    bgcolor: 'transparent',
    '& .MuiChip-label': { px: 1.25 },
  }}
/>
                            <Typography variant="body1" fontWeight={500}>
                              {item.title}
                            </Typography>
                          </Stack>

                          {(item.displayValue || savingsParts.length > 0) && (
                            <Typography variant="body2" color="primary.main" fontWeight={500}>
                              {savingsParts.length > 0 ? savingsParts.join(' · ') : item.displayValue}
                            </Typography>
                          )}
                        </Stack>

                        {item.description && (
                          <Typography variant="body2" color="text.secondary">
                            {cleanDescription(item.description)}
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Zoom Lightbox */}
      <Dialog open={Boolean(zoomImage)} onClose={() => setZoomImage(null)} maxWidth="xl">
        <Box sx={{ position: 'relative', p: 1, bgcolor: 'background.paper' }}>
          <IconButton
            onClick={() => setZoomImage(null)}
            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'background.paper' }}
          >
            <CloseIcon />
          </IconButton>
          {zoomImage && (
            <Box
              component="img"
              src={zoomImage}
              alt="Zoomed screenshot"
              sx={{ maxWidth: '90vw', maxHeight: '85vh', display: 'block' }}
            />
          )}
        </Box>
      </Dialog>
    </Stack>
  );
}
