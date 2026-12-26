import { responsiveTable } from '../../../components/responsiveTable';
import { memo, useDeferredValue, useState } from 'react';
import {
  Box,
  ButtonBase,
  Dialog,
  IconButton,
  MenuItem,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { toast } from 'sonner';
import {
  HeaderLabel,
  TablePager,
  WidgetLoading,
  WidgetState,
  tableBodyRowSx,
  tableHeadRowSx,
} from '../../../components';
import { DIMENSION_GROUPS, WEB_DIMENSIONS, WEB_METRICS } from '../constants';
import { formatWebMetric } from '../format';
import { webAnalyticsApi } from '../api/webAnalyticsApi';
import { useWebBreakdownPage, useWebPageLink, useWebParams } from '../hooks/useWebAnalytics';
import useWebFilters from '../hooks/useWebFilters';
import usePagination from '../hooks/usePagination';
import DimensionLabel from '../components/DimensionLabel';
import { breakdownRowKey, placeParents } from '../places';

const DEFAULT_METRICS = ['visitors', 'visits', 'views', 'bounceRate', 'visitDuration'];
const DEFAULT_ROWS_PER_PAGE = 25;

const DimensionNav = ({ active, onSelect }) => (
  <Box
    component="nav"
    aria-label="Dimensions"
    sx={{ width: { md: 220 }, flexShrink: 0, overflowY: 'auto', pr: { md: 2 } }}
  >
    {DIMENSION_GROUPS.map(group => (
      <Box key={group} sx={{ mb: 2 }}>
        <Typography variant="body2" fontWeight={500} sx={{ px: 1, mb: 0.5 }}>
          {group}
        </Typography>
        {Object.entries(WEB_DIMENSIONS)
          .filter(([, dimension]) => dimension.group === group)
          .map(([key, dimension]) => (
            <ButtonBase
              key={key}
              onClick={() => onSelect(key)}
              aria-current={key === active ? 'page' : undefined}
              sx={{
                display: 'flex',
                width: '100%',
                justifyContent: 'flex-start',
                px: 1,
                py: 0.6,
                borderRadius: 1,
                typography: 'body2',
                color: key === active ? 'text.primary' : 'text.secondary',
                fontWeight: key === active ? 500 : 400,
                bgcolor: key === active ? 'action.selected' : 'transparent',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              {dimension.label}
            </ButtonBase>
          ))}
      </Box>
    ))}
  </Box>
);

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const DetailsTable = ({ csvExport, dimension, onPick }) => {
  const compact = useMediaQuery(theme=>theme.breakpoints.down('lg'));
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ key: 'visitors', order: 'desc' });
  const deferredSearch = useDeferredValue(search.trim());
  const baseParams = useWebParams();
  const pageLink = useWebPageLink();
  // A new search or sort starts again from the first page.
  const pagination = usePagination({
    pageSize: DEFAULT_ROWS_PER_PAGE,
    resetKey: `${deferredSearch}|${sort.key}|${sort.order}`,
  });

  const query = useWebBreakdownPage(dimension, {
    search: deferredSearch || undefined,
    sort: sort.key,
    order: sort.order,
    page: pagination.page,
    pageSize: pagination.pageSize,
  });
  const rows = query.data?.rows || [];
  const total = query.data?.total || 0;
  const metrics = query.data?.metrics || DEFAULT_METRICS;

  const toggleSort = key =>
    setSort(current => ({
      key,
      order: current.key === key && current.order === 'desc' ? 'asc' : 'desc',
    }));

  const exportCsv = async () => {
    try {
      const blob = await webAnalyticsApi.exportBreakdown({
        ...baseParams,
        dimension,
        search: deferredSearch || undefined,
        sort: sort.key,
        order: sort.order,
      });
      downloadBlob(blob, `${dimension}.csv`);
    } catch {
      toast.error('Could not export this table. Try again.');
    }
  };

  return (
    <Stack sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <TextField
          size="small"
          placeholder={`Search ${WEB_DIMENSIONS[dimension].label.toLowerCase()}`}
          value={search}
          onChange={event => setSearch(event.target.value)}
          sx={{ flex: 1, maxWidth: 420 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          inputProps={{ 'aria-label': 'Search rows' }}
        />
        {!compact && <Box sx={{ flex: 1 }} />}
        {csvExport && <Tooltip title="Download CSV">
          <IconButton onClick={exportCsv} aria-label="Download CSV">
            <FileDownloadOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>}
      </Stack>

      {compact && <TextField select size="small" label="Sort by" sx={{mb:1.5}}
        value={sort.key+':'+sort.order} onChange={event=>{
          const [key,order]=event.target.value.split(':');
          setSort({key,order});
        }}>
        {metrics.flatMap(key=>['desc','asc'].map(order=>
          <MenuItem key={key+order} value={key+':'+order}>{WEB_METRICS[key].label} · {order==='asc'?'Lowest first':'Highest first'}</MenuItem>
        ))}
      </TextField>}
      <Box sx={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {query.isLoading ? (
          <WidgetLoading height="360px" />
        ) : query.isError && !rows.length ? (
          <WidgetState state="error" onRetry={query.refetch} />
        ) : !rows.length ? (
          <WidgetState state="empty" description="No rows match this search." />
        ) : (
          <Table
            size="small"
            stickyHeader={!compact}
            sx={responsiveTable(["",...metrics.map(key=>WEB_METRICS[key].label)],"lg")}
            aria-label={`${WEB_DIMENSIONS[dimension].label} details`}
          >
            {!compact && <TableHead>
              <TableRow sx={tableHeadRowSx}>
                <TableCell>
                  <HeaderLabel>{WEB_DIMENSIONS[dimension].label}</HeaderLabel>
                </TableCell>
                {metrics.map(key => (
                  <TableCell
                    key={key}
                    align="right"
                    sortDirection={sort.key === key ? sort.order : false}
                  >
                    <TableSortLabel
                      active={sort.key === key}
                      direction={sort.key === key ? sort.order : 'desc'}
                      onClick={() => toggleSort(key)}
                    >
                      <HeaderLabel>{WEB_METRICS[key].label}</HeaderLabel>
                    </TableSortLabel>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>}
            <TableBody>
              {rows.map(row => (
                <TableRow
                  key={breakdownRowKey(row)}
                  hover
                  className="dimension-row"
                  onClick={() => onPick(row.value)}
                  sx={{ ...tableBodyRowSx, cursor: 'pointer' }}
                >
                  <TableCell sx={{ maxWidth: 420 }}>
                    <DimensionLabel
                      dimension={dimension}
                      value={row.value}
                      code={row.code}
                      href={pageLink(dimension, row.value)}
                      parents={placeParents(dimension, row)}
                    />
                  </TableCell>
                  {metrics.map(key => (
                    <TableCell key={key} align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {formatWebMetric(key, row[key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>

      <TablePager
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={total}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />
    </Stack>
  );
};

const DetailsDialog = ({ csvExport = true, dimension, onClose, onDimensionChange }) => {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
  const { addFilter } = useWebFilters();

  const pick = value => {
    addFilter({ dimension, operator: 'is', value });
    onClose();
  };

  return (
    <Dialog
      open={Boolean(dimension)}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
      PaperProps={{ sx: { height: { md: '85vh' }, borderRadius: { md: 1 } } }}
    >
      {dimension && (
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ height: '100%', p: { xs: 1.5, md: 2.5 }, gap: 1 }}>
          {!fullScreen && <DimensionNav active={dimension} onSelect={onDimensionChange} />}
          <Stack sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            <Stack direction="row" justifyContent="flex-end" sx={{ mb: 0.5 }}>
              {fullScreen && (
                <TextField select size="small" fullWidth value={dimension}
                  inputProps={{ 'aria-label': 'Dimension' }} onChange={e => onDimensionChange(e.target.value)}>
                  {Object.entries(WEB_DIMENSIONS).map(([key, item]) =>
                    <MenuItem key={key} value={key}>{item.label}</MenuItem>
                  )}
                </TextField>
              )}
              <IconButton onClick={onClose} aria-label="Close details" size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
            <DetailsTable csvExport={csvExport} key={dimension} dimension={dimension} onPick={pick} />
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
};

export default memo(DetailsDialog);
