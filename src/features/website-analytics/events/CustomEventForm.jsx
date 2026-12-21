import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { memo, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { formatNumber } from '../../../components';
import { webEventsApi } from '../api/webAnalyticsApi';
import { WEB_QUERY_ROOT } from '../hooks/useWebAnalytics';
import { fieldErrorsOf, useEventParams, useEventsMutation } from '../hooks/useWebEvents';
import useWebAnalyticsStore from '../store/useWebAnalyticsStore';
import ConditionRow from './ConditionRow';
import { useAnalyticsPermission } from '../../../permissions/analyticsPermissions';
import { CUSTOM_EVENT_NAME, defaultValueFor, useDebouncedValue } from './eventConstants';

const MAX_CONDITIONS = 10;
let nextConditionId = 0;
const withId = condition => ({ ...condition, id: (nextConditionId += 1) });

const NEW_CONDITION = {
  param: 'event_name',
  type: 'string',
  operator: 'equals',
  value: '',
  ignoreCase: true,
};

const isComplete = condition => {
  if (!condition.param || !condition.operator) return false;
  if (condition.type === 'boolean') return true;
  if (condition.type === 'number') return condition.value !== '' && condition.value != null;
  if (Array.isArray(condition.value)) return condition.value.length > 0;
  return String(condition.value ?? '').trim() !== '';
};

// eslint-disable-next-line no-unused-vars -- the client-side id is not sent
const toPayloadCondition = ({ id, ...condition }) => ({
  ...condition,
  value:
    condition.type === 'number' && condition.value !== ''
      ? Number(condition.value)
      : condition.value,
});

const validate = (name, conditions) => {
  const errors = {};
  const cleanName = name.trim().toLowerCase();
  if (!CUSTOM_EVENT_NAME.test(cleanName)) {
    errors.name = 'Use 1–40 lowercase letters, numbers or underscores, starting with a letter';
  }
  conditions.forEach((condition, index) => {
    if (!condition.param) errors[`conditions.${index}.param`] = 'Choose a parameter';
    else if (!isComplete(condition)) errors[`conditions.${index}.value`] = 'Enter a value';
  });
  return errors;
};

const Section = ({ title, description, children }) => (
  <Box>
    <Typography variant="body1" fontWeight={500}>
      {title}
    </Typography>
    {description && (
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
        {description}
      </Typography>
    )}
    <Box sx={{ mt: 1.5 }}>{children}</Box>
  </Box>
);

const MatchPreview = ({ conditions }) => {
  const domainId = useWebAnalyticsStore(state => state.domainId);
  const complete = conditions.length > 0 && conditions.every(isComplete);
  const payload = useMemo(
    () => (complete ? { conditions: conditions.map(toPayloadCondition) } : null),
    [conditions, complete]
  );
  const debounced = useDebouncedValue(payload, 600);
  const settled = JSON.stringify(debounced) === JSON.stringify(payload);
  const preview = useQuery({
    queryKey: [...WEB_QUERY_ROOT, 'events', domainId, 'preview', debounced],
    queryFn: () => webEventsApi.previewDefinition(domainId, debounced),
    enabled: Boolean(debounced && settled && domainId),
    staleTime: 60 * 1000,
    retry: false,
  });

  if (!complete) {
    return (
      <Typography variant="body2" color="text.secondary">
        Complete the conditions to see how many recent events they match.
      </Typography>
    );
  }
  if (!settled || preview.isLoading || preview.isFetching) {
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <NdeCommonLoader height="auto" />
        <Typography variant="body2" color="text.secondary">
          Checking recent events…
        </Typography>
      </Stack>
    );
  }
  if (preview.isError) {
    return (
      <Typography variant="body2" color="error.main">
        {preview.error?.response?.data?.errors?.[0]?.message ||
          'The preview could not be loaded. Check the conditions.'}
      </Typography>
    );
  }
  const result = preview.data;
  if (!result) return null;
  return (
    <Box>
      <Typography variant="body2">
        <strong>{formatNumber(result.count)}</strong> {result.count === 1 ? 'event' : 'events'} in
        the last {result.days} days would have matched.
      </Typography>
      {result.samples?.length > 0 && (
        <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
          {result.samples.map(sample => (
            <Typography
              component="li"
              variant="small"
              color="text.secondary"
              key={`${sample.timestamp}-${sample.pageLocation}`}
              sx={{ wordBreak: 'break-all' }}
            >
              {sample.eventName}
              {sample.pageLocation ? ` · ${sample.pageLocation}` : ''} ·{' '}
              {dayjs(sample.timestamp).format('D MMM, h:mm A')}
            </Typography>
          ))}
        </Box>
      )}
    </Box>
  );
};

const CustomEventForm = ({ definition, onClose }) => {
  const isEdit = Boolean(definition);
  const { canCreate, canUpdate } = useAnalyticsPermission('website_analytics');
  const canSave = isEdit ? canUpdate : canCreate;
  const [name, setName] = useState(definition?.name || '');
  const [conditions, setConditions] = useState(() =>
    (definition?.conditions?.length ? definition.conditions : [NEW_CONDITION]).map(withId)
  );
  const [copyParams, setCopyParams] = useState(definition?.copyParams ?? true);
  const [markAsConversion, setMarkAsConversion] = useState(false);
  const [errors, setErrors] = useState({});

  const sourceEventName = useMemo(() => {
    const condition = conditions.find(
      item => item.param === 'event_name' && item.operator === 'equals' && item.value
    );
    return condition ? String(condition.value).trim().toLowerCase() : null;
  }, [conditions]);
  const paramsQuery = useEventParams(sourceEventName);
  const params = paramsQuery.data?.params || [];
  const operators = paramsQuery.data?.operators || {};

  const addConversion = useEventsMutation((domainId, eventName) =>
    webEventsApi.addConversion(domainId, { eventName })
  );
  const save = useEventsMutation(
    (domainId, body) =>
      isEdit
        ? webEventsApi.updateDefinition(domainId, definition.id, body)
        : webEventsApi.createDefinition(domainId, body),
    {
      success: saved =>
        isEdit
          ? `Saved ${saved.name}. Changes apply to new events.`
          : `Created ${saved.name}. It applies to events received from now on.`,
      onSuccess: saved => {
        if (!isEdit && markAsConversion) addConversion.mutate(saved.name);
        onClose();
      },
      onError: error => {
        const fieldErrors = fieldErrorsOf(error);
        if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      },
    }
  );

  const updateCondition = (index, next) => {
    setConditions(current => current.map((item, at) => (at === index ? next : item)));
    setErrors(current => {
      const rest = { ...current };
      for (const key of Object.keys(rest)) {
        if (key.startsWith(`conditions.${index}.`)) delete rest[key];
      }
      return rest;
    });
  };

  const submit = () => {
    const clientErrors = validate(name, conditions);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    save.mutate({
      name: name.trim().toLowerCase(),
      conditions: conditions.map(toPayloadCondition),
      copyParams,
    });
  };

  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <IconButton size="small" aria-label="Back to events" onClick={onClose}>
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <Typography variant="body1" fontWeight={500} sx={{ flex: 1, minWidth: 0 }} noWrap>
          {isEdit ? `Edit ${definition.name}` : 'Create custom event'}
        </Typography>
        <Button onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button variant="contained" onClick={submit} loading={save.isPending} disabled={!canSave}>
          {isEdit ? 'Save' : 'Create'}
        </Button>
      </Stack>

      <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, md: 3 } }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Create a new event from events you already collect. It applies to events received after
          you save; past events are not changed.
        </Typography>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 1 }}>
          <Stack spacing={2.5} divider={<Divider flexItem />}>
            <Section title="Configuration">
              <Typography
                variant="small"
                color="text.secondary"
                fontWeight={500}
                component="label"
                htmlFor="custom-event-name"
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}
              >
                Custom event name
                <Tooltip title="Lowercase letters, numbers and underscores, e.g. custom_event_name">
                  <InfoOutlinedIcon sx={{ fontSize: 14 }} />
                </Tooltip>
              </Typography>
              <TextField
                id="custom-event-name"
                size="small"
                value={name}
                onChange={event => {
                  setName(event.target.value.replace(/\s+/g, '_'));
                  setErrors(current => ({ ...current, name: undefined }));
                }}
                placeholder="custom_event_name"
                error={Boolean(errors.name)}
                helperText={errors.name}
                inputProps={{ maxLength: 40, spellCheck: false }}
                sx={{ width: { xs: '100%', sm: 360 } }}
              />
            </Section>

            <Section
              title="Matching conditions"
              description="Create a custom event when another event matches ALL of the following conditions."
            >
              {paramsQuery.isLoading ? (
                <NdeCommonLoader height="auto" />
              ) : (
                <Stack spacing={2}>
                  {conditions.map((condition, index) => (
                    <ConditionRow
                      key={condition.id}
                      condition={condition}
                      index={index}
                      params={params}
                      operators={operators}
                      eventName={sourceEventName}
                      errors={errors}
                      canRemove={conditions.length > 1}
                      onChange={next => updateCondition(index, next)}
                      onRemove={() =>
                        setConditions(current => current.filter((_, at) => at !== index))
                      }
                    />
                  ))}
                  {errors.conditions && (
                    <Typography variant="small" color="error.main">
                      {errors.conditions}
                    </Typography>
                  )}
                  <Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<AddIcon />}
                      disabled={conditions.length >= MAX_CONDITIONS}
                      onClick={() =>
                        setConditions(current => [
                          ...current,
                          withId({
                            param: 'page_location',
                            type: 'string',
                            operator: 'contains',
                            value: defaultValueFor('string', 'contains'),
                            ignoreCase: true,
                          }),
                        ])
                      }
                    >
                      Add condition
                    </Button>
                  </Box>
                </Stack>
              )}
            </Section>

            <Section title="Parameter configuration">
              <FormControlLabel
                control={
                  <Checkbox
                    checked={copyParams}
                    onChange={event => setCopyParams(event.target.checked)}
                  />
                }
                label="Copy parameters from the source event"
              />
            </Section>

            {!isEdit && (
              <Section title="Conversion">
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={markAsConversion}
                      onChange={event => setMarkAsConversion(event.target.checked)}
                    />
                  }
                  label="Also mark this event as a conversion"
                />
              </Section>
            )}
          </Stack>
        </Paper>

        <Alert severity="info" variant="outlined" icon={false} sx={{ mt: 2.5 }}>
          <MatchPreview conditions={conditions} />
        </Alert>
      </Box>
    </Stack>
  );
};

export default memo(CustomEventForm);
