import { memo, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import SearchIcon from '@mui/icons-material/Search';
import {
  DataTable,
  TablePager,
  WidgetLoading,
  WidgetState,
  formatNumber,
} from '../../../components';
import { webEventsApi } from '../api/webAnalyticsApi';
import { useEventCatalog, useEventDefinitions, useEventsMutation } from '../hooks/useWebEvents';
import { EVENT_SOURCES } from './eventConstants';
import { ConditionChip, ConfirmDialog } from './shared';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';

const PAGE_SIZE = 10;

const SectionCard = ({ title, subtitle, actions, children }) => (
  <Paper variant="outlined" sx={{ borderRadius: 1, overflow: 'hidden' }}>
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      alignItems={{ sm: 'center' }}
      justifyContent="space-between"
      spacing={1.5}
      sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
    >
      <Box minWidth={0}>
        <Typography variant="body1" fontWeight={500}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="small" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions}
    </Stack>
    {children}
  </Paper>
);

const DefinitionActions = ({ definition, onEdit, onToggle, onDelete, canUpdate, canDelete }) => {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  if (!canUpdate && !canDelete) return null;
  return (
    <>
      <IconButton
        size="small"
        aria-label={`Actions for ${definition.name}`}
        onClick={event => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        }}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        onClick={event => event.stopPropagation()}
      >
        {canUpdate && (
          <MenuItem
            onClick={() => {
              close();
              onEdit(definition);
            }}
          >
            <ListItemIcon>
              <EditOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Edit
          </MenuItem>
        )}
        {canUpdate && (
          <MenuItem
            onClick={() => {
              close();
              onToggle(definition);
            }}
          >
            <ListItemIcon>
              {definition.status === 'active' ? (
                <PauseCircleOutlineIcon fontSize="small" />
              ) : (
                <PlayCircleOutlineIcon fontSize="small" />
              )}
            </ListItemIcon>
            {definition.status === 'active' ? 'Pause' : 'Resume'}
          </MenuItem>
        )}
        {canDelete && (
          <MenuItem
            onClick={() => {
              close();
              onDelete(definition);
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>
              <DeleteOutlineIcon fontSize="small" />
            </ListItemIcon>
            Delete
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

const CustomEventsSection = ({ onCreate, onEdit }) => {
  const definitions = useEventDefinitions();
  const { canCreate, canUpdate, canDelete } = useAnalyticsPermission('website_analytics');
  const [deleting, setDeleting] = useState(null);
  const toggle = useEventsMutation(
    (domainId, definition) =>
      webEventsApi.updateDefinition(domainId, definition.id, {
        status: definition.status === 'active' ? 'paused' : 'active',
      }),
    {
      success: saved =>
        saved.status === 'active' ? `Resumed ${saved.name}` : `Paused ${saved.name}`,
    }
  );
  const remove = useEventsMutation(
    (domainId, definition) => webEventsApi.deleteDefinition(domainId, definition.id),
    { success: 'Custom event deleted', onSuccess: () => setDeleting(null) }
  );

  const columns = [
    {
      key: 'name',
      label: 'Custom event name',
      width: '30%',
      render: row => (
        <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
          <Typography variant="body2" fontWeight={500} noWrap>
            {row.name}
          </Typography>
          {row.status === 'paused' && <Chip size="small" label="Paused" />}
        </Stack>
      ),
    },
    {
      key: 'conditions',
      label: 'Matching conditions',
      overflow: 'visible',
      render: row => (
        <Stack spacing={0.5} alignItems="flex-start" sx={{ py: 0.5, whiteSpace: 'normal' }}>
          {row.conditions.map((condition, index) => (
            <ConditionChip key={index} condition={condition} />
          ))}
        </Stack>
      ),
    },
    {
      key: 'events',
      label: 'Events',
      align: 'right',
      width: 130,
      hideBelow: 'sm',
      render: row => formatNumber(row.events),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      width: 56,
      render: row => (
        <DefinitionActions
          definition={row}
          onEdit={onEdit}
          onToggle={definition => toggle.mutate(definition)}
          onDelete={setDeleting}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      ),
    },
  ];

  return (
    <SectionCard
      title="Custom events"
      subtitle="Events created from other events that match your conditions"
      actions={
        canCreate && (
          <Button variant="contained" onClick={onCreate}>
            Create
          </Button>
        )
      }
    >
      {definitions.isLoading ? (
        <WidgetLoading height="120px" />
      ) : definitions.isError ? (
        <Box sx={{ p: 2 }}>
          <WidgetState state="error" onRetry={definitions.refetch} minHeight={120} />
        </Box>
      ) : !definitions.data?.length ? (
        <Box sx={{ p: 2 }}>
          <WidgetState
            state="empty"
            title="No custom events yet"
            description="Create one from an existing event, e.g. a page_view whose page_location contains /thank-you/."
            minHeight={140}
          />
        </Box>
      ) : (
        <DataTable
          columns={columns}
          rows={definitions.data}
          rowKey={row => row.id}
          onRowClick={canUpdate ? onEdit : undefined}
          ariaLabel="Custom events"
          fit
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name || ''}?`}
        description="No new events will be created from this definition. Events already created stay in your reports."
        confirmLabel="Delete"
        danger
        pending={remove.isPending}
        onConfirm={() => remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </SectionCard>
  );
};

const AllEventsSection = () => {
  const catalog = useEventCatalog();
  const { canCreate, canDelete } = useAnalyticsPermission('website_analytics');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null);
  const toggle = useEventsMutation(
    (domainId, row) =>
      row.isConversion
        ? webEventsApi.removeConversion(domainId, row.eventName)
        : webEventsApi.addConversion(domainId, { eventName: row.eventName }),
    {
      success: (_, row) =>
        row.isConversion
          ? `${row.eventName} is no longer counted as a conversion`
          : `${row.eventName} now counts as a conversion`,
      onSuccess: () => setPending(null),
      onError: () => setPending(null),
    }
  );

  const rows = useMemo(() => {
    const text = search.trim().toLowerCase();
    return (catalog.data?.rows || []).filter(row => !text || row.eventName.includes(text));
  }, [catalog.data, search]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    {
      key: 'eventName',
      label: 'Event name',
      render: row => (
        <Typography variant="body2" fontWeight={500} noWrap>
          {row.eventName}
        </Typography>
      ),
    },
    {
      key: 'source',
      label: 'Type',
      width: 130,
      hideBelow: 'sm',
      render: row => {
        const source = EVENT_SOURCES[row.source] || EVENT_SOURCES.tracked;
        return <Chip size="small" variant="outlined" color={source.color} label={source.label} />;
      },
    },
    {
      key: 'count',
      label: 'Event count',
      align: 'right',
      width: 110,
      render: row => formatNumber(row.count),
    },
    {
      key: 'users',
      label: 'Users',
      align: 'right',
      width: 90,
      hideBelow: 'sm',
      render: row => formatNumber(row.users),
    },
    {
      key: 'actions',
      label: 'Conversion',
      align: 'right',
      width: 110,
      render: row => {
        const allowed = row.isConversion ? canDelete : canCreate;
        let title = row.isConversion ? 'Stop counting as a conversion' : 'Mark as a conversion';
        if (!allowed) title = "You don't have permission to change this";
        return (
          <Tooltip title={title}>
            <span>
              <Switch
                size="small"
                checked={row.isConversion}
                disabled={!allowed || pending === row.eventName}
                inputProps={{ 'aria-label': `Mark ${row.eventName} as a conversion` }}
                onChange={() => {
                  setPending(row.eventName);
                  toggle.mutate(row);
                }}
              />
            </span>
          </Tooltip>
        );
      },
    },
  ];

  return (
    <SectionCard
      title="All events"
      subtitle="Events received in the selected date range"
      actions={
        <TextField
          size="small"
          placeholder="Search events"
          value={search}
          onChange={event => {
            setSearch(event.target.value);
            setPage(1);
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{ width: { xs: '100%', sm: 220 } }}
        />
      }
    >
      {catalog.isLoading ? (
        <WidgetLoading height="200px" />
      ) : catalog.isError ? (
        <Box sx={{ p: 2 }}>
          <WidgetState state="error" onRetry={catalog.refetch} minHeight={160} />
        </Box>
      ) : !rows.length ? (
        <Box sx={{ p: 2 }}>
          <WidgetState
            state="empty"
            title={search ? 'No matching events' : 'No events in this period'}
            description={
              search
                ? 'Try another name.'
                : 'Events appear here once your tracking script sends them.'
            }
            minHeight={140}
          />
        </Box>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={pageRows}
            rowKey={row => row.eventName}
            ariaLabel="All events"
            fit
          />
          {rows.length > PAGE_SIZE && (
            <TablePager
              page={page}
              pageSize={PAGE_SIZE}
              total={rows.length}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </SectionCard>
  );
};

const EventsTab = ({ onCreate, onEdit }) => (
  <Stack spacing={2.5}>
    <CustomEventsSection onCreate={onCreate} onEdit={onEdit} />
    <AllEventsSection />
  </Stack>
);

export default memo(EventsTab);
