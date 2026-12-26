import { createContext, useContext, useMemo, useState } from 'react';
import { CssBaseline, Box, Button, Stack, ThemeProvider, useTheme } from '@mui/material';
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
  function choose(next) {
    setChoice(next);
    try { localStorage.setItem(storageKey, next); } catch { /* Storage can be disabled. */ }
  }
  return <Stack direction="row" gap={1.5} role="group" aria-label="Color theme">
    {['light','dark'].map(mode=>{
      const night=mode==='dark';
      const selected=night===dark;
      const surface=night?'#283449':'#fff';
      const ink=night?'#aec6ee':'#5472ab';
      return <Button key={mode} aria-pressed={selected} onClick={()=>choose(mode)}
        sx={{flex:1,display:'block',minWidth:0,p:0.75,border:1,borderColor:selected?'primary.main':'divider',
          bgcolor:selected?'action.selected':'transparent',color:selected?'primary.main':'text.secondary',
          '&:hover':{borderColor:'primary.main'},'&.Mui-focusVisible':{outline:'2px solid currentColor'}}}>
        <Box component="svg" aria-hidden="true" viewBox="0 0 160 58" preserveAspectRatio="none"
          sx={{width:'100%',height:58,display:'block',borderRadius:1,mb:0.75}}>
          <rect width="160" height="58" fill={night?'#141c2b':'#e5ecf8'}/>
          <rect width="36" height="58" fill={surface}/>
          {[10,21,32,43].map(y=><rect key={y} x="7" y={y} width="22" height="3" rx="1" fill={ink} opacity={y===10?1:.36}/>)}
          <rect x="44" y="8" width="41" height="4" rx="1" fill={ink}/>
          <rect x="44" y="19" width="108" height="32" rx="3" fill={surface}/>
          <path d="M51 43 L66 34 82 38 99 28 114 35 127 31 145 25" fill="none" stroke={ink} strokeWidth="2"/>
        </Box>
        {night?'Dark':'Light'}{selected && <span aria-hidden="true"> ✓</span>}
      </Button>;
    })}
  </Stack>;
}
