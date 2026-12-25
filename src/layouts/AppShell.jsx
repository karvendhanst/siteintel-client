import Receipt from '@mui/icons-material/ReceiptLongOutlined';
import { useEffect, useState } from 'react';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { Drawer, IconButton, useMediaQuery } from '@mui/material';
import { ModeToggle } from '../theme/Appearance';
import SiteIntelBrand from '../components/SiteIntelBrand';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import { Box, Button, Stack, Typography, TextField, MenuItem } from '@mui/material';
import { NavLink, useLocation } from 'react-router-dom';
import Dashboard from '@mui/icons-material/DashboardOutlined';
import Language from '@mui/icons-material/LanguageOutlined';
import Chart from '@mui/icons-material/BarChartOutlined';
import Audit from '@mui/icons-material/FactCheckOutlined';
import Insights from '@mui/icons-material/InsightsOutlined';
import { useAuth } from '../features/auth/AuthContext';
import { useWebsites } from '../contexts/WebsiteContext';

const links = [
  ['/overview', 'Overview', Dashboard],
  ['/websites', 'Domain Registration', Language],
  ['/analytics', 'Analytics', Chart],
  ['/audit', 'Site Audit', Audit],
  ['/seo-reports', 'SEO Reports · Coming Soon', Insights],
  ['/billing', 'Billing & Usage', Receipt],
];

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { websites, verified, selectedWebsite, selectWebsite, loadingWebsites, websiteError, refreshWebsites } = useWebsites();
  const needsDomain = ['/analytics', '/audit'].includes(pathname.toLowerCase().replace(/\/+$/, ''));
  const desktop = useMediaQuery(theme => theme.breakpoints.up('lg'));
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => { setMenuOpen(false); }, [desktop, pathname]);

  const brand = (
    <Box component={NavLink} to="/overview" onClick={closeMenu} aria-label="SiteIntel overview"
      sx={{ display: 'flex', minWidth: 0, px: 1, py: { lg: 1 } }}>
      <SiteIntelBrand />
    </Box>
  );
  const sidebar = (
    <Stack component="aside" sx={{
      bgcolor: 'background.paper', p: 2, gap: 2, borderRight: 1, borderColor: 'divider',
      height: '100dvh', position: 'sticky', top: 0, overflowY: 'auto',
    }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        {brand}
        {desktop ? <ModeToggle /> : (
          <IconButton aria-label="Close navigation" onClick={closeMenu}><CloseIcon /></IconButton>
        )}
      </Stack>
        <Stack component="nav" aria-label="Main" id="main-navigation"
          sx={{ gap: .5, flexShrink: 0 }}>
          {links.map(([path, title, Icon]) => (
            <Button component={NavLink} key={path} onClick={closeMenu} to={path} startIcon={<Icon />}
              sx={{ justifyContent: 'start', whiteSpace: 'nowrap', flexShrink: 0, color: 'text.secondary',
                minHeight: { xs: 46, lg: 40 }, py: 1, px: 1.5, '&.active': { bgcolor: 'action.selected', color: 'primary.main' },
              }}>
              {title}
            </Button>
          ))}
        </Stack>
        <Box sx={{ mt: 'auto', minWidth: 0 }}>
          <Typography variant="subtitle2" noWrap title={user.email} sx={{ px: 1 }}>{user.email}</Typography>
          <Button size="small" onClick={logout}>Sign out</Button>
        </Box>
    </Stack>
  );

  return (
    <Box sx={{ display: { lg: 'grid' }, gridTemplateColumns: '242px minmax(0,1fr)' }}>
      {desktop ? sidebar : (
        <>
          <Stack component="header" direction="row" alignItems="center" sx={{
            px: 1, height: 60, bgcolor: 'background.paper', borderBottom: 1,
            borderColor: 'divider', position: 'sticky', top: 0, zIndex: 'appBar',
          }}>
            <IconButton aria-label="Open navigation" aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'main-navigation' : undefined} onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </IconButton>
            {brand}
            <Box sx={{ flex: 1 }} />
            <ModeToggle />
          </Stack>
          <Drawer open={menuOpen} onClose={closeMenu} PaperProps={{ sx: { width: 288, maxWidth: '90vw' } }}>
            {sidebar}
          </Drawer>
        </>
      )}
      <Box component="main" sx={{ minWidth: 0, width: '100%', maxWidth: 1480, mx: 'auto', p: { xs: 1.5, sm: 2.5, md: 3, lg: 4 } }}>
        {!needsDomain ? children : loadingWebsites ? <NdeCommonLoader height="calc(100dvh - 112px)" /> : websiteError ? (
          <Button onClick={() => refreshWebsites()}>Retry loading domains</Button>
        ) : !selectedWebsite ? (
          <Stack spacing={1.5} alignItems="flex-start">
            <Typography variant="body1" fontWeight={500}>{websites.length ? 'Verify a domain to continue' : 'Register your first domain'}</Typography>
            <Typography variant="body1">Verify ownership once to use the same domain for analytics and site audits.</Typography>
            <Button component={NavLink} to="/websites" variant="contained">Domain Registration</Button>
          </Stack>
        ) : (
          <>
            {verified.length === 1 ? (
              <Typography variant="body2" sx={{ mb: 2, overflowWrap: 'anywhere' }}>{selectedWebsite.host}</Typography>
            ) : (
              <TextField select size="small" label="Verified domain" value={selectedWebsite.domainId}
                onChange={e => selectWebsite(e.target.value)} sx={{ mb: 2, width: '100%', maxWidth: 320 }}>
                {verified.map(w => <MenuItem key={w.domainId} value={w.domainId}>{w.host}</MenuItem>)}
              </TextField>
            )}
            {children}
          </>
        )}
      </Box>
    </Box>
  );
}
