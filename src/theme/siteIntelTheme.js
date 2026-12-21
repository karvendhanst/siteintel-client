import { createTheme } from '@mui/material/styles';

export const BRAND_COLORS = {
  primary: '#0F172A',
  accent: '#3B82F6',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
};

export const siteIntelTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: BRAND_COLORS.accent,
      dark: '#2563EB',
      light: '#60A5FA',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: BRAND_COLORS.primary,
      contrastText: '#FFFFFF',
    },
    success: {
      main: BRAND_COLORS.success,
      contrastText: '#FFFFFF',
    },
    warning: {
      main: BRAND_COLORS.warning,
      contrastText: '#FFFFFF',
    },
    error: {
      main: BRAND_COLORS.error,
      contrastText: '#FFFFFF',
    },
    background: {
      default: BRAND_COLORS.background,
      paper: BRAND_COLORS.surface,
    },
    text: {
      primary: BRAND_COLORS.textPrimary,
      secondary: BRAND_COLORS.textSecondary,
    },
    divider: BRAND_COLORS.border,
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: '"Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h4: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: BRAND_COLORS.textPrimary },
    h5: { fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.015em', color: BRAND_COLORS.textPrimary },
    h6: { fontSize: '1rem', fontWeight: 600, letterSpacing: '-0.01em', color: BRAND_COLORS.textPrimary },
    subtitle1: { fontSize: '0.9375rem', fontWeight: 600 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 600 },
    body1: { fontSize: '0.875rem', color: BRAND_COLORS.textPrimary },
    body2: { fontSize: '0.8125rem', color: BRAND_COLORS.textSecondary },
    caption: { fontSize: '0.75rem', color: BRAND_COLORS.textSecondary },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.8125rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: BRAND_COLORS.background,
          color: BRAND_COLORS.textPrimary,
          WebkitFontSmoothing: 'antialiased',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 6,
          paddingLeft: 14,
          paddingRight: 14,
        },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: {
          borderRadius: 8,
          borderColor: BRAND_COLORS.border,
          backgroundColor: BRAND_COLORS.surface,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: BRAND_COLORS.border },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 6 },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          color: BRAND_COLORS.textSecondary,
          backgroundColor: '#F8FAFC',
          borderBottomColor: BRAND_COLORS.border,
        },
        body: {
          borderBottomColor: BRAND_COLORS.border,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          backgroundColor: BRAND_COLORS.surface,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: BRAND_COLORS.border },
        },
      },
    },
  },
});

export default siteIntelTheme;
