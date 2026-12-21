import { responsiveTable } from '../../../components/responsiveTable';
import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  Chip,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { siteAuditApi } from '../api/siteAuditApi.js';

function statusChipColor(code, fetchClass) {
  if (fetchClass && fetchClass !== 'ok') return 'error';
  if (!code) return 'default';
  if (code >= 200 && code < 300) return 'success';
  if (code >= 300 && code < 400) return 'info';
  if (code >= 400 && code < 500) return 'warning';
  return 'error';
}

export default function PagesTab({ auditId }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedPage, setSelectedPage] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError(null);

      try {
        const res = await siteAuditApi.listPages(auditId, {
          search: search.trim() || undefined,
          status: statusFilter === 'all' ? undefined : statusFilter,
          page: page + 1,
          pageSize,
        });
        if (active) setData({ items: res.items || [], total: res.total || 0 });
      } catch (err) {
        if (active) setError(err.message || 'Failed to load pages.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [auditId, search, statusFilter, page, pageSize]);

  const openPageDetail = async (row) => {
    setSelectedPage(row);
    setDetailLoading(true);
    try {
      const full = await siteAuditApi.getPage(auditId, row.id || row._id);
      if (full?.page) {
        setSelectedPage({
          ...full.page,
          issues: full.issues || [],
          lighthouse: full.lighthouse || [],
        });
      }
    } catch {
      // keep summary row
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between">
        <TextField
          size="small"
          placeholder="Search URL or title..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: { xs: 0, sm: 280 } }}
        />

        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="status-filter-label">Status Filter</InputLabel>
          <Select
            labelId="status-filter-label"
            id="status-filter-select"
            label="Status Filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="2xx">2xx Success</MenuItem>
            <MenuItem value="3xx">3xx Redirects</MenuItem>
            <MenuItem value="4xx">4xx Client Errors</MenuItem>
            <MenuItem value="5xx">5xx Server Errors</MenuItem>
            <MenuItem value="blocked">Blocked</MenuItem>
            <MenuItem value="rate_limited">Rate Limited</MenuItem>
            <MenuItem value="error">Fetch Errors</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <TableContainer>
          <Table sx={responsiveTable(["","Status","Title"], 'sm')} size="small">
            <TableHead>
              <TableRow>
                <TableCell>URL</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Title</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && !data.items.length && (
                <TableRow>
                  <TableCell colSpan={3}><NdeCommonLoader height={96} /></TableCell>
                </TableRow>
              )}
              {data.items.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 5 }}>
                    <Typography variant="body2" color="text.secondary">
                      No pages match your filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}

              {data.items.map((row) => (
                <TableRow
                  key={row.id || row._id}
                  hover
                  onClick={() => openPageDetail(row)}
                  sx={{ cursor: 'pointer' }}
                >
                  <TableCell sx={{ maxWidth: 320 }}>
                    <Typography variant="body2" fontWeight={500} noWrap>
                      {row.url}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    
                    <Chip
  size="small"
  label={row.statusCode ?? row.fetchClass ?? '—'}
  color={statusChipColor(row.statusCode, row.fetchClass)}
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
      const color = statusChipColor(row.statusCode, row.fetchClass);
      const palette = theme.palette[color] || theme.palette.grey;

      return `${palette.main}18`;
    },

    color: (theme) => {
      const color = statusChipColor(row.statusCode, row.fetchClass);
      const palette = theme.palette[color] || theme.palette.grey;

      return theme.palette.mode === 'dark'
        ? palette.light
        : palette.dark;
    },

    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 260 }}>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {row.title || '—'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={data.total}
          page={page}
          onPageChange={(_e, next) => setPage(next)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
        />
      </Card>

      <Drawer
        anchor="right"
        open={Boolean(selectedPage)}
        onClose={() => setSelectedPage(null)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 520 },
              display: 'flex',
              flexDirection: 'column',
            },
          },
        }}
      >
        {selectedPage && (
          <>
            {/* Sticky Drawer Header */}
            <Box
              sx={{
                px: 3,
                py: 2.25,
                borderBottom: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }} flexWrap="wrap" useFlexGap>
                    <Typography variant="body1" fontWeight={500}>
                      Page Inspector
                    </Typography>
                   {/* Status Code Chip */}
<Chip
  size="small"
  label={selectedPage.statusCode ?? selectedPage.fetchClass ?? '—'}
  color={statusChipColor(selectedPage.statusCode, selectedPage.fetchClass)}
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
      const color = statusChipColor(
        selectedPage.statusCode,
        selectedPage.fetchClass
      );
      const palette = theme.palette[color] || theme.palette.grey;
      return `${palette.main}18`;
    },

    color: (theme) => {
      const color = statusChipColor(
        selectedPage.statusCode,
        selectedPage.fetchClass
      );
      const palette = theme.palette[color] || theme.palette.grey;

      return theme.palette.mode === 'dark'
        ? palette.light
        : palette.dark;
    },


    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>

{/* Indexability Chip */}
<Chip
  size="small"
  label={selectedPage.isIndexable ? 'Indexable' : 'Non-Indexable'}
  color={selectedPage.isIndexable ? 'success' : 'default'}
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
      const color = selectedPage.isIndexable ? 'success' : 'default';
      const palette = theme.palette[color] || theme.palette.grey;
      return `${palette.main}18`;
    },

    color: (theme) => {
      const color = selectedPage.isIndexable ? 'success' : 'default';
      const palette = theme.palette[color] || theme.palette.grey;

      return theme.palette.mode === 'dark'
        ? palette.light
        : palette.dark;
    },

    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
                  </Stack>
                  {selectedPage.url && (
                    <Typography
                      variant="body2"
                      component="a"
                      href={selectedPage.url}
                      target="_blank"
                      rel="noreferrer"
                      sx={{
                        color: 'primary.main',
                        textDecoration: 'none',
                        wordBreak: 'break-all',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                        '&:hover': { textDecoration: 'underline' },
                      }}
                    >
                      {selectedPage.url}
                      <OpenInNewIcon sx={{ fontSize: 14, flexShrink: 0 }} />
                    </Typography>
                  )}
                </Box>
                <IconButton size="small" onClick={() => setSelectedPage(null)} aria-label="Close drawer">
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Box>

            {/* Scrollable Drawer Content */}
            <Box sx={{ p: 3, overflowY: 'auto', flex: 1 }}>
              <Stack spacing={3}>
                {/* Quick Metrics Grid */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
                    gap: 1.5,
                  }}
                >
                  <StatTile label="Word Count" value={selectedPage.wordCount ?? 0} />
                  <StatTile
                    label="Headings"
                    value={`H1: ${selectedPage.h1Count ?? 0} · H2: ${selectedPage.h2Count ?? 0} · H3: ${selectedPage.h3Count ?? 0}`}
                  />
                  <StatTile
                    label="Images"
                    value={`${selectedPage.imagesTotal ?? 0} total (${selectedPage.imagesMissingAlt ?? 0} missing alt)`}
                  />
                  <StatTile
                    label="Links"
                    value={`${selectedPage.internalLinkCount ?? 0} internal · ${selectedPage.externalLinkCount ?? 0} external`}
                  />
                </Box>

                {/* SEO & Metadata */}
                <Card variant="outlined">
                  <Stack divider={<Divider />} sx={{ p: 2 }} spacing={1.75}>
                    <DetailRow
                      label="Title"
                      value={selectedPage.title || 'Missing'}
                    />
                    <DetailRow
                      label="Meta Description"
                      value={selectedPage.metaDescription || 'Missing'}
                    />
                    <DetailRow label="Canonical URL" value={selectedPage.canonicalUrl || 'None'} />
                    {selectedPage.redirectUrl && (
                      <DetailRow label="Redirects To" value={selectedPage.redirectUrl} />
                    )}
                  </Stack>
                </Card>

                {/* Issues on this page */}
                <Box>
                  <Typography variant="body1" fontWeight={500} sx={{ mb: 1.25 }}>
                    Issues on this page
                    {Array.isArray(selectedPage.issues) ? ` (${selectedPage.issues.length})` : ''}
                  </Typography>
                  {detailLoading && !Array.isArray(selectedPage.issues) ? (
                    <NdeCommonLoader title="Loading page issues" height={80} />
                  ) : Array.isArray(selectedPage.issues) && selectedPage.issues.length > 0 ? (
                    <Stack spacing={1}>
                      {selectedPage.issues.map((iss) => (
                       <Alert
  key={iss.id || iss._id}
  severity={
    iss.severity === 'critical'
      ? 'error'
      : iss.severity === 'warning'
        ? 'warning'
        : 'info'
  }
  icon={false}
>
  {iss.issueType}
</Alert>
                      ))}
                    </Stack>
                  ) : (
                    <Alert severity="success">No issues detected on this page.</Alert>
                  )}
                </Box>
              </Stack>
            </Box>
          </>
        )}
      </Drawer>
    </Stack>
  );
}

function StatTile({ label, value }) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'action.hover',
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.25 }}>
        {label}
      </Typography>
      <Typography variant="body1" fontWeight={500} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Typography>
    </Box>
  );
}

function DetailRow({ label, value, badge }) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.25 }}>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        {badge && (
          <Chip size="small" label={badge} variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
        )}
      </Stack>
      <Typography variant="body1" fontWeight={500} sx={{ wordBreak: 'break-word' }}>
        {String(value ?? '—')}
      </Typography>
    </Box>
  );
}
