import { useEffect, useState } from 'react';
import { Box } from '@mui/material';

export default function NdeCommonLoader({
  height = 180, minHeight, immediate = false,
  title = 'Loading', 'aria-label': label,
}) {
  const [visible, setVisible] = useState(immediate);
  useEffect(() => {
    if (immediate) return;
    const timer = setTimeout(() => setVisible(true), 250);
    return () => clearTimeout(timer);
  }, [immediate]);
  return (
    <Box component="span" role="status" aria-label={label || title}
      sx={{ height, minHeight, display: 'grid', placeItems: 'center', lineHeight: 0 }}>
      {visible && (
        <span className="analytics-loader" aria-hidden="true">
          <span /><span /><span />
        </span>
      )}
    </Box>
  );
}
