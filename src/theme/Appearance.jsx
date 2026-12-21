import { createContext, useContext, useMemo, useState } from 'react';
import { CssBaseline, IconButton, ThemeProvider, Tooltip, useTheme } from '@mui/material';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import { Toaster } from 'sonner';
import { createSiteIntelTheme } from './siteIntelTheme';

const ModeContext = createContext(null);
const storageKey = 'siteintel_color_mode';

export function Appearance({ children }) {
  const [choice, setChoice] = useState(() => {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  });
  const mode = choice === 'light' ? 'light' : 'dark';
  const theme = useMemo(() => createSiteIntelTheme(mode), [mode]);

  return (
    <ModeContext.Provider value={setChoice}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
        <Toaster theme={mode} richColors position="top-right" />
      </ThemeProvider>
    </ModeContext.Provider>
  );
}

export function ModeToggle() {
  const setChoice = useContext(ModeContext);
  const dark = useTheme().palette.mode === 'dark';
  const next = dark ? 'light' : 'dark';
  const label = 'Switch to ' + next + ' mode';
  function toggle() {
    setChoice(next);
    try { localStorage.setItem(storageKey, next); } catch { /* Storage can be disabled. */ }
  }
  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={toggle} sx={{ color: 'text.secondary' }}>
        {dark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}
