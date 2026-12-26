import { createElement } from 'react';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import { createTheme } from '@mui/material/styles';

const borderRadius = 4;

const light = {
  primary: '#263750',
  accent: '#365CA9',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#263750',
  textSecondary: '#52617A',
  border: '#E2E8F0',
  success: '#137548',
  warning: '#995400',
  error: '#BA434B',
};

const dark = {
  primary: '#BDC9DD',
  accent: '#95B4F1',
  background: '#151A23',
  surface: '#1E2531',
  textPrimary: '#DFE5F0',
  textSecondary: '#B2BED2',
  border: '#353F50',
  success: '#78C8A3',
  warning: '#E2B679',
  error: '#F0999F',
};

export function createSiteIntelTheme(mode) {
  const isDark = mode === 'dark';
  const colors = isDark ? dark : light;
  const contrastText = isDark ? dark.background : light.surface;
  const body1 = { fontSize: '0.78125rem', lineHeight: 1.5, fontWeight: 400, color: colors.textPrimary };
  const body2 = { fontSize: '0.75rem', lineHeight: 1.5, fontWeight: 400, color: colors.textSecondary };
  const title = { ...body1, fontWeight: 500 };
  return createTheme({
    palette: {
      mode,
      primary: {
        main: colors.accent,
        dark: isDark ? '#89A6DF' : '#38568F',
        light: isDark ? '#BBCDF1' : '#738DC8',
        contrastText,
      },
      secondary: {
        main: colors.primary,
        contrastText,
      },
      success: {
        main: colors.success,
        contrastText,
      },
      warning: {
        main: colors.warning,
        contrastText,
      },
      error: {
        main: colors.error,
        contrastText,
      },
      background: {
        default: colors.background,
        paper: colors.surface,
      },
      text: {
        primary: colors.textPrimary,
        secondary: colors.textSecondary,
      },
      divider: colors.border,
    },
    shape: {
      borderRadius,
    },
    typography: {
      fontSize: 12.5,
      fontFamily: '"Poppins", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontWeightBold: 500,
      h1: title,
      h2: title,
      h3: title,
      h4: title,
      h5: title,
      h6: title,
      subtitle1: body2,
      subtitle2: body2,
      body1,
      body2,
      caption: { fontSize: '0.75rem', color: colors.textSecondary },
      button: { textTransform: 'none', fontWeight: 500, fontSize: '0.75rem' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          'b, strong, th': { fontWeight: 500 },
          'button, input, textarea, select, pre, code, kbd, samp, svg text, [data-sonner-toaster]': {
            fontFamily: 'inherit',
          },
          '[data-sonner-toaster] [data-sonner-toast]': { borderRadius },
          '@media (max-width:1199px)': {
            '.MuiButton-root, .MuiTab-root': { minHeight: 40 },
            '.MuiIconButton-root': { minHeight: 40, minWidth: 40 },
            '.MuiStack-root, .MuiCard-root, .MuiGrid-root': { minWidth: 0 },
            '.MuiCardContent-root': { overflowWrap: 'anywhere' },
          },
          '@media (max-width:599px)': {
            '.MuiInputBase-input:not([readonly])': { fontSize: 16 },
            '.MuiCardContent-root': { padding: 12 },
            '.MuiTableContainer-root': { maxWidth: '100%' },
          },
          body: {
            backgroundColor: colors.background,
            color: colors.textPrimary,
            WebkitFontSmoothing: 'antialiased',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { '@media (max-width:599px)': {
            margin: 8, maxHeight: 'calc(100dvh - 16px)',
            '&.MuiDialog-paperFullWidth': { width: 'calc(100% - 16px)' },
            '&.MuiDialog-paperFullScreen': { margin: 0, width: '100%', maxHeight: '100dvh' },
          } },
        },
      },
      MuiDialogContent: { styleOverrides: { root: { '@media (max-width:599px)': { padding: 16 } } } },
      MuiDialogActions: { styleOverrides: { root: { flexWrap: 'wrap', rowGap: 6 } } },
      MuiTabs: { styleOverrides: {
        root: {
          '@media (max-width:1199px)': {
            '& .MuiTabs-flexContainer': {flexWrap:'wrap'},
            '& .MuiTabs-scrollButtons, & .MuiTabs-indicator': {display:'none'},
            '& .MuiTab-root': {minWidth:0,maxWidth:'100%',whiteSpace:'normal',overflowWrap:'anywhere'},
            '& .MuiTab-root.Mui-selected': {boxShadow:'inset 0 -2px currentColor'},
          }
        }
      }},
      MuiTablePagination: { styleOverrides: {
        toolbar: { flexWrap: 'wrap', justifyContent: 'flex-end', padding: 4 },
        actions: { marginLeft: 4 },
        displayedRows: { marginBlock: 4 },
      } },
      MuiCardHeader: { styleOverrides: { content: { minWidth: 0, overflowWrap: 'anywhere' } } },
      MuiIconButton: { styleOverrides: { root: { borderRadius } } },
      MuiToggleButton: { styleOverrides: { root: { borderRadius } } },
      MuiDialogTitle: { styleOverrides: { root: {
        ...title, overflowWrap: 'anywhere', '@media (max-width:599px)': { padding: 16, flexWrap: 'wrap', gap: 8 },
      } } },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
          loadingIndicator: createElement(NdeCommonLoader, { height: 20, immediate: true }),
        },
        styleOverrides: {
          root: {
            borderRadius,
            paddingLeft: 14,
            paddingRight: 14,
          },
        },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: {
            borderRadius,
            borderColor: colors.border,
            backgroundColor: colors.surface,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: { borderColor: colors.border },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 500, borderRadius },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 500,
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: colors.textSecondary,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
          body: {
            borderBottomColor: colors.border,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius,
            backgroundColor: colors.surface,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: colors.border },
          },
        },
      },
    },
  });
}
