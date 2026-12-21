import { responsiveTable } from '../components/responsiveTable';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import { Box, Button, Card, CardContent, Chip, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useWebsites } from '../contexts/WebsiteContext';
import { siteAuditApi } from '../features/site-audit/api/siteAuditApi';
import { EmptyState } from '../components/common/DashboardPrimitives';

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
  const { verified, websites, loadingWebsites, websiteError, refreshWebsites } = useWebsites();
  const { data: recentAudits = [], isLoading: loadingAudits, isError, refetch } = useQuery({
    queryKey: ['overview-audits'],
    queryFn: () => siteAuditApi.listAudits({ limit: 6 }),
    staleTime: 15000,
  });
  const pending = websites.filter(w => w.verificationStatus !== 'verified');
  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" gap={1}>
        <Typography variant="body1" fontWeight={500} component="h1">Overview</Typography>
        {verified.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ '& button': { whiteSpace: 'nowrap', px: { xs: 1.25, sm: 1.75 } } }}>
            <Button variant="contained" onClick={() => navigate('/audit')}>Run site audit</Button>
            <Button variant="outlined" onClick={() => navigate('/analytics')}>View analytics</Button>
          </Stack>
        )}
      </Stack>
      {websiteError ? <Button onClick={() => refreshWebsites()}>Retry loading websites</Button> :
        !loadingWebsites && (
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1} justifyContent="space-between">
            <Box>
              <Typography variant="body1" fontWeight={500}>{!websites.length ? 'Connect your first website' :
                pending.length ? 'Verify website ownership' : 'Visitor analytics'}</Typography>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {!websites.length ? 'Add a domain to track visits, traffic sources and conversions.' :
                  pending.length ? [pending[0].domainName || pending[0].host, pending.length > 1 ? 'and ' + (pending.length - 1) + ' more' : '', 'awaiting verification.'].filter(Boolean).join(' ') :
                  'See which pages attract visitors and which sources lead to conversions.'}
              </Typography>
            </Box>
            {(!websites.length || pending.length > 0) && (
              <Button variant="outlined" onClick={() => navigate('/websites')}>
                {websites.length ? 'Review setup' : 'Register domain'}
              </Button>
            )}
          </Stack>
        )}
      {(verified.length > 0 || recentAudits.length > 0 || isError) && <Card>
        <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="body1" fontWeight={500}>Recent audits</Typography>
              <Typography variant="body2" color="text.secondary">
                Latest scans across all websites.
              </Typography>
            </Box>
            <Button size="small" sx={{ flexShrink: 0 }} endIcon={<ArrowForwardOutlinedIcon />} onClick={() => navigate('/audit')}>
              View all
            </Button>
          </Stack>

          {isError ? <Button onClick={() => refetch()}>Retry loading audits</Button> : loadingAudits ? <NdeCommonLoader title="Loading audits" height={96} /> : recentAudits.length === 0 && !verified.length ? null : recentAudits.length === 0 ? (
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
              <Table sx={responsiveTable(["","Status","Health","Critical issues","Created",""], 'md')} size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Website URL</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Health</TableCell>
                    <TableCell>Critical issues</TableCell>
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
                      <TableCell>{audit.healthScore == null ? "N/A" : Math.round(audit.healthScore) + "/100"}</TableCell>
                      <TableCell sx={{ color: audit.criticalIssues > 0 ? "error.main" : "inherit" }}>{audit.criticalIssues ?? "N/A"}</TableCell>
                      <TableCell>
                        {audit.createdAt ? new Date(audit.createdAt).toLocaleDateString() : '—'}
                      </TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => navigate(`/audit/${encodeURIComponent(audit.id)}`)}>
                          {audit.criticalIssues > 0 ? "Review issues" : "Open"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>}
    </Stack>
  );
}
