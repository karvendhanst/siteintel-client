import { Box, CircularProgress, Typography } from '@mui/material';
import { scoreColor } from '../utils/format.js';

export default function ScoreGauge({ score, size = 76, thickness = 4.5, label, variant = 'h6' }) {
  const numeric = typeof score === 'number' ? Math.max(0, Math.min(100, Math.round(score))) : null;
  const color = scoreColor(numeric);

  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
      <Box
        sx={{
          position: 'relative',
          width: size,
          height: size,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress
          variant="determinate"
          value={100}
          size={size}
          thickness={thickness}
          sx={{ color: 'action.hover', position: 'absolute' }}
        />
        <CircularProgress
          variant="determinate"
          value={numeric ?? 0}
          size={size}
          thickness={thickness}
          sx={{
            color,
            position: 'absolute',
            '& .MuiCircularProgress-circle': { strokeLinecap: 'round' },
          }}
        />
        <Typography
          variant={variant}
          fontWeight={500}
          color={color}
          sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}
        >
          {numeric ?? '—'}
        </Typography>
      </Box>
      {label && (
        <Typography variant="body2" color="text.secondary" fontWeight={500} textAlign="center">
          {label}
        </Typography>
      )}
    </Box>
  );
}
