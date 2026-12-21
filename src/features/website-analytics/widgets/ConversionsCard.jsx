import { memo, useState } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import {
  ChangeIndicator,
  DataTable,
  TablePager,
  WidgetCard,
  WidgetLoading,
  WidgetState,
  formatNumber,
  formatPercent,
} from '../../../components';
import { CONVERSION_TABS } from '../constants';
import { useWebConversionBreakdown } from '../hooks/useWebAnalytics';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';

const PAGE_SIZE = 10;

const TabButton = ({ active, label, onClick }) => (
  <ButtonBase
    onClick={onClick}
    aria-pressed={active}
    sx={{
      px: 0.5,
      py: 0.25,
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

const valueColumn = label => ({
  key: 'value',
  label,
  render: row => (
    <Typography variant="body2" fontWeight={500} noWrap title={String(row.value ?? '')}>
      {row.value ?? '(none)'}
    </Typography>
  ),
});

const rateColumn = {
  key: 'conversionRate',
  label: 'Conv. rate',
  align: 'right',
  width: 110,
  render: row => formatPercent(row.conversionRate, 2),
};

const columnsFor = (dimension, label, compare) =>
  dimension === 'event'
    ? [
        valueColumn('Conversion event'),
        {
          key: 'conversions',
          label: 'Conversions',
          align: 'right',
          width: 120,
          render: row => formatNumber(row.conversions),
        },
        {
          key: 'convertingSessions',
          label: 'Converting visits',
          align: 'right',
          width: 140,
          hideBelow: 'sm',
          render: row => formatNumber(row.convertingSessions),
        },
        rateColumn,
        ...(compare
          ? [
              {
                key: 'change',
                label: 'Change',
                align: 'right',
                width: 100,
                hideBelow: 'md',
                render: row => <ChangeIndicator value={row.change} />,
              },
            ]
          : []),
      ]
    : [
        valueColumn(label),
        {
          key: 'visits',
          label: 'Visits',
          align: 'right',
          width: 100,
          hideBelow: 'sm',
          render: row => formatNumber(row.visits),
        },
        {
          key: 'conversions',
          label: 'Conversions',
          align: 'right',
          width: 120,
          render: row => formatNumber(row.conversions),
        },
        rateColumn,
      ];

const ConversionsCard = () => {
  const [dimension, setDimension] = useState(CONVERSION_TABS[0].dimension);
  const [page, setPage] = useState(1);
  const openEventsDrawer = useWebAnalyticsStore(state => state.openEventsDrawer);
  const { canCreate, canUpdate, canDelete } = useAnalyticsPermission('website_analytics');
  const canManageEvents = canCreate || canUpdate || canDelete;
  const query = useWebConversionBreakdown(dimension, { page, limit: PAGE_SIZE });
  const tab = CONVERSION_TABS.find(item => item.dimension === dimension);
  const data = query.data;
  const compare = Boolean(query.meta?.previous);

  let body;
  if (query.isLoading) body = <WidgetLoading height="240px" />;
  else if (query.isError && !data)
    body = <WidgetState state="error" onRetry={query.refetch} minHeight={100} />;
  else if (!data?.configured)
    body = (
      <WidgetState
        state="empty"
        title="No conversions set up"
        description="Mark an event as a conversion, or create one from a page view such as your thank-you page."
        minHeight={100}
        action={
          canManageEvents && (
            <Button size="small" variant="outlined" onClick={() => openEventsDrawer('conversions')}>
              Set up conversions
            </Button>
          )
        }
      />
    );
  else if (!data.rows.length)
    body = (
      <WidgetState
        state="empty"
        title="No conversions in this period"
        description="Try a longer date range or check your conversion events."
        minHeight={100}
      />
    );
  else
    body = (
      <>
        <DataTable
          columns={columnsFor(dimension, tab?.label, compare)}
          rows={data.rows}
          rowKey={row => String(row.value)}
          ariaLabel={`Conversions by ${tab?.label}`}
          fit
        />
        {data.total > PAGE_SIZE && (
          <TablePager page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
        )}
      </>
    );

  return (
    <WidgetCard
      title="Conversions"
      info="Conversions count events marked as conversions while they were marked. Conversion rate = visits with a conversion ÷ all visits."
      action={
        data?.configured && canManageEvents && (
          <Button size="small" onClick={() => openEventsDrawer('conversions')}>
            Manage
          </Button>
        )
      }
      sx={{ mb: 2.5 }}
    >
      {data?.configured && <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
        {CONVERSION_TABS.map(item => (
          <TabButton
            key={item.dimension}
            label={item.label}
            active={item.dimension === dimension}
            onClick={() => {
              setDimension(item.dimension);
              setPage(1);
            }}
          />
        ))}
      </Stack>}
      <Box sx={{ opacity: query.isFetching && !query.isLoading ? 0.6 : 1 }}>{body}</Box>
    </WidgetCard>
  );
};

export default memo(ConversionsCard);
