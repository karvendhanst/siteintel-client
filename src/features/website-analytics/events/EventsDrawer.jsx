import { memo, useState } from 'react';
import { Box, Drawer, IconButton, Stack, Tab, Tabs, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useShallow } from 'zustand/react/shallow';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import ConversionsTab from './ConversionsTab';
import CustomEventForm from './CustomEventForm';
import EventsTab from './EventsTab';

const TABS = [
  { value: 'events', label: 'Events' },
  { value: 'conversions', label: 'Conversions' },
];

const EventsDrawer = () => {
  const { tab, openEventsDrawer, closeEventsDrawer } = useWebAnalyticsStore(
    useShallow(state => ({
      tab: state.eventsDrawerTab,
      openEventsDrawer: state.openEventsDrawer,
      closeEventsDrawer: state.closeEventsDrawer,
    }))
  );
  const [editor, setEditor] = useState(null);
  const close = () => {
    setEditor(null);
    closeEventsDrawer();
  };

  return (
    <Drawer
      anchor="right"
      open={Boolean(tab)}
      onClose={close}
      PaperProps={{ sx: { width: { xs: '100%', md: 920 }, maxWidth: '100vw', display: 'flex' } }}
    >
      {editor ? (
        <CustomEventForm
          key={editor.definition?.id || 'new'}
          definition={editor.definition}
          onClose={() => setEditor(null)}
        />
      ) : (
        <Stack sx={{ height: '100%', minHeight: 0 }}>
          <Stack
            direction="row"
            alignItems="flex-start"
            justifyContent="space-between"
            spacing={1}
            sx={{ px: 2.5, pt: 2, pb: 0.5 }}
          >
            <Box minWidth={0}>
              <Typography variant="body1" component="h2" fontWeight={500}>
                Events & conversions
              </Typography>
            </Box>
            <IconButton aria-label="Close" onClick={close} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
          <Tabs variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
            value={tab || 'events'}
            onChange={(_, next) => openEventsDrawer(next)}
            sx={{ px: 2.5, borderBottom: '1px solid', borderColor: 'divider', minHeight: 40 }}
          >
            {TABS.map(item => (
              <Tab
                key={item.value}
                value={item.value}
                label={item.label}
                sx={{ textTransform: 'none', minHeight: 40, fontWeight: 500 }}
              />
            ))}
          </Tabs>
          <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, md: 2.5 } }}>
            {tab === 'conversions' ? (
              <ConversionsTab />
            ) : (
              <EventsTab
                onCreate={() => setEditor({ definition: null })}
                onEdit={definition => setEditor({ definition })}
              />
            )}
          </Box>
        </Stack>
      )}
    </Drawer>
  );
};

export default memo(EventsDrawer);
