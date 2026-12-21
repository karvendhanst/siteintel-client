import { memo, useMemo, useRef, useState } from 'react';
import { Box, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useShallow } from 'zustand/react/shallow';
import { FilterSelect } from '../../../components';
import AnalyticsDateRangePicker from '../../../components/date-range/AnalyticsDateRangePicker';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import EventsDrawer from '../events/EventsDrawer';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';

const websiteLabel = website =>
  website.url ? website.url.replace(/^https?:\/\//i, '').replace(/\/+$/, '') : website.name;

const WebHeader = ({ title, websites }) => {
  const [settingsAnchorEl, setSettingsAnchorEl] = useState(null);
  const closeMenuTimeout = useRef(null);
  const { domainId, setDomainId, dateRange, setDateRange, openEventsDrawer } = useWebAnalyticsStore(
    useShallow(state => ({
      domainId: state.domainId,
      setDomainId: state.setDomainId,
      dateRange: state.dateRange,
      setDateRange: state.setDateRange,
      openEventsDrawer: state.openEventsDrawer,
    }))
  );
  const { canCreate, canUpdate, canDelete } = useAnalyticsPermission('website_analytics');
  const canManageEvents = canCreate || canUpdate || canDelete;
  const options = useMemo(
    () => websites.map(website => ({ value: website.domainId, label: websiteLabel(website) })),
    [websites]
  );
  const selected = options.find(option => option.value === domainId);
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
        <Typography variant="body1" component="h1" fontWeight={600}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Visitors, traffic sources and engagement for
          <Typography sx={{ display: 'inline', fontWeight: 600, color: 'text.primary' }}>
            {selected && options.length === 1 && ` ${selected.label}`}
          </Typography>
        </Typography>
      </Box>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'center' }}
        useFlexGap
        flexWrap="wrap"
      >
        {options.length > 1 && (
          <FilterSelect value={domainId} options={options} onChange={setDomainId} minWidth={220} />
        )}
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
        {selected && canManageEvents && (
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
      {selected && canManageEvents && <EventsDrawer websiteLabel={selected.label} />}
    </Stack>
  );
};

export default memo(WebHeader);
