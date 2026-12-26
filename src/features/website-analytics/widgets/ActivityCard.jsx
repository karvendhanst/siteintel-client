import {responsiveTable} from '../../../components/responsiveTable';
import { memo, useState } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import {
  Box,
  ButtonBase,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip as MuiTooltip,
  Typography,
} from '@mui/material';
import {
  HeaderLabel,
  TablePager,
  WidgetLoading,
  WidgetState,
  formatNumber,
  tableBodyRowSx,
  tableHeadRowSx,
} from '../../../components';
import { CountryFlag } from '../components/DimensionLabel';
import { useWebBotTraffic, useWebCtaClicks, useWebVisitors } from '../hooks/useWebAnalytics';
import usePagination from '../hooks/usePagination';

dayjs.extend(relativeTime);

const PANEL_HEIGHT = 420;
const ACTIVITY_PAGE_SIZES = [10, 25, 50];
const TABS = [
  { id: 'visitors', label: 'Visitors' },
  { id: 'cta', label: 'CTA clicks' },
  { id: 'bots', label: 'Bot traffic' },
];

const PanelState = ({ query, empty, children }) => {
  if (query.isLoading) return <WidgetLoading height={`${PANEL_HEIGHT}px`} />;
  if (query.isError && !query.data) {
    return <WidgetState state="error" onRetry={query.refetch} minHeight={PANEL_HEIGHT} />;
  }
  if (empty) return <WidgetState title="No matching activity" minHeight={112} />;
  return children;
};

/* -------------------------------- Visitors -------------------------------- */

const visitorPlace = row =>
  [row.city, row.country].filter(Boolean).join(', ') || 'Unknown location';

const VisitorsPanel = () => {
  const pagination = usePagination();
  const query = useWebVisitors(pagination);
  const { data } = query;

  return (
    <PanelState query={query} empty={!data?.rows?.length}>
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={responsiveTable(["","Source","Visits","Last seen"],"md")} size="small" aria-label="Recent visitors">
          <TableHead>
            <TableRow sx={tableHeadRowSx}>
              <TableCell>
                <HeaderLabel>Visitor</HeaderLabel>
              </TableCell>
              <TableCell>
                <HeaderLabel>Acquisition source</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Visits</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Last seen</HeaderLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.rows.map(row => (
              <TableRow key={row.visitorKey} hover sx={tableBodyRowSx}>
                <TableCell sx={{ minWidth: 260 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Box minWidth={0}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <CountryFlag code={row.countryCode} size={14} />
                        <Typography variant="body2" fontWeight={500} noWrap>
                          {visitorPlace(row)}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="small"
                        color="text.secondary"
                        noWrap
                        component="p"
                        sx={{ mt: 0.5 }}
                      >
                        {[row.device, row.os, row.browser].filter(Boolean).join(' · ')}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={500}>
                    {row.channel}
                  </Typography>
                  {row.referrer !== 'Direct / None' && (
                    <Typography variant="small" color="text.secondary" component="p" noWrap>
                      {row.referrer}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">{formatNumber(row.visits)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                    justifyContent="flex-end"
                  >
                    {row.online && (
                      <MuiTooltip title="Online now">
                        <Box
                          sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }}
                        />
                      </MuiTooltip>
                    )}
                    <MuiTooltip title={dayjs(row.lastSeen).format('D MMM YYYY, HH:mm')}>
                      <Typography variant="body2" color="text.secondary">
                        {dayjs(row.lastSeen).fromNow()}
                      </Typography>
                    </MuiTooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <TablePager
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={data?.total}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
        pageSizeOptions={ACTIVITY_PAGE_SIZES}
      />
    </PanelState>
  );
};

/* ------------------------------- CTA clicks ------------------------------- */

const ctaRowKey = row =>
  [row.elementId, row.elementText, row.elementType, row.href, row.pagePath].join('|');

const CtaClicksPanel = () => {
  const pagination = usePagination();
  const query = useWebCtaClicks(pagination);
  const { data } = query;

  return (
    <PanelState query={query} empty={!data?.rows?.length}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {formatNumber(data?.totalClicks)} clicks on links and buttons. Click rate is unique clickers
        divided by unique visitors who viewed that page.
      </Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={responsiveTable(["","Page","Destination","Clicks","Users","Click rate"],"md")} size="small" aria-label="CTA clicks">
          <TableHead>
            <TableRow sx={tableHeadRowSx}>
              <TableCell>
                <HeaderLabel>Element</HeaderLabel>
              </TableCell>
              <TableCell>
                <HeaderLabel>Page</HeaderLabel>
              </TableCell>
              <TableCell>
                <HeaderLabel>Destination</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Clicks</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Users</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Click rate</HeaderLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.rows.map(row => (
              <TableRow key={ctaRowKey(row)} hover sx={tableBodyRowSx}>
                <TableCell sx={{ minWidth: 200, maxWidth: 320 }}>
                  <Typography variant="body2" fontWeight={500} noWrap title={row.elementText}>
                    {row.elementText}
                  </Typography>
                  <Typography variant="small" color="text.secondary" component="p">
                    {row.elementType}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 240 }}>
                  <Typography variant="body2" noWrap title={row.pagePath}>
                    {row.pagePath}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography
                    variant="body2"
                    color={row.href ? 'text.primary' : 'text.secondary'}
                    noWrap
                    title={row.href || undefined}
                  >
                    {row.href || 'No destination'}
                  </Typography>
                </TableCell>
                <TableCell align="right">{formatNumber(row.clicks)}</TableCell>
                <TableCell align="right">{formatNumber(row.users)}</TableCell>
                <TableCell align="right">
                  {row.clickRate == null ? 'Not available' : `${row.clickRate.toFixed(1)}%`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <TablePager
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={data?.total}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
        pageSizeOptions={ACTIVITY_PAGE_SIZES}
      />
    </PanelState>
  );
};

/* ------------------------------- Bot traffic ------------------------------ */

const ShareList = ({ title, rows }) => {
  const max = Math.max(...rows.map(row => row.visits), 1);
  return (
    <Box>
      <Typography variant="body2" fontWeight={500} sx={{ mb: 1 }}>
        {title}
      </Typography>
      {rows.map(row => (
        <Box key={row.value} sx={{ mb: 1 }}>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2" noWrap>
              {row.value}
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {formatNumber(row.visits)}
            </Typography>
          </Stack>
          <Box sx={{ height: 6, borderRadius: 1, bgcolor: 'action.hover', mt: 0.5 }}>
            <Box
              sx={{
                height: '100%',
                width: `${(row.visits / max) * 100}%`,
                borderRadius: 1,
                bgcolor: 'warning.main',
              }}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
};

const BotTrafficPanel = () => {
  const query = useWebBotTraffic();
  const { data } = query;
  return (
    <PanelState query={query} empty={false}>
      {!data?.flagged ? (
        <Box sx={{ minHeight: PANEL_HEIGHT, display: 'grid', placeItems: 'center' }}>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            No visits from datacenter, proxy, VPN or Tor networks in this period.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={2.5} sx={{ minHeight: PANEL_HEIGHT }}>
          <Typography variant="body2" color="text.secondary">
            {`${formatNumber(data.flagged)} of ${formatNumber(data.visits)} visits (${data.share}%) came from datacenter, proxy, VPN or Tor networks.`}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            }}
          >
            <ShareList title="Network type" rows={data.byType} />
            <ShareList title="Top networks" rows={data.byNetwork} />
          </Box>
        </Stack>
      )}
    </PanelState>
  );
};

/* ---------------------------------- Card ---------------------------------- */

const PANELS = { visitors: VisitorsPanel, cta: CtaClicksPanel, bots: BotTrafficPanel };

const ActivityCard = () => {
  const [active, setActive] = useState('visitors');
  const Panel = PANELS[active];

  return (
    <Box
      component="section"
      aria-label="Activity"
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: { xs: 1.5, md: 2 },
        mb: 2.5,
      }}
    >
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="tablist" sx={{ mb: 2 }}>
        {TABS.map(tab => (
          <ButtonBase
            key={tab.id}
            onClick={() => setActive(tab.id)}
            aria-pressed={tab.id === active}
            sx={{
              typography: 'body2',
              fontWeight: tab.id === active ? 500 : 400,
              color: tab.id === active ? 'text.primary' : 'text.secondary',
              px: 0.5,
              py: 0.25,
              borderRadius: 1,
            }}
          >
            {tab.label}
          </ButtonBase>
        ))}
      </Stack>
      <Panel />
    </Box>
  );
};

export default memo(ActivityCard);
