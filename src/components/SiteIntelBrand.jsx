import { Box, useTheme } from '@mui/material';
import lightLogo from '../assets/siteintel-logo.svg';
import darkLogo from '../assets/siteintel-logo-dark.svg';

export default function SiteIntelBrand() {
  const { palette } = useTheme();
  return (
    <Box
      component="img"
      src={palette.mode === 'dark' ? darkLogo : lightLogo}
      alt="SiteIntel"
      width={254}
      height={64}
      sx={{ display: 'block', width: 132, maxWidth: '100%', minWidth: 0, height: 'auto' }}
    />
  );
}
