import { Suspense, lazy, memo, useMemo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { WidgetLoading, WidgetState } from '../../../components';
import BreakdownRowTooltip from '../components/BreakdownRowTooltip';
import { countryCodeOf } from '../places';
import { useWebBreakdown } from '../hooks/useWebAnalytics';
import useWebFilters from '../hooks/useWebFilters';

const WorldMap = lazy(() => import('../../../components/map/WorldMap'));

const MAP_MIN_HEIGHT = 360;
const COUNTRY_LIMIT = 100;

let regionNames;
const regionName = country => {
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(country.code) || country.name;
  } catch {
    return country.name;
  }
};

const MapBody = () => {
  const { data, isLoading, isError, refetch } = useWebBreakdown('country', {
    limit: COUNTRY_LIMIT,
  });
  const { filters, addFilter, removeFilter } = useWebFilters();

  const rowsByCode = useMemo(
    () => new Map((data?.rows || []).filter(row => row.code).map(row => [row.code, row])),
    [data]
  );
  const values = useMemo(
    () => new Map([...rowsByCode].map(([code, row]) => [code, row.visitors])),
    [rowsByCode]
  );

  const countryFilter = filters.find(
    filter => filter.dimension === 'country' && filter.operator === 'is'
  );
  const selectedCode = countryFilter
    ? [...rowsByCode.values()].find(row => row.value === countryFilter.value)?.code ||
      countryCodeOf(countryFilter.value)
    : null;

  const nameOf = country => rowsByCode.get(country.code)?.value || regionName(country);

  if (isLoading) return <WidgetLoading height={`${MAP_MIN_HEIGHT}px`} />;
  if (isError && !data) {
    return <WidgetState state="error" onRetry={refetch} minHeight={MAP_MIN_HEIGHT} />;
  }

  const select = country => {
    if (country.code === selectedCode) removeFilter('country');
    else addFilter({ dimension: 'country', operator: 'is', value: nameOf(country) });
  };

  return (
    <Suspense fallback={<WidgetLoading height={`${MAP_MIN_HEIGHT}px`} />}>
      <WorldMap
        values={values}
        selectedCode={selectedCode}
        onSelect={select}
        label="World map of visitors by country"
        renderTooltip={country => (
          <BreakdownRowTooltip
            dimension="country"
            row={
              rowsByCode.get(country.code) || {
                value: nameOf(country),
                code: country.code,
                visitors: 0,
              }
            }
          />
        )}
      />
    </Suspense>
  );
};

const MapCard = () => (
  <Box
    component="section"
    aria-label="Map"
    sx={{
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      bgcolor: 'background.paper',
      p: { xs: 1.5, md: 2 },
      minWidth: 0,
    }}
  >
    <Stack direction="row" alignItems="baseline" spacing={1.25} sx={{ mb: 1.5 }}>
      <Typography variant="body2" fontWeight={600}>
        Map
      </Typography>
      <Typography variant="small" color="text.secondary">
        Visitors by country · click a country to filter
      </Typography>
    </Stack>
    <MapBody />
  </Box>
);

export default memo(MapCard);
