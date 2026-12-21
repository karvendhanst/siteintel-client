import { memo, useState } from 'react';
import { Box, ButtonBase, IconButton, Stack, Tooltip, Typography, alpha } from '@mui/material';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import { WidgetLoading, WidgetState } from '../../../components';
import { WEB_DIMENSIONS } from '../constants';
import { formatWebMetric } from '../format';
import { useWebBreakdown, useWebPageLink } from '../hooks/useWebAnalytics';
import useWebFilters from '../hooks/useWebFilters';
import BreakdownRowTooltip from './BreakdownRowTooltip';
import DimensionLabel from './DimensionLabel';
import { breakdownRowKey, placeParents } from '../places';

const ROW_HEIGHT = 36;
const VISIBLE_ROWS = 10;
const LIST_HEIGHT = ROW_HEIGHT * VISIBLE_ROWS;

const TabButton = ({ active, label, onClick }) => (
  <ButtonBase
    onClick={onClick}
    aria-pressed={active}
    sx={{
      px: 0.5,
      py: 0.25,
      minHeight: { xs: 36, lg: 24 },
      borderRadius: 1,
      typography: 'body2',
      fontWeight: active ? 500 : 400,
      color: active ? 'text.primary' : 'text.secondary',
      '&:hover': { color: 'text.primary' },
    }}
  >
    {label}
  </ButtonBase>
);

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

const BreakdownRow = ({ dimension, row, max, onSelect, href }) => {
  const width = max > 0 ? Math.max((row.visitors / max) * 100, 1) : 0;
  return (
    <Tooltip
      title={<BreakdownRowTooltip dimension={dimension} row={row} />}
      followCursor
      placement="right"
      arrow={false}
      enterDelay={150}
      enterNextDelay={0}
      slotProps={{
        ...rowTooltipSlotProps,
        tooltip: {
          ...rowTooltipSlotProps?.tooltip,
          sx: {
            ...rowTooltipSlotProps?.tooltip?.sx,
            borderRadius: 1,
          },
        },
      }}
    >
      <ButtonBase
        component="div"
        className="dimension-row"
        onClick={() => onSelect(row.value)}
        aria-label={`Filter by ${WEB_DIMENSIONS[dimension].label} ${row.value}`}
        sx={{
          position: 'relative',
          width: '100%',
          height: ROW_HEIGHT - 4,
          mb: '4px',
          px: 1.25,
          borderRadius: 1,
          justifyContent: 'space-between',
          overflow: 'hidden',
          '&:hover .breakdown-bar': { opacity: 0.8 },
        }}
      >
        <Box
          className="breakdown-bar"
          sx={theme => ({
            position: 'absolute',
            inset: 0,
            width: `${width}%`,
            borderRadius: 1,
            bgcolor: alpha(theme.palette.primary.main, 0.14),
            transition: 'width 300ms ease',
          })}
        />
        <Box sx={{ position: 'relative', minWidth: 0, flex: 1, textAlign: 'left', pr: 2 }}>
          <DimensionLabel
            dimension={dimension}
            value={row.value}
            code={row.code}
            href={href}
            parents={placeParents(dimension, row)}
            showFullValue={false}
          />
        </Box>
        <Typography
          variant="body2"
          fontWeight={500}
          sx={{ position: 'relative', fontVariantNumeric: 'tabular-nums' }}
        >
          {formatWebMetric('visitors', row.visitors, { compact: true })}
        </Typography>
      </ButtonBase>
    </Tooltip>
  );
};

const BreakdownList = ({ dimension }) => {
  const { data, isLoading, isError, refetch } = useWebBreakdown(dimension);
  const pageLink = useWebPageLink();
  const { addFilter } = useWebFilters();

  if (isLoading) return <WidgetLoading height={`${LIST_HEIGHT}px`} />;
  if (isError && !data)
    return <WidgetState state="error" onRetry={refetch} minHeight={LIST_HEIGHT} />;
  if (!data?.rows?.length) return <WidgetState title={"No " + WEB_DIMENSIONS[dimension].label.toLowerCase() + " data for this period"} minHeight={112} />;

  const max = Math.max(...data.rows.map(row => row.visitors));
  return (
    <Box sx={{ minHeight: LIST_HEIGHT }}>
      {data.rows.map(row => (
        <BreakdownRow
          key={breakdownRowKey(row)}
          dimension={dimension}
          row={row}
          max={max}
          onSelect={value => addFilter({ dimension, operator: 'is', value })}
          href={pageLink(dimension, row.value)}
        />
      ))}
    </Box>
  );
};

// A card with tabs over related dimensions, e.g. Countries | Regions | Cities.
const BreakdownCard = ({ tabs, onExpand }) => {
  const [active, setActive] = useState(tabs[0].dimension);

  return (
    <Box
      component="section"
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: { xs: 1.5, md: 2 },
        minWidth: 0,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mb: 1.5 }}>
        <Stack direction="row" spacing={{ xs: 0.75, sm: 1.5 }} role="tablist" flexWrap="wrap" useFlexGap>
          {tabs.map(tab => (
            <TabButton
              key={tab.dimension}
              label={tab.label}
              active={tab.dimension === active}
              onClick={() => setActive(tab.dimension)}
            />
          ))}
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Typography variant="body2" color="text.secondary" fontWeight={500} sx={{ display: { xs: "none", sm: "block" } }}>
            Visitors
          </Typography>
          <Tooltip title="See all">
            <IconButton size="small" onClick={() => onExpand(active)} aria-label="See all rows">
              <OpenInFullIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
      <BreakdownList dimension={active} />
    </Box>
  );
};

export default memo(BreakdownCard);
