import { useState } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { useWebsites } from '../contexts/WebsiteContext';
import { BRAND_COLORS } from '../theme/siteIntelTheme';

const DRAWER_WIDTH = 240;

const MAIN_NAV = [
  { label: 'Overview', path: '/overview', icon: <DashboardOutlinedIcon fontSize="small" /> },
  { label: 'Websites', path: '/websites', icon: <LanguageOutlinedIcon fontSize="small" /> },
  { label: 'Website Analytics', path: '/analytics', icon: <BarChartOutlinedIcon fontSize="small" /> },
  { label: 'Site Audit', path: '/audit', icon: <FactCheckOutlinedIcon fontSize="small" /> },
  { label: 'Issues', path: '/issues', icon: <ReportProblemOutlinedIcon fontSize="small" /> },
  { label: 'Reports', path: '/reports', icon: <AssessmentOutlinedIcon fontSize="small" /> },
];

const SECONDARY_NAV = [
  { label: 'Team / Workspace', path: '/workspace', icon: <GroupsOutlinedIcon fontSize="small" /> },
  { label: 'Billing', path: '/billing', icon: <CreditCardOutlinedIcon fontSize="small" /> },
  { label: 'Settings', path: '/settings', icon: <SettingsOutlinedIcon fontSize="small" /> },
];

export const AppShell = ({ children }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { websites, selectedDomainId, selectWebsite } = useWebsites();

  const isActive = (path) =>
    location.pathname === path || (path !== '/overview' && location.pathname.startsWith(`${path}/`));

  const currentLabel =
    [...MAIN_NAV, ...SECONDARY_NAV].find((item) => isActive(item.path))?.label || 'Overview';

  const handleNav = (path) => {
    navigate(path);
    if (!isDesktop) setMobileOpen(false);
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#FFFFFF' }}>
      <Box sx={{ height: 64, px: 2.5, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: 1.5,
            bgcolor: BRAND_COLORS.primary,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.875rem',
          }}
        >
          SI
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.15, color: BRAND_COLORS.primary }}>
            SiteIntel
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6875rem' }}>
            Website Intelligence
          </Typography>
        </Box>
      </Box>

      <Divider />

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 2 }}>
        <Typography
          variant="caption"
          fontWeight={600}
          sx={{ px: 1.5, mb: 0.75, display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}
        >
          Platform
        </Typography>
        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
          {MAIN_NAV.map((item) => {
            const active = isActive(item.path);
            return (
              <ListItemButton
                key={item.path}
                onClick={() => handleNav(item.path)}
                selected={active}
                sx={{
                  borderRadius: 1.5,
                  py: 0.9,
                  px: 1.5,
                  color: active ? BRAND_COLORS.accent : BRAND_COLORS.textSecondary,
                  bgcolor: active ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                  '&:hover': { bgcolor: active ? 'rgba(59, 130, 246, 0.12)' : '#F1F5F9' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, color: 'inherit' }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.8125rem',
                    fontWeight: active ? 600 : 500,
                    color: active ? BRAND_COLORS.primary : 'inherit',
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Typography
          variant="caption"
          fontWeight={600}
          sx={{ px: 1.5, mt: 3, mb: 0.75, display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}
        >
          Workspace
        </Typography>
        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
          {SECONDARY_NAV.map((item) => {
            const active = isActive(item.path);
            return (
              <ListItemButton
                key={item.path}
                onClick={() => handleNav(item.path)}
                selected={active}
                sx={{
                  borderRadius: 1.5,
                  py: 0.9,
                  px: 1.5,
                  color: active ? BRAND_COLORS.accent : BRAND_COLORS.textSecondary,
                  bgcolor: active ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                  '&:hover': { bgcolor: active ? 'rgba(59, 130, 246, 0.12)' : '#F1F5F9' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, color: 'inherit' }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.8125rem',
                    fontWeight: active ? 600 : 500,
                    color: active ? BRAND_COLORS.primary : 'inherit',
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      <Divider />
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" display="block" noWrap>
          {user?.workspace?.name || 'Default Workspace'}
        </Typography>
        <Typography variant="caption" sx={{ color: BRAND_COLORS.primary, fontWeight: 600 }} display="block" noWrap>
          {user?.email}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: BRAND_COLORS.background }}>
      {isDesktop ? (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: `1px solid ${BRAND_COLORS.border}`,
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            height: 64,
            bgcolor: '#FFFFFF',
            borderBottom: `1px solid ${BRAND_COLORS.border}`,
          }}
        >
          <Toolbar sx={{ height: 64, px: { xs: 2, md: 3 }, justifyContent: 'space-between', gap: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
              {!isDesktop && (
                <IconButton edge="start" onClick={() => setMobileOpen(true)} size="small">
                  <MenuIcon />
                </IconButton>
              )}
              <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  SiteIntel /
                </Typography>
                <Typography variant="subtitle1" fontWeight={600} noWrap>
                  {currentLabel}
                </Typography>
              </Stack>
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center">
              {websites.length > 0 && (
                <FormControl size="small" sx={{ minWidth: { xs: 130, sm: 190 } }}>
                  <Select
                    value={selectedDomainId || ''}
                    onChange={(e) => selectWebsite(e.target.value)}
                    displayEmpty
                    sx={{ fontSize: '0.8125rem', height: 34 }}
                  >
                    {websites.map((w) => (
                      <MenuItem key={w.domainId} value={w.domainId} sx={{ fontSize: '0.8125rem' }}>
                        {w.domainName || w.host}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              <Tooltip title="Notifications">
                <IconButton size="small">
                  <NotificationsNoneOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <IconButton size="small" onClick={(e) => setProfileAnchor(e.currentTarget)}>
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    bgcolor: BRAND_COLORS.primary,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  {(user?.name || user?.email || 'U')[0].toUpperCase()}
                </Avatar>
              </IconButton>

              <Menu
                anchorEl={profileAnchor}
                open={Boolean(profileAnchor)}
                onClose={() => setProfileAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography variant="subtitle2">{user?.name || 'Account'}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.email}
                  </Typography>
                </Box>
                <Divider />
                <MenuItem
                  onClick={() => {
                    setProfileAnchor(null);
                    handleNav('/settings');
                  }}
                >
                  Settings
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setProfileAnchor(null);
                    logout();
                  }}
                >
                  <ListItemIcon>
                    <LogoutOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  Logout
                </MenuItem>
              </Menu>
            </Stack>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 }, minWidth: 0 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};
