import { useMemo } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useWebsites } from '../contexts/WebsiteContext';
import { siteAuditApi } from '../features/site-audit/api/siteAuditApi';
import { EmptyState, KpiCard } from '../components/common/DashboardPrimitives';

const STATUS_COLOR = {
  completed: 'success',
  running: 'info',
  queued: 'warning',
  failed: 'error',
  cancelled: 'default',
  cancelling: 'warning',
};

export default function OverviewPage() {
  const navigate = useNavigate();
  const { websites, loadingWebsites, selectedDomainId, selectedWebsite } = useWebsites();

  const { data: audits = [], isLoading: loadingAudits } = useQuery({
    queryKey: ['overview-audits', selectedDomainId],
    queryFn: () => siteAuditApi.listAudits({ limit: 10 }),
  });

  const verifiedCount = useMemo(
    () => websites.filter((w) => w.verificationStatus === 'verified').length,
    [websites]
  );

  const recentAudits = useMemo(() => (Array.isArray(audits) ? audits.slice(0, 6) : []), [audits]);

  const completedAudits = recentAudits.filter((a) => a.status === 'completed');
  const latestAudit = completedAudits[0] || recentAudits[0] || null;

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
        <Box>
          <Typography variant="h4">Overview</Typography>
          <Typography variant="body2" color="text.secondary">
            Unified summary of your websites, audits, and visitor intelligence.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" onClick={() => navigate('/analytics')}>
            Open Analytics
          </Button>
          <Button variant="contained" onClick={() => navigate('/audit')}>
            Run Site Audit
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Total Websites"
            value={websites.length}
            subtitle={selectedWebsite ? `Active: ${selectedWebsite.domainName || selectedWebsite.host}` : 'Add a website to begin'}
            icon={<LanguageOutlinedIcon fontSize="small" />}
            loading={loadingWebsites}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Verified Domains"
            value={verifiedCount}
            subtitle={`${Math.max(websites.length - verifiedCount, 0)} pending verification`}
            icon={<VerifiedOutlinedIcon fontSize="small" />}
            tone="success"
            loading={loadingWebsites}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Total Audits"
            value={recentAudits.length}
            subtitle={latestAudit ? `Latest: ${latestAudit.status}` : 'No audits yet'}
            icon={<FactCheckOutlinedIcon fontSize="small" />}
            loading={loadingAudits}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Completed Audits"
            value={completedAudits.length}
            subtitle="Ready for review & export"
            icon={<ReportProblemOutlinedIcon fontSize="small" />}
            tone={completedAudits.length > 0 ? 'success' : 'warning'}
            loading={loadingAudits}
          />
        </Grid>
      </Grid>

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h6">Recent Site Audits</Typography>
              <Typography variant="body2" color="text.secondary">
                Latest scans across your workspace.
              </Typography>
            </Box>
            <Button size="small" endIcon={<ArrowForwardOutlinedIcon />} onClick={() => navigate('/audit')}>
              View all
            </Button>
          </Stack>

          {!loadingAudits && recentAudits.length === 0 ? (
            <EmptyState
              title="No audits yet"
              description="Launch your first site audit to uncover technical SEO, accessibility, and performance issues."
              action={
                <Button variant="contained" onClick={() => navigate('/audit')}>
                  Start First Audit
                </Button>
              }
            />
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Website URL</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Pages Crawled</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentAudits.map((audit) => (
                    <TableRow key={audit.id} hover>
                      <TableCell sx={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {audit.startUrl}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={audit.status}
                          color={STATUS_COLOR[audit.status] || 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        {audit.pagesCrawled ?? 0} / {audit.pagesTotal || audit.config?.maxPages || 0}
                      </TableCell>
                      <TableCell>
                        {audit.createdAt ? new Date(audit.createdAt).toLocaleDateString() : '—'}
                      </TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => navigate(`/audit/${encodeURIComponent(audit.id)}`)}>
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
