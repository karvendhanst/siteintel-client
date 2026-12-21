import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Chip,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useTheme,
} from '@mui/material';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

import { siteAuditApi } from '../api/siteAuditApi.js';
import { SEVERITY_META } from '../utils/format.js';

// Severity colors
const SEVERITY_STYLES = {
  critical: {
    light: {
      background: '#FCEAEC',
      color: '#AD3039',
    },
    dark: {
      background: 'rgba(239, 98, 104, 0.15)',
      color: '#FF999D',
    },
  },
  warning: {
    light: {
      background: '#FFF2DF',
      color: '#92550F',
    },
    dark: {
      background: 'rgba(236, 175, 66, 0.15)',
      color: '#F5C979',
    },
  },
  info: {
    light: {
      background: '#E8F3FC',
      color: '#205B91',
    },
    dark: {
      background: 'rgba(73, 155, 221, 0.15)',
      color: '#91C8F5',
    },
  },
};

export default function IssuesTab({ auditId, issueTypes = {}, summary }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Theme-aware colors
  const colors = {
    card: theme.palette.background.paper,
    surface: theme.palette.background.default,
    border: theme.palette.divider,
    text: theme.palette.text.primary,
    secondary: theme.palette.text.secondary,
    selected: isDark ? '#34476B' : '#293858',
    badge: isDark ? '#292F3B' : '#F0F1F6',
    badgeText: isDark ? '#D5DBE7' : '#263451',
    hover: theme.palette.action.hover,
    link: isDark ? '#90BCEB' : '#344F7A',
  };

  const [severity, setSeverity] = useState('all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch issues
  useEffect(() => {
    let active = true;

    const fetchIssues = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await siteAuditApi.listIssues(auditId, {
          severity: severity === 'all' ? undefined : severity,
          pageSize: 1000,
        });

        if (active) {
          setItems(res.items || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load issues.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchIssues();

    return () => {
      active = false;
    };
  }, [auditId, severity]);

  // Severity counts
  const counts = summary?.issues?.bySeverity ?? {
    critical: 0,
    warning: 0,
    info: 0,
  };

  const totalIssues =
    (counts.critical ?? 0) +
    (counts.warning ?? 0) +
    (counts.info ?? 0);

  // Group issues by type
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map();

    for (const issue of items) {
      const meta = issueTypes[issue.issueType] || {};
      const title = meta.title || issue.issueType;

      const matches =
        !q ||
        title.toLowerCase().includes(q) ||
        issue.issueType.toLowerCase().includes(q) ||
        issue.pageUrl?.toLowerCase().includes(q);

      if (!matches) continue;

      if (!map.has(issue.issueType)) {
        map.set(issue.issueType, {
          issueType: issue.issueType,
          severity: issue.severity,
          severityRank: issue.severityRank ?? 3,
          title,
          description: meta.description || meta.why || '',
          recommendation: meta.recommendation || meta.fix || '',
          occurrences: [],
        });
      }

      map.get(issue.issueType).occurrences.push(issue);
    }

    return [...map.values()].sort(
      (a, b) =>
        a.severityRank - b.severityRank ||
        b.occurrences.length - a.occurrences.length
    );
  }, [items, issueTypes, search]);

  return (
    <Stack spacing={2}>

      {/* Filters and Search */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1.5}
        alignItems="stretch"
      >
        <ToggleButtonGroup
          value={severity}
          exclusive
          onChange={(_e, value) => value && setSeverity(value)}
          sx={{
            width: { xs: '100%', lg: 'auto' },
            display: { xs: 'grid', sm: 'flex' },
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            flexShrink: 0,
            bgcolor: colors.card,
            border: '1px solid',
            borderColor: colors.border,
            borderRadius: 1,
            p: '2px',

            '& .MuiToggleButtonGroup-grouped': {
              border: 'none',
              borderRadius: theme => `${theme.shape.borderRadius}px !important`,
              margin: 0,
              px: { xs: 1, sm: 1.8 },
              py: 0.8,
              minHeight: 38,
              fontSize: '13px',
              fontWeight: 500,
              color: colors.text,
              textTransform: 'none',
              whiteSpace: { xs: 'normal', sm: 'nowrap' },
              flex: { xs: 1, lg: 'initial' },

              '&:not(:first-of-type)': {
                borderLeft: '1px solid',
                borderColor: colors.border,
                borderRadius: theme => `${theme.shape.borderRadius}px !important`,
              },

              '&.Mui-selected': {
                bgcolor: colors.selected,
                color: '#FFFFFF',
                fontWeight: 500,
                borderRadius: theme => `${theme.shape.borderRadius}px !important`,
                borderLeft: 'none',

                '&:hover': {
                  bgcolor: colors.selected,
                  color: '#FFFFFF',
                },
              },

              '&:hover': {
                bgcolor: colors.hover,
              },
            },
          }}
        >
          <ToggleButton value="all">
            All ({totalIssues})
          </ToggleButton>

          <ToggleButton value="critical">
            Critical ({counts.critical ?? 0})
          </ToggleButton>

          <ToggleButton value="warning">
            Warnings ({counts.warning ?? 0})
          </ToggleButton>

          <ToggleButton value="info">
            Info ({counts.info ?? 0})
          </ToggleButton>
        </ToggleButtonGroup>

        {/* Search */}
        <TextField
          fullWidth
          size="small"
          placeholder="Filter issues or URLs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <FilterAltOutlinedIcon
                  sx={{
                    color: colors.secondary,
                    fontSize: 19,
                  }}
                />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1,

            '& .MuiOutlinedInput-root': {
              height: 42,
              borderRadius: 1,
              bgcolor: colors.card,
              color: colors.text,
              fontSize: '13px',

              '& fieldset': {
                borderColor: colors.border,
              },

              '&:hover fieldset': {
                borderColor: colors.secondary,
              },

              '&.Mui-focused fieldset': {
                borderColor: theme.palette.primary.main,
                borderWidth: '1px',
              },
            },

            '& input::placeholder': {
              color: colors.secondary,
              opacity: 0.8,
            },
          }}
        />
      </Stack>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ borderRadius: 1 }}>
          {error}
        </Alert>
      )}

      {/* Loading */}
      {loading && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 4,
          }}
        >
          <NdeCommonLoader height="auto" />
        </Box>
      )}

      {/* Empty State */}
      {!loading && grouped.length === 0 && !error && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{ borderRadius: 1 }}
        >
          No issues found for the current filter.
        </Alert>
      )}

      {/* Issues List */}
      {!loading && (
        <Stack spacing={1}>
          {grouped.map((group) => {
            const sev = SEVERITY_META[group.severity] ?? {
              label: group.severity,
            };

            const style =
              SEVERITY_STYLES[group.severity]?.[
              isDark ? 'dark' : 'light'
              ] || {
                background: colors.badge,
                color: colors.text,
              };

            return (
              <Accordion
                key={group.issueType}
                disableGutters
                elevation={0}
                variant="outlined"
                sx={{
                  bgcolor: colors.card,
                  color: colors.text,
                  border: '1px solid',
                  borderColor: colors.border,
                  borderRadius: theme => `${theme.shape.borderRadius}px !important`,
                  overflow: 'hidden',

                  '&:before': {
                    display: 'none',
                  },

                  '&.Mui-expanded': {
                    margin: 0,
                  },
                }}
              >
                {/* Accordion Header */}
                <AccordionSummary
                  expandIcon={
                    <ExpandMoreIcon
                      sx={{
                        fontSize: 21,
                        color: colors.text,
                      }}
                    />
                  }
                  sx={{
                    minHeight: 64,
                    height: 64,
                    px: 2,

                    '&.Mui-expanded': {
                      minHeight: 64,
                      height: 64,
                    },

                    '& .MuiAccordionSummary-content': {
                      display: 'flex',
                      alignItems: 'center',
                      my: 0,
                      minWidth: 0,
                      width: '100%',
                      height: '100%',
                    },

                    '& .MuiAccordionSummary-content.Mui-expanded': {
                      my: 0,
                    },

                    '& .MuiAccordionSummary-expandIconWrapper': {
                      alignSelf: 'center',
                      ml: 1,
                    },
                  }}
                >
                  {/* Horizontal Layout */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      minWidth: 0,
                      height: 64,
                      gap: 2,
                    }}
                  >
                    {/* Issue Title - No Dot */}
                    <Typography
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: '14px',
                        fontWeight: 500,
                        color: colors.text,
                        lineHeight: '20px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {group.title}
                    </Typography>

                    {/* Severity and Page Count */}
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{
                        flexShrink: 0,
                        alignSelf: 'stretch',
                        py: 0,
                      }}
                    >
                      {/* Centered Divider */}
                      <Box
                        sx={{
                          width: '1px',
                          height: 28,
                          bgcolor: colors.border,
                          alignSelf: 'center',
                          mx: 1,
                          flexShrink: 0,
                        }}
                      />

                      <Chip
                        label={sev.label}
                        size="small"
                        sx={{
                          height: 30,
                          minWidth: 78,
                          borderRadius: 1,
                          alignSelf: 'center',
                          bgcolor: style.background,
                          color: style.color,
                          fontSize: '12px',
                          fontWeight: 500,
                        }}
                      />

                      <Chip
                        label={`${group.occurrences.length} ${group.occurrences.length === 1 ? 'page' : 'pages'
                          }`}
                        size="small"
                        sx={{
                          height: 30,
                          borderRadius: 1,
                          bgcolor: colors.badge,
                          color: colors.badgeText,
                          fontSize: '12px',
                          fontWeight: 500,
                          alignSelf: 'center',
                        }}
                      />
                    </Stack>


                  </Box>
                </AccordionSummary>

                {/* Expanded Details */}
                <AccordionDetails
                  sx={{
                    px: 2,
                    pt: 1.5,
                    pb: 2,
                    bgcolor: colors.card,
                    borderTop: '1px solid',
                    borderColor: colors.border,
                  }}
                >
                  {/* Description */}
                  {group.description && (
                    <Typography
                      variant="body2"
                      sx={{
                        color: colors.secondary,
                        fontSize: '13px',
                        mb: 1.5,
                      }}
                    >
                      {group.description}
                    </Typography>
                  )}

                  {/* Recommendation */}
                  {group.recommendation && (
                    <Alert
                      severity="info"
                      sx={{
                        mt: 1,
                        borderRadius: 1,
                        fontSize: '13px',
                      }}
                    >
                      <strong>How to fix:</strong>{' '}
                      {group.recommendation}
                    </Alert>
                  )}

                  {/* Affected Pages - Hidden Scrollbar */}
                  <Stack
                    spacing={0.75}
                    sx={{
                      mt: 1.5,
                      maxHeight: 320,
                      overflowY: 'auto',
                      overflowX: 'hidden',

                      // Firefox
                      scrollbarWidth: 'none',

                      // Legacy Edge
                      msOverflowStyle: 'none',

                      // Chrome, Safari and modern Edge
                      '&::-webkit-scrollbar': {
                        display: 'none',
                        width: 0,
                        height: 0,
                      },
                    }}
                  >
                    {group.occurrences.map((occ) => (
                      <Box
                        key={occ.id || occ._id}
                        sx={{
                          p: 1.25,
                          border: '1px solid',
                          borderColor: colors.border,
                          borderRadius: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                          flexWrap: 'wrap',
                          bgcolor: colors.surface,
                        }}
                      >
                        {/* Page URL */}
                        <Typography
                          component="a"
                          href={occ.pageUrl}
                          target="_blank"
                          rel="noreferrer"
                          variant="body2"
                          sx={{
                            color: colors.link,
                            fontSize: '12px',
                            textDecoration: 'none',
                            wordBreak: 'break-all',

                            '&:hover': {
                              textDecoration: 'underline',
                            },
                          }}
                        >
                          {occ.pageUrl}
                        </Typography>

                        {/* Issue Details */}
                        {occ.details && (
                          <Typography
                            variant="body2"
                            sx={{
                              color: colors.secondary,
                              fontSize: '12px',
                            }}
                          >
                            {typeof occ.details === 'string'
                              ? occ.details
                              : JSON.stringify(occ.details)}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
