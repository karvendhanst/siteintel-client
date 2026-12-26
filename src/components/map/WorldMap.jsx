import {demoMode} from '../../demoMode';
import { Box, LinearProgress, Stack, Tooltip, Typography } from '@mui/material';
import ReactCountryFlag from 'react-country-flag';

let regionNames;
const getCountryName = (code) => {
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
};

const WorldMap = ({
  values = new Map(),
  selectedCode = null,
  onSelect,
  label = 'Visitors by country',
  renderTooltip,
}) => {
  const entries = [...values.entries()].sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0));
  const max = Math.max(1, ...entries.map(([, v]) => Number(v || 0)));

  if (!entries.length) {
    return (
      <Box
        role="region"
        aria-label={label}
        sx={{
          minHeight: 300,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'text.secondary',
        }}
      >
        <Typography variant="body2">No country visitor data yet.</Typography>
      </Box>
    );
  }

  return (
    <Box role="region" aria-label={label} sx={{ minHeight: 300, maxHeight: 360, overflowY: 'auto' }}>
      <Stack spacing={1.25}>
        {entries.map(([code, visitors]) => {
          const name = getCountryName(code);
          const count = Number(visitors || 0);
          const isSelected = selectedCode === code;
          const country = { code, name };
          const rowContent = (
            <Box
              key={code}
              onClick={() => onSelect?.(country)}
              sx={{
                p: 1,
                borderRadius: 1,
                border: '1px solid',
                borderColor: isSelected ? 'primary.main' : 'divider',
                bgcolor: isSelected ? 'action.selected' : 'transparent',
                cursor: 'pointer',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" mb={0.5}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <ReactCountryFlag countryCode={code} svg={!demoMode} style={{ width: 18, height: 14 }} />
                  <Typography variant="body2" fontWeight={isSelected ? 500 : 400}>
                    {name}
                  </Typography>
                </Stack>
                <Typography variant="body2" fontWeight={500}>
                  {new Intl.NumberFormat().format(count)}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={Math.max(2, (count / max) * 100)}
                sx={{ height: 6, borderRadius: 1 }}
              />
            </Box>
          );

          return renderTooltip ? (
            <Tooltip key={code} title={renderTooltip(country)} placement="top" arrow>
              {rowContent}
            </Tooltip>
          ) : (
            rowContent
          );
        })}
      </Stack>
    </Box>
  );
};

export default WorldMap;
