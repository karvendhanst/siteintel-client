import { memo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { formatWebMetric } from '../format';
import DimensionLabel from './DimensionLabel';
import { placeParents } from '../places';

const BreakdownRowTooltip = ({ dimension, row }) => (
  <Box sx={{ minWidth: 200, maxWidth: 320 }}>
    <Box sx={{ mb: 1 }}>
      <DimensionLabel
        dimension={dimension}
        value={row.value}
        code={row.code}
        fontWeight={700}
        parents={placeParents(dimension, row)}
        showFullValue={false}
      />
    </Box>
    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={3}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: 'primary.main' }} />
        <Typography variant="body2">Visitors</Typography>
      </Stack>
      <Typography variant="body2" fontWeight={600} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatWebMetric('visitors', row.visitors)}
      </Typography>
    </Stack>
  </Box>
);

export default memo(BreakdownRowTooltip);
