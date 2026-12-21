import { memo } from 'react';
import { Box, ButtonBase, IconButton, Stack, Tooltip, Typography, alpha } from '@mui/material';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import { WidgetLoading, WidgetState, formatNumber } from '../../../components';
import BreakdownRowTooltip from '../components/BreakdownRowTooltip';
import DimensionLabel from '../components/DimensionLabel';
import { useWebAiReferrals } from '../hooks/useWebAnalytics';
import useWebFilters from '../hooks/useWebFilters';

const DIMENSION = 'ai_assistant';
const ROW_HEIGHT = 36;
const LIST_HEIGHT = ROW_HEIGHT * 10;
const INFO =
  'Visits sent by AI assistants such as ChatGPT, Perplexity, Claude and Gemini, matched by referrer or utm_source.';

const rowTooltipSlotProps = {
  tooltip: {
    sx: {
      bgcolor: 'background.paper',
      color: 'text.primary',
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
      p: 1.5,
      maxWidth: 'none',
    },
  },
  popper: { modifiers: [{ name: 'offset', options: { offset: [0, 14] } }] },
};

const AiRow = ({ row, max, onSelect }) => (
  <Tooltip
    title={<BreakdownRowTooltip dimension={DIMENSION} row={row} />}
    followCursor
    placement="right"
    arrow={false}
    enterDelay={150}
    enterNextDelay={0}
    slotProps={rowTooltipSlotProps}
  >
    <ButtonBase
      onClick={() => onSelect(row.value)}
      aria-label={`Filter by AI assistant ${row.value}`}
      sx={{
        position: 'relative',
        width: '100%',
        height: ROW_HEIGHT - 4,
        mb: '4px',
        px: 1.25,
        borderRadius: 1,
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={theme => ({
          position: 'absolute',
          inset: 0,
          width: `${max > 0 ? Math.max((row.visitors / max) * 100, 1) : 0}%`,
          borderRadius: 1,
          bgcolor: alpha(theme.palette.primary.main, 0.14),
          transition: 'width 300ms ease',
        })}
      />
      <Box sx={{ position: 'relative', minWidth: 0, flex: 1, textAlign: 'left', pr: 2 }}>
        <DimensionLabel dimension={DIMENSION} value={row.value} showFullValue={false} />
      </Box>
      <Stack direction="row" spacing={2} sx={{ position: 'relative' }}>
        <Typography variant="body2" fontWeight={500} sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatNumber(row.visitors, { compact: true })}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontVariantNumeric: 'tabular-nums', minWidth: 36, textAlign: 'right' }}
        >
          {row.share == null ? 'Not available' : `${Math.round(row.share)}%`}
        </Typography>
      </Stack>
    </ButtonBase>
  </Tooltip>
);

const AiList = ({ query }) => {
  const { addFilter } = useWebFilters();
  const { data, isLoading, isError, refetch } = query;

  if (isLoading) return <WidgetLoading height={`${LIST_HEIGHT}px`} />;
  if (isError && !data) {
    return <WidgetState state="error" onRetry={refetch} minHeight={LIST_HEIGHT} />;
  }
  if (!data?.rows?.length) {
    return (
      <Box sx={{ minHeight: LIST_HEIGHT, display: 'grid', placeItems: 'center' }}>
        <Typography variant="body2" color="text.secondary" textAlign="center">
          No visits from AI assistants in this period.
        </Typography>
      </Box>
    );
  }

  const max = Math.max(...data.rows.map(row => row.visitors));
  return (
    <Box sx={{ minHeight: LIST_HEIGHT }}>
      {data.rows.map(row => (
        <AiRow
          key={row.value}
          row={row}
          max={max}
          onSelect={value => addFilter({ dimension: DIMENSION, operator: 'is', value })}
        />
      ))}
    </Box>
  );
};

// Visits referred by AI assistants, with their share of all visitors.
const AiReferralsCard = ({ onExpand }) => {
  const query = useWebAiReferrals();
  const share = query.data?.share;

  return (
    <Box
      component="section"
      aria-label="AI referrals"
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: { xs: 1.5, md: 2 },
        minWidth: 0,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
          <AutoAwesomeOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
          <Typography variant="body2" fontWeight={500} noWrap>
            AI referrals
          </Typography>
          {share != null && share > 0 && (
            <Typography variant="small" color="text.secondary" noWrap>
              {share < 1 ? '<1' : Math.round(share)}% of all visitors
            </Typography>
          )}
          <Tooltip title={INFO}>
            <InfoOutlinedIcon
              tabIndex={0}
              aria-label="About AI referrals"
              sx={{ fontSize: 15, color: 'text.disabled', cursor: 'pointer' }}
            />
          </Tooltip>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Typography variant="small" color="text.secondary" fontWeight={500}>
            Visitors
          </Typography>
          <Tooltip title="See all">
            <IconButton size="small" onClick={() => onExpand(DIMENSION)} aria-label="See all rows">
              <OpenInFullIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
      <AiList query={query} />
    </Box>
  );
};

export default memo(AiReferralsCard);
