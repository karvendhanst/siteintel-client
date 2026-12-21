import { memo, useRef, useState } from 'react';
import { Box, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useShallow } from 'zustand/react/shallow';
import AnalyticsDateRangePicker from '../../../components/date-range/AnalyticsDateRangePicker';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import EventsDrawer from '../events/EventsDrawer';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';

const WebHeader = ({ title, host }) => {
  const [settingsAnchorEl, setSettingsAnchorEl] = useState(null);
  const closeMenuTimeout = useRef(null);
  const { dateRange, setDateRange, openEventsDrawer } = useWebAnalyticsStore(
    useShallow(state => ({
      dateRange: state.dateRange,
      setDateRange: state.setDateRange,
      openEventsDrawer: state.openEventsDrawer,
    }))
  );
  const { canCreate, canUpdate, canDelete } = useAnalyticsPermission('website_analytics');
  const canManageEvents = canCreate || canUpdate || canDelete;
  const isSettingsMenuOpen = Boolean(settingsAnchorEl);

  const openSettingsMenu = event => {
    if (closeMenuTimeout.current) clearTimeout(closeMenuTimeout.current);
    setSettingsAnchorEl(event.currentTarget);
  };

  const closeSettingsMenu = () => {
    closeMenuTimeout.current = setTimeout(() => setSettingsAnchorEl(null), 120);
  };

  const openEvents = () => {
    if (closeMenuTimeout.current) clearTimeout(closeMenuTimeout.current);
    setSettingsAnchorEl(null);
    openEventsDrawer('events');
  };

  return (
    <Stack
      component="header"
      direction={{ xs: 'column', md: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'stretch', md: 'center' }}
      spacing={2}
      sx={{ mb: 2 }}
    >
      <Box minWidth={0}>
        <Typography variant="body1" fontWeight={500} component="h1">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Visitors, traffic sources and engagement
        </Typography>
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ '& > .MuiFormControl-root': { flexGrow: { xs: 1, md: 0 } } }}
        useFlexGap
        flexWrap="wrap"
      >
        <AnalyticsDateRangePicker
          key={JSON.stringify(dateRange)}
          value={dateRange.preset}
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          isCompare={dateRange.isCompare}
          compareMode={dateRange.compareMode}
          compareStartDate={dateRange.compareStartDate}
          compareEndDate={dateRange.compareEndDate}
          onChange={setDateRange}
        />
        {canManageEvents && (
          <Box onMouseEnter={openSettingsMenu} onMouseLeave={closeSettingsMenu}>
            <Tooltip title="Analytics settings">
              <IconButton
                aria-label="Analytics settings"
                aria-controls={isSettingsMenuOpen ? 'analytics-settings-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={isSettingsMenuOpen ? 'true' : undefined}
                onClick={openSettingsMenu}
              >
                <SettingsOutlinedIcon color="primary" />
              </IconButton>
            </Tooltip>
            <Menu
              id="analytics-settings-menu"
              anchorEl={settingsAnchorEl}
              open={isSettingsMenuOpen}
              onClose={() => setSettingsAnchorEl(null)}
              onMouseEnter={() => {
                if (closeMenuTimeout.current) clearTimeout(closeMenuTimeout.current);
              }}
              onMouseLeave={closeSettingsMenu}
              MenuListProps={{ 'aria-label': 'Analytics settings options' }}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem onClick={openEvents}>Events & conversions</MenuItem>
            </Menu>
          </Box>
        )}
      </Stack>
      {canManageEvents && <EventsDrawer websiteLabel={host} />}
    </Stack>
  );
};

export default memo(WebHeader);
