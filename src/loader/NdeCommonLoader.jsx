import { Box, CircularProgress, Typography } from '@mui/material';

const NdeCommonLoader = ({
  height = '240px',
  minHeight = '200px',
  title = 'Loading…',
  'aria-label': ariaLabel = 'Loading',
}) => (
  <Box
    role="status"
    aria-label={ariaLabel}
    sx={{
      height,
      minHeight,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.5,
    }}
  >
    <CircularProgress size={32} />
    {title && (
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
    )}
  </Box>
);

export default NdeCommonLoader;
