import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import DownloadIcon from '@mui/icons-material/Download';
import { siteAuditApi } from '../api/siteAuditApi.js';
import { useAuditEvents } from '../hooks/useAuditEvents.js';
import { extractHostname, STATUS_META } from '../utils/format.js';
import ScoreGauge from './ScoreGauge.jsx';
import IssuesTab from './IssuesTab.jsx';
import PagesTab from './PagesTab.jsx';
import LighthouseTab from './LighthouseTab.jsx';

const ACTIVE = new Set(['queued', 'running', 'cancelling']);

export default function AuditDetails({ auditId, initialTab = 'issues', onBack, onOpenLighthouseReport }) {
  const [tab, setTab] = useState(initialTab);
  const [audit, setAudit] = useState(null);
  const [summary, setSummary] = useState(null);
  const [issueTypes, setIssueTypes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const lastSseAtRef = useRef(0);

  const loadAll = useCallback(async () => {
    try {
      const [auditRes, summaryRes, typesRes] = await Promise.all([
        siteAuditApi.getAudit(auditId),
        siteAuditApi.getSummary(auditId).catch(() => null),
        siteAuditApi.getIssueTypes().catch(() => ({})),
      ]);
      setAudit(auditRes);
      if (summaryRes) setSummary(summaryRes);
      if (typesRes) setIssueTypes(typesRes);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load audit.');
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  const refreshDetails = useCallback(async () => {
    const [auditRes, summaryRes] = await Promise.all([
      siteAuditApi.getAudit(auditId).catch(() => null),
      siteAuditApi.getSummary(auditId).catch(() => null),
    ]);
    if (auditRes) setAudit(auditRes);
    if (summaryRes) setSummary(summaryRes);
  }, [auditId]);

  useEffect(() => {
    const id = setTimeout(() => {
      setLoading(true);
      loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const isActive = audit ? ACTIVE.has(audit.status) : false;

  useAuditEvents(siteAuditApi.getAuditStreamUrl(auditId), {
    enabled: Boolean(auditId && isActive),
    onEvent: (evt) => {
      lastSseAtRef.current = Date.now();
      if (!evt || evt.type === 'connected') return;

      if (evt.type === 'audit.snapshot') {
        setAudit((prev) => ({ ...prev, ...evt }));
        return;
      }

      setAudit((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: evt.status ?? prev.status,
          currentPhase: evt.currentPhase ?? prev.currentPhase,
          pagesCrawled: evt.pagesCrawled ?? prev.pagesCrawled,
          pagesTotal: evt.pagesTotal ?? prev.pagesTotal,
          lighthouse: evt.lighthouse ?? prev.lighthouse,
        };
      });

      if (
        evt.type === 'audit.crawl.completed' ||
        evt.type === 'audit.completed' ||
        evt.type === 'audit.failed' ||
        evt.type === 'audit.cancelled'
      ) {
        refreshDetails();
      }
    },
  });

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setInterval(() => {
      if (Date.now() - lastSseAtRef.current < 12_000) return;
      siteAuditApi
        .getAudit(auditId)
        .then((res) => setAudit(res))
        .catch(() => {});
    }, 15_000);
    return () => clearInterval(timer);
  }, [isActive, auditId]);

  const handleCancel = async () => {
    await siteAuditApi.cancelAudit(auditId).catch(() => {});
    loadAll();
  };

  if (loading && !audit) {
    return <NdeCommonLoader title="Loading audit" />;
  }

  if (error && !audit) {
    return (
      <Stack spacing={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ alignSelf: 'flex-start' }}>
          Back to Audits
        </Button>
        <Alert severity="error">{error}</Alert>
      </Stack>
    );
  }

  const host = extractHostname(audit?.startUrl);
  const statusMeta = STATUS_META[audit?.status] ?? { label: audit?.status, color: 'default' };
  const bySeverity = summary?.issues?.bySeverity ?? { critical: 0, warning: 0, info: 0 };
  const healthScore = summary?.healthScore ?? audit?.healthScore ?? null;
  const pct =
    audit?.pagesTotal > 0 ? Math.min(100, Math.round((audit.pagesCrawled / audit.pagesTotal) * 100)) : null;

  return (
    <Stack spacing={3}>
      {audit?.trial && <Alert severity="info">Limited trial report covering up to {audit.config.maxPages} pages. This is a sample of your website.</Alert>}
      {audit?.reportExpiresAt && <Typography variant="body2">Report available until {new Date(audit.reportExpiresAt).toLocaleDateString()}</Typography>}
      {/* Top Bar */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
      >
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ xs: "flex-start", sm: "center" }} sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <Button size="small" startIcon={<ArrowBackIcon />} onClick={onBack}>
            Back
          </Button>
          <Box>
            <Stack direction="row" spacing={1.25} alignItems="center" useFlexGap flexWrap="wrap">
              <Typography variant="body1" fontWeight={500}>
                {host}
              </Typography>
             <Chip
  size="small"
  label={statusMeta.label}
  color={statusMeta.color}
  variant="filled"
  sx={{
    height: 28,
    minWidth: 76,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',

    bgcolor: (theme) =>
      theme.palette.mode === 'dark'
        ? `${theme.palette[statusMeta.color]?.main || theme.palette.grey[500]}22`
        : `${theme.palette[statusMeta.color]?.main || theme.palette.grey[500]}18`,

    color: (theme) =>
      theme.palette.mode === 'dark'
        ? theme.palette[statusMeta.color]?.light || theme.palette.text.primary
        : theme.palette[statusMeta.color]?.dark || theme.palette.text.primary,

    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {audit?.startUrl}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {isActive && (
            <Button
              color="warning"
              size="small"
              startIcon={<StopCircleOutlinedIcon />}
              onClick={handleCancel}
            >
              Cancel Audit
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Live Progress Banner */}
      {isActive && (
        <Card sx={{ borderColor: 'info.main' }}>
          <CardContent sx={{ py: 2 }}>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Typography variant="body2" fontWeight={500}>
                  Phase: {audit.currentPhase || 'running'} · {audit.pagesCrawled ?? 0}
                  {audit.pagesTotal ? ` / ${audit.pagesTotal}` : ''} pages crawled
                  {audit.lighthouse?.total > 0
                    ? ` · Lighthouse ${audit.lighthouse.completed ?? 0} / ${audit.lighthouse.total}`
                    : ''}
                </Typography>
                {pct != null && (
                  <Typography variant="body2" fontWeight={500}>
                    {pct}%
                  </Typography>
                )}
              </Stack>
              {pct == null ? (
                <NdeCommonLoader title="Preparing audit" height={48} />
              ) : (
                <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 1 }} />
              )}
            </Stack>
          </CardContent>
        </Card>
      )}

      {audit?.status === 'failed' && audit?.error?.detail && (
        <Alert severity="error">
          Audit failed ({audit.error.phase || 'unknown phase'}): {audit.error.detail}
        </Alert>
      )}

      {/* KPI Strip */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
            <ScoreGauge score={healthScore} size={82} label="Health Score" variant="h5" />
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 6, md: 2.4 }}>
          <KpiCard
            title="Pages Crawled"
            value={audit?.pagesCrawled ?? 0}
            onClick={() => setTab('pages')}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            title="Critical Issues"
            value={bySeverity.critical ?? 0}
            onClick={() => setTab('issues')}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            title="Warnings"
            value={bySeverity.warning ?? 0}
            onClick={() => setTab('issues')}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            title="Info Notices"
            value={bySeverity.info ?? 0}
            onClick={() => setTab('issues')}
          />
        </Grid>
      </Grid>

      {audit.lighthouse?.skipped > 0 && <Alert severity="info">
        Lighthouse skipped {audit.lighthouse.skipped} report(s) because access or processing was unavailable.
        Skipped reports use no allowance.
      </Alert>}
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_e, val) => setTab(val)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
          <Tab value="issues" label="Issues & Warnings" />
          <Tab value="pages" label="Pages & Crawlability" />
          <Tab value="lighthouse" label="Lighthouse & Screenshots" />
        </Tabs>
      </Box>

      {tab === 'issues' && (
        <IssuesTab auditId={auditId} issueTypes={issueTypes} summary={summary} />
      )}
      {tab === 'pages' && <PagesTab auditId={auditId} />}
      {tab === 'lighthouse' && (
        <LighthouseTab
          auditId={auditId}
          onOpenReport={(runId) => onOpenLighthouseReport?.(auditId, runId)}
        />
      )}
    </Stack>
  );
}

function KpiCard({ title, value, icon, onClick }) {
  return (
    <Card
      onClick={onClick}
      sx={{
        height: '100%',
        cursor: 'pointer',
        transition: 'border-color 0.15s ease',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <CardContent
        sx={{
          p: 2.5,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
          <Typography variant="body2" color="text.secondary" fontWeight={500}>
            {title}
          </Typography>
          {icon}
        </Stack>
        <Typography variant="body1" fontWeight={500} sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}
