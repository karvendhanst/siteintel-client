import './mobile.css';
import SetupState from '../components/SetupState';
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
  ['/home', 'Home', Dashboard, 'Traffic, site health and search performance for your selected website.'],
  ['/websites', 'Domain Registration', Language, 'Add websites, verify ownership and manage tracking scripts.'],
  ['/analytics', 'Analytics', Chart, 'Track visitors, traffic sources and conversions for your website.'],
  ['/audit', 'Site Audit', Audit, 'Find broken links, technical SEO issues and opportunities to improve page speed.'],
  ['/seo-reports', 'SEO Reports', Insights, 'Explore clicks, impressions, search queries and rankings from Google Search Console.'],
  ['/billing', 'Billing & Usage', Receipt, 'Manage trials, renew access and review usage, audit credits and receipts.'],
];

function SectionHeader({ path }) {
  const section = links.find(([route]) => route === path);
  if (!section) return null;
  const [, title, , description] = section;
  return (
    <Box component="header" sx={{ mb: 2.5 }}>
      <Typography component="h1" sx={{ fontSize: '0.875rem', lineHeight: 1.45, fontWeight: 600 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.6 }}>
        {description}
      </Typography>
    </Box>
  );
}

export function AppShell({ children, demo = false }) {
  const { user, logout } = useAuth(demo);
  const { pathname } = useLocation();
  const { websites, verified, selectedWebsite, selectWebsite, loadingWebsites, websiteError, refreshWebsites } = useWebsites();
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  const needsDomain = ['/home', '/analytics', '/audit', '/seo-reports'].includes(path);
  const desktop = useMediaQuery(theme => theme.breakpoints.up('lg'));
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => { setMenuOpen(false); }, [desktop, pathname]);

  const brand = (
    <Box component={NavLink} to="/home" onClick={closeMenu} aria-label="SiteIntel home"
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
          {links.filter(([path]) => !demo || !["/billing","/websites"].includes(path)).map(([path, title, Icon]) => (
            <Button component={NavLink} key={path} onClick={closeMenu} to={path} startIcon={<Icon />}
              sx={{ justifyContent: 'start', whiteSpace: 'nowrap', flexShrink: 0, color: 'text.secondary',
                minHeight: { xs: 46, lg: 40 }, py: 1, px: 1.5, '&.active': { bgcolor: 'action.selected', color: 'primary.main' },
              }}>
              {title}
            </Button>
          ))}
        </Stack>
        <Box sx={{ mt: 'auto', minWidth: 0 }}>
          {demo ? <Button href="/">Exit demo</Button> : <><Typography variant="subtitle2" noWrap title={user.email} sx={{ px: 1 }}>{user.email}</Typography>
          <Button size="small" onClick={logout}>Sign out</Button></>}
        </Box>
    </Stack>
  );

  return (
    <Box className="si-workspace" sx={{ display: { lg: 'grid' }, gridTemplateColumns: '242px minmax(0,1fr)' }}>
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
          <Box component="nav" className="si-dock" aria-label="Quick navigation" sx={{bgcolor:'background.paper',borderColor:'divider',color:'text.secondary','& .active':{color:'primary.main',bgcolor:'action.selected'}}}>
            {links.filter(([url])=>!['/websites','/billing'].includes(url)).map(([url,label,Icon])=>
              <NavLink to={url} key={url} onClick={()=>window.scrollTo(0,0)}><Icon fontSize="small"/>{label}</NavLink>)}
          </Box>
          <Drawer open={menuOpen} onClose={closeMenu} PaperProps={{ sx: { width: 288, maxWidth: '90vw' } }}>
            {sidebar}
          </Drawer>
        </>
      )}
      <Box component="main" sx={{ minWidth: 0, width: '100%', maxWidth: 1480, mx: 'auto', p: { xs: 1.5, sm: 2.5, md: 3, lg: 4 } }}>
        {demo && <Box className="si-demo-strip" sx={{position:'sticky',top:{xs:60,lg:0},zIndex:5,bgcolor:'background.paper',px:2,mb:2,borderBottom:1,borderColor:'divider',fontSize:13}}>Live Demo <Button href="/register">Get started</Button></Box>}
        <SectionHeader path={path} />
        {!needsDomain ? children : loadingWebsites ? <NdeCommonLoader height="calc(100dvh - 112px)" /> : websiteError ? (
          <Button onClick={() => refreshWebsites()}>Retry loading domains</Button>
        ) : !selectedWebsite ? (
          <SetupState kind={path==='/home'?'overview':pathname.startsWith('/seo')?'seo':pathname.startsWith('/audit')?'audit':'analytics'} pending={websites[0]?.host}/>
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
