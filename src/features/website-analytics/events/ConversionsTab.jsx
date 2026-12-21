import { memo, useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import dayjs from 'dayjs';
import { DataTable, WidgetLoading, WidgetState, formatNumber } from '../../../components';
import { webEventsApi } from '../api/webAnalyticsApi';
import { fieldErrorsOf, useConversionConfigs, useEventsMutation } from '../hooks/useWebEvents';
import { COUNTING_METHODS } from './eventConstants';
import { ConfirmDialog } from './shared';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';

const CONVERSION_EVENT_NAME = /^[a-z0-9_\-.]{1,120}$/;

const NewConversionForm = ({ existing, onDone }) => {
  const [eventName, setEventName] = useState('');
  const [countingMethod, setCountingMethod] = useState('event');
  const [error, setError] = useState(null);

  const add = useEventsMutation((domainId, body) => webEventsApi.addConversion(domainId, body), {
    success: saved => `${saved.eventName} now counts as a conversion`,
    onSuccess: onDone,
    onError: failure => {
      const fields = fieldErrorsOf(failure);
      if (fields.eventName) setError(fields.eventName);
    },
  });

  const submit = () => {
    const name = eventName.trim().toLowerCase();
    if (!CONVERSION_EVENT_NAME.test(name)) {
      setError('Use lowercase letters, numbers, underscores, dots or dashes');
      return;
    }
    if (existing.has(name)) {
      setError('This event is already a conversion');
      return;
    }
    add.mutate({ eventName: name, countingMethod });
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
      <Typography variant="body1" fontWeight={600} sx={{ mb: 1.5 }}>
        New conversion event
      </Typography>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        alignItems={{ md: 'flex-start' }}
      >
        <Box sx={{ flex: 2, minWidth: 0 }}>
          <Typography
            variant="small"
            color="text.secondary"
            fontWeight={600}
            component="label"
            htmlFor="conversion-event-name"
            sx={{ display: 'block', mb: 0.5 }}
          >
            Event name
          </Typography>
          <TextField
            id="conversion-event-name"
            size="small"
            fullWidth
            value={eventName}
            onChange={event => {
              setEventName(event.target.value.replace(/\s+/g, '_'));
              setError(null);
            }}
            onKeyDown={event => event.key === 'Enter' && submit()}
            placeholder="e.g. custom_event_name"
            error={Boolean(error)}
            helperText={
              error ||
              'Type the exact event name. Events that have not arrived yet count once they do.'
            }
            inputProps={{ maxLength: 120, spellCheck: false, autoComplete: 'off' }}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 180 }}>
          <Typography
            variant="small"
            color="text.secondary"
            fontWeight={600}
            component="label"
            htmlFor="conversion-counting-method"
            sx={{ display: 'block', mb: 0.5 }}
          >
            Counting method
          </Typography>
          <TextField
            select
            fullWidth
            id="conversion-counting-method"
            size="small"
            value={countingMethod}
            onChange={event => setCountingMethod(event.target.value)}
            helperText={COUNTING_METHODS.find(method => method.value === countingMethod)?.hint}
          >
            {COUNTING_METHODS.map(method => (
              <MenuItem key={method.value} value={method.value}>
                {method.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Stack direction="row" spacing={1} sx={{ pt: { md: 3 } }}>
          <Button onClick={onDone} disabled={add.isPending}>
            Cancel
          </Button>
          <Button variant="contained" onClick={submit} disabled={add.isPending}>
            Save
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

const ConversionsTab = () => {
  const conversions = useConversionConfigs();
  const { canCreate, canUpdate, canDelete } = useAnalyticsPermission('website_analytics');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const existing = useMemo(
    () => new Set((conversions.data || []).map(row => row.eventName)),
    [conversions.data]
  );

  const updateMethod = useEventsMutation(
    (domainId, { eventName, countingMethod }) =>
      webEventsApi.updateConversion(domainId, eventName, { countingMethod }),
    { success: saved => `Counting method updated for ${saved.eventName}` }
  );
  const remove = useEventsMutation(
    (domainId, row) => webEventsApi.removeConversion(domainId, row.eventName),
    {
      success: saved => `${saved.eventName} is no longer counted as a conversion`,
      onSuccess: () => setRemoving(null),
    }
  );

  const columns = [
    {
      key: 'eventName',
      label: 'Conversion name',
      render: row => (
        <Typography variant="body2" fontWeight={500} noWrap>
          {row.eventName}
        </Typography>
      ),
    },
    {
      key: 'countingMethod',
      label: 'Counting method',
      width: 190,
      overflow: 'visible',
      render: row => (
        <TextField
          select
          size="small"
          variant="standard"
          value={row.countingMethod}
          disabled={!canUpdate}
          onChange={event =>
            updateMethod.mutate({ eventName: row.eventName, countingMethod: event.target.value })
          }
          inputProps={{ 'aria-label': `Counting method for ${row.eventName}` }}
          InputProps={{ disableUnderline: true }}
          sx={{ minWidth: 150, '& .MuiSelect-select': { fontSize: 14 } }}
        >
          {COUNTING_METHODS.map(method => (
            <MenuItem key={method.value} value={method.value}>
              {method.label}
            </MenuItem>
          ))}
        </TextField>
      ),
    },
    {
      key: 'markedSince',
      label: 'Counting since',
      width: 130,
      hideBelow: 'sm',
      render: row => (row.markedSince ? dayjs(row.markedSince).format('D MMM YYYY') : '—'),
    },
    {
      key: 'conversions',
      label: 'Conversions',
      align: 'right',
      width: 160,
      render: row => formatNumber(row.conversions),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      width: 56,
      render: row =>
        canDelete && (
          <Tooltip title="Stop counting as a conversion">
            <IconButton
              size="small"
              aria-label={`Stop counting ${row.eventName} as a conversion`}
              onClick={() => setRemoving(row)}
            >
              <RemoveCircleOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ),
    },
  ];

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1.5}
      >
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
          An event counts as a conversion from the moment you mark it. Unmarking stops new
          conversions; those already counted stay in your reports.
        </Typography>
        {!adding && canCreate && (
          <Button variant="contained" onClick={() => setAdding(true)}>
            New conversion event
          </Button>
        )}
      </Stack>

      {adding && canCreate && (
        <NewConversionForm existing={existing} onDone={() => setAdding(false)} />
      )}

      <Paper variant="outlined" sx={{ borderRadius: 1, overflow: 'hidden' }}>
        {conversions.isLoading ? (
          <WidgetLoading height="160px" />
        ) : conversions.isError ? (
          <Box sx={{ p: 2 }}>
            <WidgetState state="error" onRetry={conversions.refetch} minHeight={140} />
          </Box>
        ) : !conversions.data?.length ? (
          <Box sx={{ p: 2 }}>
            <WidgetState
              state="empty"
              title="No conversion events yet"
              description="Mark an event, such as custom_event_name, as a conversion to see conversions on the dashboard."
              minHeight={160}
            />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            rows={conversions.data}
            rowKey={row => row.eventName}
            ariaLabel="Conversion events"
            fit
          />
        )}
      </Paper>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Stop counting ${removing?.eventName || ''}?`}
        description="New events with this name will no longer count as conversions. Conversions already counted stay in your reports."
        confirmLabel="Stop counting"
        danger
        pending={remove.isPending}
        onConfirm={() => remove.mutate(removing)}
        onClose={() => setRemoving(null)}
      />
    </Stack>
  );
};

export default memo(ConversionsTab);
