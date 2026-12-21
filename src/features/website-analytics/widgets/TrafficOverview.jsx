import { memo, useMemo } from 'react';
import {
  Box,
  ButtonBase,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import { useShallow } from 'zustand/react/shallow';
import {
  ChangeIndicator,
  ChartTooltipCard,
  ChartTooltipRow,
  TrendChart,
  WidgetLoading,
  WidgetState,
  formatNumber,
} from '../../../components';
import { INTERVAL_OPTIONS, KPI_METRICS, VISITOR_SEGMENTS, WEB_METRICS } from '../constants';
import { formatBucket, formatWebMetric } from '../format';
import { useWebRealtime, useWebSummary, useWebTimeseries } from '../hooks/useWebAnalytics';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';

const CHART_HEIGHT = 320;

const tileSx = { px: 2, py: 1.5, minWidth: 0, borderRadius: 1 };

const LiveTile = () => {
  const { data, isLoading } = useWebRealtime();
  return (
    <Tooltip title="Visitors with your website open right now" placement="top-start">
      <Box sx={{ ...tileSx, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Typography variant="body2" color="text.secondary" fontWeight={500} noWrap>
          Users right now
        </Typography>
        <Typography
          variant="h5"
          fontWeight={600}
          sx={{ fontVariantNumeric: 'tabular-nums', my: 0.25 }}
        >
          {isLoading ? '–' : formatNumber(data?.activeVisitors ?? 0)}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minHeight: 18 }}>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: 'success.main',
              '@keyframes webLivePulse': { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
              animation: 'webLivePulse 2s ease-in-out infinite',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
          <Typography variant="small" fontWeight={600} color="success.main">
            Live
          </Typography>
        </Stack>
      </Box>
    </Tooltip>
  );
};

const CONVERSION_METRICS = ['conversions', 'conversionRate'];
const NOT_SET_UP_HINT =
  'No conversion event is set up yet. Use "Events & conversions" to mark an event as a conversion.';

const MetricTab = ({ metric, selected, onSelect, hint }) => {
  const definition = WEB_METRICS[metric.key];
  return (
    <Tooltip title={hint || ''} placement="top">
      <ButtonBase
        onClick={() => onSelect(metric.key)}
        aria-pressed={selected}
        sx={theme => ({
          flexDirection: 'column',
          alignItems: 'flex-start',
          textAlign: 'left',
          px: 2,
          py: 1.5,
          minWidth: 0,
          width: '100%',
          borderRadius: 1,
          bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
          '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.04) },
        })}
      >
        <Typography variant="body2" color="text.secondary" fontWeight={500} noWrap maxWidth="100%">
          {definition.label}
        </Typography>
        <Typography
          variant="h5"
          fontWeight={600}
          sx={{ fontVariantNumeric: 'tabular-nums', my: 0.25 }}
        >
          {metric.value == null ? (
            <Box
              component="span"
              sx={{ color: 'text.disabled', fontSize: '1rem', fontWeight: 400 }}
            >
              –
            </Box>
          ) : (
            formatWebMetric(metric.key, metric.value, { compact: true })
          )}
        </Typography>
        <Box sx={{ minHeight: 18 }}>
          <ChangeIndicator change={metric.change} goodWhen={definition.goodWhen || 'up'} />
        </Box>
      </ButtonBase>
    </Tooltip>
  );
};

const tooltipValue = (metricKey, value, conversionsConfigured = true) => {
  if (value != null) return formatWebMetric(metricKey, value);
  if (CONVERSION_METRICS.includes(metricKey) && !conversionsConfigured) return 'Not set up';
  return 'No visits';
};

const ChartTooltip = ({ point, metricKey, interval, compare, conversionsConfigured }) => {
  const label = WEB_METRICS[metricKey].label;
  return (
    <ChartTooltipCard title={formatBucket(point.date, interval, { long: true })} minWidth={200}>
      <ChartTooltipRow
        label={label}
        value={tooltipValue(metricKey, point.value, conversionsConfigured)}
        color="primary.main"
        swatch="line"
        strong
      />
      {metricKey === 'visitors' &&
        VISITOR_SEGMENTS.map(segment => (
          <ChartTooltipRow
            key={segment.key}
            label={segment.label}
            value={formatWebMetric('visitors', point[segment.key])}
            color={segment.color}
            swatch="square"
          />
        ))}
      {compare && point.previousDate && (
        <Box sx={{ mt: 0.75, pt: 0.75, borderTop: '1px solid', borderColor: 'divider' }}>
          <ChartTooltipRow
            label={formatBucket(point.previousDate, interval, { long: true })}
            value={tooltipValue(metricKey, point.previous, conversionsConfigured)}
            color="text.disabled"
            swatch="dashed"
          />
        </Box>
      )}
    </ChartTooltipCard>
  );
};

const TrafficChart = ({ metricKey }) => {
  const { data, meta, isLoading, isError, refetch } = useWebTimeseries();
  const compare = Boolean(meta?.previous);

  const points = useMemo(
    () =>
      (data?.points || []).map((point, index) => {
        const previous = data.previousPoints?.[index];
        return {
          ...point,
          value: point[metricKey],
          previous: previous ? previous[metricKey] : null,
          previousDate: previous?.date,
        };
      }),
    [data, metricKey]
  );
  const conversionsConfigured = (data?.points || []).some(point => point.conversions != null);

  if (isLoading) return <WidgetLoading height={`${CHART_HEIGHT}px`} />;
  if (isError && !data)
    return <WidgetState state="error" onRetry={refetch} minHeight={CHART_HEIGHT} />;

  const interval = data?.interval;

  return (
    <Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1.5}
        sx={{ mb: 1 }}
      >
        <Typography variant="body2" fontWeight={600} color="text.secondary" noWrap>
          {WEB_METRICS[metricKey].label}
        </Typography>
        <IntervalSelect />
      </Stack>
      <TrendChart
        data={points}
        valueType={WEB_METRICS[metricKey].format}
        segments={metricKey === 'visitors' ? VISITOR_SEGMENTS : []}
        barLayout="grouped"
        showPrevious={compare}
        height={CHART_HEIGHT}
        xFormatter={value => formatBucket(value, interval)}
        renderTooltip={point => (
          <ChartTooltip
            point={point}
            metricKey={metricKey}
            interval={interval}
            compare={compare}
            conversionsConfigured={conversionsConfigured}
          />
        )}
      />
    </Box>
  );
};

const IntervalSelect = () => {
  const { meta } = useWebTimeseries();
  const setInterval = useWebAnalyticsStore(state => state.setInterval);
  const allowed = meta?.allowedIntervals || [];
  if (allowed.length < 2) return null;
  return (
    <TextField
      select
      size="small"
      value={meta.interval}
      onChange={event => setInterval(event.target.value)}
      inputProps={{ 'aria-label': 'Chart interval' }}
      sx={{
        minWidth: 100,
        bgcolor: 'background.paper',
        '& .MuiSelect-select': {
          py: 0.75,
          fontSize: '0.8125rem',
        },
      }}
    >
      {INTERVAL_OPTIONS.filter(option => allowed.includes(option.value)).map(option => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
};

const TrafficOverview = () => {
  const { chartMetric, setChartMetric } = useWebAnalyticsStore(
    useShallow(state => ({ chartMetric: state.chartMetric, setChartMetric: state.setChartMetric }))
  );
  const summary = useWebSummary();
  const metrics = useMemo(() => {
    const byKey = new Map((summary.data?.metrics || []).map(metric => [metric.key, metric]));
    return KPI_METRICS.map(key => byKey.get(key) || { key, value: null, change: null });
  }, [summary.data]);
  const metricKey = KPI_METRICS.includes(chartMetric) ? chartMetric : 'visitors';

  return (
    <Box
      component="section"
      aria-label="Traffic overview"
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: { xs: 1.5, md: 2 },
        mb: 2.5,
      }}
    >
      <Box
        sx={{
          mb: 2,
          display: 'grid',
          gap: 0.5,
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(auto-fit, minmax(128px, 1fr))',
          },
          alignItems: 'stretch',
        }}
      >
        <Box sx={{ borderRight: { sm: '1px solid' }, borderColor: { sm: 'divider' } }}>
          <LiveTile />
        </Box>
        {summary.isLoading ? (
          <Box sx={{ gridColumn: '2 / -1' }}>
            <WidgetLoading height="88px" />
          </Box>
        ) : (
          metrics.map(metric => (
            <MetricTab
              key={metric.key}
              metric={metric}
              selected={metric.key === metricKey}
              onSelect={setChartMetric}
              hint={
                CONVERSION_METRICS.includes(metric.key) &&
                summary.data &&
                !summary.data.conversionsConfigured
                  ? NOT_SET_UP_HINT
                  : null
              }
            />
          ))
        )}
      </Box>
      <TrafficChart metricKey={metricKey} />
    </Box>
  );
};

export default memo(TrafficOverview);
