import { responsiveTable } from '../../../components/responsiveTable';
import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardHeader,
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import LanguageIcon from '@mui/icons-material/Language';
import { extractHostname, formatRelativeDate, scoreHex, STATUS_META } from '../utils/format.js';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';

const ACTIVE = new Set(['queued', 'running', 'cancelling']);

export default function AuditHistoryList({ audits, loading, onOpen, onCancel, onDelete, onRefresh }) {
  return (
    <Card>
      <CardHeader
        title={
          <Typography variant="body1" sx={{ fontWeight: 500 }}>
            Recent Audits
          </Typography>
        }
        subheader={
          <Typography variant="body2" color="text.secondary">
            Click any audit to inspect issues, warnings, pages, screenshots, and Lighthouse reports
          </Typography>
        }
        action={
          <Tooltip title="Refresh audits">
            <IconButton onClick={onRefresh} disabled={loading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        }
      />
      <TableContainer>
      <Table sx={responsiveTable(["","Status","Health","Pages","Critical issues","Started",""], 'md')}>
          <TableHead>
            <TableRow>
              <TableCell>Domain</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Health Score</TableCell>
              <TableCell align="right">Pages</TableCell>
              <TableCell align="right">Critical Issues</TableCell>
              <TableCell>Started</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
              {loading && !audits.length && (
                <TableRow>
                  <TableCell colSpan={7}><NdeCommonLoader height={96} /></TableCell>
                </TableRow>
              )}
            {audits.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <Stack alignItems="center" justifyContent="center" spacing={1}>
                    <LanguageOutlinedIcon fontSize="large" color="disabled" />
                    <Typography variant="body2" color="text.secondary">
                      Run an audit to check this domain for technical issues.
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            )}

            {audits.map((audit) => {
              const host = extractHostname(audit.startUrl);
              const meta = STATUS_META[audit.status] ?? { label: audit.status, color: 'default' };
              const isActive = ACTIVE.has(audit.status);

              return (
                <TableRow
                  key={audit.id}
                  hover
                  onClick={() => onOpen(audit.id)}
                  sx={{ cursor: 'pointer' }}
                >
                  <TableCell>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar
                        sx={{
                          width: 34,
                          height: 34,
                          bgcolor: 'primary.main',
                          fontSize: 14,
                          fontWeight: 500,
                        }}
                      >
                        <LanguageIcon fontSize="small" />
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body1" fontWeight={500} noWrap>
                          {host}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 280 }}>
                          {audit.startUrl}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>

                  <TableCell>
                    <Chip
  size="small"
  label={meta.label}
  color={meta.color}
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
      const palette = theme.palette[meta.color] || theme.palette.grey;
      return `${palette.main}18`;
    },
    color: (theme) => {
      const palette = theme.palette[meta.color] || theme.palette.grey;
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

                  <TableCell align="center">
                    {audit.healthScore != null ? (
                     <Chip
  size="small"
  label={`${Math.round(audit.healthScore)} / 100`}
  variant="filled"
  sx={{
    height: 28,
    minWidth: 76,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',
    fontVariantNumeric: 'tabular-nums',
    bgcolor: `${scoreHex(audit.healthScore)}18`,
    color: scoreHex(audit.healthScore),
    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        —
                      </Typography>
                    )}
                  </TableCell>

                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {audit.pagesCrawled ?? 0}
                    {audit.pagesTotal ? ` / ${audit.pagesTotal}` : ''}
                  </TableCell>

                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {audit.criticalIssues != null ? (
                     <Chip
  size="small"
  label={audit.criticalIssues}
  color={audit.criticalIssues > 0 ? 'error' : 'success'}
  variant="filled"
  sx={{
    height: 28,
    minWidth: 76,
    borderRadius: 1,
    px: 0.5,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: '0.1px',
    fontVariantNumeric: 'tabular-nums',
    bgcolor: (theme) => {
      const color = audit.criticalIssues > 0 ? 'error' : 'success';
      return `${theme.palette[color].main}18`;
    },
    color: (theme) => {
      const color = audit.criticalIssues > 0 ? 'error' : 'success';
      const palette = theme.palette[color];
      return theme.palette.mode === 'dark'
        ? palette.light
        : palette.dark;
    },
    '& .MuiChip-label': {
      px: 1.25,
    },
  }}
/>
                    ) : (
                      '—'
                    )}
                  </TableCell>

                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {formatRelativeDate(audit.createdAt)}
                    </Typography>
                  </TableCell>

                  <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Button
                        size="small"
                        endIcon={<OpenInNewIcon fontSize="small" />}
                        onClick={() => onOpen(audit.id)}
                      >
                        Open
                      </Button>
                      {isActive && (
                        <Tooltip title="Cancel audit">
                          <IconButton
                            size="small"
                            color="warning"
                            onClick={() => onCancel(audit.id)}
                          >
                            <StopCircleOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {onDelete && <Tooltip title="Delete audit">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => onDelete(audit.id)}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>}
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}
