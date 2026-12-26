import {responsiveTable} from './responsiveTable';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import {
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

// ─── Formatters ───────────────────────────────────────────────────────────────

export const formatNumber = (value) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat().format(num);
};

export const formatPercent = (value, digits = 1) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0%';
  return `${num.toFixed(digits)}%`;
};

export const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds ?? 0)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

// ─── Table Styles ─────────────────────────────────────────────────────────────

export const tableHeadRowSx = {
  '& th': {
    fontWeight: 500,
    fontSize: 12,
    color: 'text.secondary',
    borderBottom: 1,
    borderColor: 'divider',
    whiteSpace: 'nowrap',
  },
};

export const tableBodyRowSx = {
  '&:hover': { bgcolor: 'action.hover' },
  '& td': { borderBottom: 1, borderColor: 'divider', fontSize: 13 },
};

// ─── Cards & States ───────────────────────────────────────────────────────────

export const WidgetCard = ({ title, subtitle, action, children, sx = {} }) => (
  <Card
    elevation={0}
    sx={{
      border: 1,
      borderColor: 'divider',
      borderRadius: 1,
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      ...sx,
    }}
  >
    {(title || subtitle || action) && (
      <Box
        sx={{
          px: 2.5,
          pt: 2,
          pb: 1,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {title && (
            <Typography variant="body2" fontWeight={500} noWrap>
              {title}
            </Typography>
          )}
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
      </Box>
    )}
    <CardContent sx={{ flex: 1, pt: 1, '&:last-child': { pb: 2 } }}>{children}</CardContent>
  </Card>
);

export const WidgetLoading = ({ height = 120 }) => <NdeCommonLoader height={height} />;

export const WidgetState = ({
  state = 'empty',
  title,
  message,
  description,
  action,
  onRetry,
  minHeight = 160,
}) => {
  const isLoading = state === 'loading';
  const isError = state === 'error';
  return (
    <Box
      sx={{
        minHeight,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 1,
        py: 3,
        px: 2,
      }}
    >
      {isLoading ? (
        <NdeCommonLoader height="auto" />
      ) : (
        <>
          <Typography variant="body2" fontWeight={500} color={isError ? 'error.main' : 'text.primary'}>
            {title || (isError ? 'Could not load data' : 'No data yet')}
          </Typography>
          <Typography variant="caption" color="text.secondary" maxWidth={360}>
            {message || description ||
              (isError
                ? 'Please check your connection and try again.'
                : 'Try another date range or adjust your filters.')}
          </Typography>
          {action}
          {isError && onRetry && (
            <Button size="small" variant="outlined" onClick={onRetry} sx={{ mt: 1 }}>
              Retry
            </Button>
          )}
        </>
      )}
    </Box>
  );
};

// ─── Indicators & Tooltips ────────────────────────────────────────────────────

export const ChangeIndicator = ({ value, goodWhen = 'up', suffix = '%' }) => {
  const num = Number(value);
  if (value == null || !Number.isFinite(num)) return null;
  if (num === 0) return <Typography variant="caption">No change</Typography>;
  const positive = num > 0;
  const isGood = goodWhen === 'down' ? !positive : positive;
  const color = isGood ? 'success.main' : 'error.main';
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', color, fontSize: 12, fontWeight: 500 }}>
      {positive ? <ArrowDropUpIcon fontSize="small" /> : <ArrowDropDownIcon fontSize="small" />}
      {Math.abs(num).toFixed(1)}
      {suffix}
    </Box>
  );
};

export const ChartTooltipCard = ({ title, children }) => (
  <Box
    sx={{
      bgcolor: 'background.paper',
      border: 1,
      borderColor: 'divider',
      borderRadius: 1,
      boxShadow: 3,
      p: 1.25,
      minWidth: 160,
    }}
  >
    {title && (
      <Typography variant="caption" fontWeight={500} display="block" mb={0.5}>
        {title}
      </Typography>
    )}
    {children}
  </Box>
);

export const ChartTooltipRow = ({ label, value, color }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      {color && (
        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      )}
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
    <Typography variant="caption" fontWeight={500}>
      {value}
    </Typography>
  </Box>
);

// ─── Controls & Tables ────────────────────────────────────────────────────────

export const HeaderLabel = ({ children, icon }) => (
  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
    {icon}
    <Typography variant="body2" fontWeight={500}>
      {children}
    </Typography>
  </Box>
);

export const FilterSelect = ({ label, value, onChange, options = [], size = 'small', sx = {} }) => (
  <FormControl size={size} sx={{ minWidth: 140, ...sx }}>
    {label && <InputLabel>{label}</InputLabel>}
    <Select value={value ?? ''} label={label} onChange={(e) => onChange(e.target.value)}>
      {options.map((opt) => (
        <MenuItem key={opt.value} value={opt.value}>
          {opt.label}
        </MenuItem>
      ))}
    </Select>
  </FormControl>
);

export const DataTable = ({ columns = [], rows = [], rowKey, onRowClick, emptyMessage }) => (
  <TableContainer>
    <Table size="small" sx={responsiveTable(columns.map((col,i)=>i && typeof col.label==='string'?col.label:''),'md')}>
      <TableHead>
        <TableRow sx={tableHeadRowSx}>
          {columns.map((col) => (
            <TableCell key={col.key} align={col.align || 'left'}>
              {col.label}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {!rows.length ? (
          <TableRow>
            <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
              <Typography variant="caption" color="text.secondary">
                {emptyMessage || 'No records found'}
              </Typography>
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row, idx) => (
            <TableRow
              key={rowKey ? rowKey(row, idx) : row.id || idx}
              sx={{ ...tableBodyRowSx, ...(onRowClick ? { cursor: 'pointer' } : {}) }}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align || 'left'}>
                  {col.render ? col.render(row) : row[col.key]}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  </TableContainer>
);

export const TablePager = ({ page = 1, pageSize = 10, total = 0, onPageChange }) => {
  const count = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, pt: 1.5 }}>
      <Typography variant="caption" color="text.secondary">
        Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of{' '}
        {formatNumber(total)}
      </Typography>
      <Pagination
        size="small"
        page={page}
        siblingCount={0}
        count={count}
        onChange={(_e, next) => onPageChange(next)}
      />
    </Box>
  );
};

// Lightweight SVG trend chart for timeseries KPI visualization (no heavy chart dep needed).
export const TrendChart = ({ data = [], xKey = 'date', yKey = 'value', color = '#2563eb', height = 220 }) => {
  if (!data.length) return <WidgetState state="empty" minHeight={height} />;
  const values = data.map((d) => Number(d[yKey] ?? 0));
  const max = Math.max(1, ...values);
  const w = 640;
  const h = height;
  const pad = 16;
  const stepX = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
  const points = data
    .map((d, i) => {
      const x = pad + i * stepX;
      const y = h - pad - ((Number(d[yKey] ?? 0) / max) * (h - pad * 2));
      return `${x},${y}`;
    })
    .join(' ');
  const areaPoints = `${pad},${h - pad} ${points} ${pad + (data.length - 1) * stepX},${h - pad}`;

  return (
    <Box sx={{ width: '100%', height, pb: 2 }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }} width="100%" height="100%" preserveAspectRatio="none">
        <polygon points={areaPoints} fill={color} fillOpacity="0.1" />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: -0.5 }}>
        <Typography variant="caption" color="text.secondary">
          {data[0]?.[xKey]}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {data[data.length - 1]?.[xKey]}
        </Typography>
      </Box>
    </Box>
  );
};
