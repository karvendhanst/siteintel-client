import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { memo, useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import { useParamValues } from '../hooks/useWebEvents';
import { OPERATOR_LABELS, defaultValueFor } from './eventConstants';

const TYPE_LABELS = { string: 'Text', number: 'Number', boolean: 'True / false' };

const convertValue = (condition, operator) => {
  if (condition.type !== 'string') return condition.value;
  if (operator === 'one_of') {
    if (Array.isArray(condition.value)) return condition.value;
    return condition.value ? [condition.value] : [];
  }
  return Array.isArray(condition.value) ? condition.value[0] || '' : (condition.value ?? '');
};

const FieldLabel = ({ children }) => (
  <Typography
    variant="small"
    color="text.secondary"
    fontWeight={500}
    component="div"
    sx={{ mb: 0.5 }}
  >
    {children}
  </Typography>
);

const SuggestionOption = ({ props, value }) => {
  const { key, ...rest } = props;
  return (
    <Box component="li" key={key} {...rest}>
      <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>
        {value}
      </Typography>
    </Box>
  );
};

const TextValueField = ({ condition, error, onChange }) => {
  const multiple = condition.operator === 'one_of';
  const [input, setInput] = useState('');
  const values = useParamValues({ param: condition.param, type: condition.type });
  const options = useMemo(() => (values.data?.values || []).map(item => item.value), [values.data]);

  if (multiple) {
    return (
      <Autocomplete
        multiple
        freeSolo
        size="small"
        options={options}
        loading={values.isLoading}
        loadingText={<NdeCommonLoader height={40} />}
        value={Array.isArray(condition.value) ? condition.value : []}
        inputValue={input}
        onInputChange={(_, next, reason) => reason !== 'reset' && setInput(next)}
        onChange={(_, next) => {
          setInput('');
          onChange(next.map(item => String(item).trim()).filter(Boolean));
        }}
        renderTags={(items, getTagProps) =>
          items.map((item, index) => {
            const { key, ...tagProps } = getTagProps({ index });
            return <Chip key={key} size="small" label={item} {...tagProps} />;
          })
        }
        renderOption={(props, option) => (
          <SuggestionOption key={option} props={props} value={option} />
        )}
        renderInput={params => (
          <TextField
            {...params}
            placeholder={condition.value?.length ? '' : 'Type or pick values'}
            error={Boolean(error)}
            helperText={error || 'Press Enter to add a value'}
          />
        )}
      />
    );
  }

  return (
    <Autocomplete
      freeSolo
      size="small"
      options={options}
      loading={values.isLoading}
      loadingText={<NdeCommonLoader height={40} />}
      inputValue={condition.value || ''}
      onInputChange={(_, next, reason) => reason !== 'reset' && onChange(next)}
      onChange={(_, next) => onChange(next == null ? '' : String(next))}
      renderOption={(props, option) => (
        <SuggestionOption key={option} props={props} value={option} />
      )}
      renderInput={params => (
        <TextField
          {...params}
          placeholder={condition.param === 'event_name' ? 'Pick an event' : 'Type or pick a value'}
          error={Boolean(error)}
          helperText={error}
          inputProps={{ ...params.inputProps, 'aria-label': 'Value' }}
        />
      )}
    />
  );
};

const ValueField = ({ condition, eventName, error, onChange }) => {
  if (condition.type === 'boolean') {
    return (
      <TextField
        size="small"
        fullWidth
        disabled
        value="No value needed"
        inputProps={{ 'aria-label': 'Value' }}
      />
    );
  }
  if (condition.type === 'number') {
    return (
      <TextField
        size="small"
        fullWidth
        type="number"
        value={condition.value ?? ''}
        onChange={event => onChange(event.target.value)}
        error={Boolean(error)}
        helperText={error}
        placeholder="Enter a number"
        inputProps={{ 'aria-label': 'Value', inputMode: 'decimal' }}
      />
    );
  }
  if (condition.operator === 'matches_regex') {
    return (
      <TextField
        size="small"
        fullWidth
        value={condition.value || ''}
        onChange={event => onChange(event.target.value)}
        error={Boolean(error)}
        helperText={error || 'e.g. ^/thank-you(/.*)?$'}
        placeholder="Regular expression"
        inputProps={{ 'aria-label': 'Value', spellCheck: false }}
      />
    );
  }
  return (
    <TextValueField
      key={`${condition.param}:${condition.operator === 'one_of'}`}
      condition={condition}
      eventName={eventName}
      error={error}
      onChange={onChange}
    />
  );
};

const ConditionRow = ({
  condition,
  index,
  params,
  operators,
  eventName,
  errors,
  canRemove,
  onChange,
  onRemove,
}) => {
  const paramOptions = useMemo(() => {
    if (!condition.param || params.some(param => param.key === condition.param)) return params;
    // Keep a parameter that is no longer seen in recent data selectable.
    return [
      ...params,
      {
        key: condition.param,
        label: condition.param,
        group: 'Custom parameters',
        type: condition.type,
      },
    ];
  }, [params, condition.param, condition.type]);
  const selectedParam = paramOptions.find(param => param.key === condition.param) || null;
  const typeOperators = operators[condition.type] || [];
  const at = `conditions.${index}`;

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'flex-start' }}>
      <Box sx={{ flex: { md: '1.15 1 0' }, minWidth: 0 }}>
        <FieldLabel>Parameter</FieldLabel>
        <Autocomplete
          size="small"
          disableClearable
          options={paramOptions}
          groupBy={option => option.group}
          getOptionLabel={option => option.key}
          isOptionEqualToValue={(option, value) => option.key === value.key}
          value={selectedParam}
          onChange={(_, param) => {
            if (!param) return;
            const operator = (operators[param.type] || [])[0];
            onChange({
              ...condition,
              param: param.key,
              type: param.type,
              operator,
              value: defaultValueFor(param.type, operator),
            });
          }}
          renderOption={(props, option) => {
            const { key, ...rest } = props;
            return (
              <Box component="li" key={key} {...rest}>
                <Typography variant="body2" noWrap sx={{ minWidth: 0, flex: 1 }}>
                  {option.key}
                </Typography>
              </Box>
            );
          }}
          renderInput={inputParams => (
            <TextField
              {...inputParams}
              placeholder="Choose a parameter"
              error={Boolean(errors[`${at}.param`])}
              helperText={errors[`${at}.param`]}
              inputProps={{ ...inputParams.inputProps, 'aria-label': 'Parameter' }}
            />
          )}
        />
      </Box>

      <Box sx={{ flex: { md: '0.85 1 0' }, minWidth: 0 }}>
        <FieldLabel>Operator</FieldLabel>
        <TextField
          select
          size="small"
          fullWidth
          value={typeOperators.includes(condition.operator) ? condition.operator : ''}
          onChange={event =>
            onChange({
              ...condition,
              operator: event.target.value,
              value: convertValue(condition, event.target.value),
            })
          }
          error={Boolean(errors[`${at}.operator`])}
          helperText={errors[`${at}.operator`]}
          inputProps={{ 'aria-label': 'Operator' }}
        >
          {typeOperators.map(operator => (
            <MenuItem key={operator} value={operator}>
              {OPERATOR_LABELS[operator] || operator}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Box sx={{ flex: { md: '1.4 1 0' }, minWidth: 0 }}>
        <FieldLabel>Value</FieldLabel>
        <ValueField
          condition={condition}
          eventName={eventName}
          error={errors[`${at}.value`]}
          onChange={value => onChange({ ...condition, value })}
        />
        {condition.type === 'string' && (
          <FormControlLabel
            sx={{ mt: 0.25, ml: 0, '& .MuiFormControlLabel-label': { fontSize: 13 } }}
            control={
              <Checkbox
                size="small"
                checked={condition.ignoreCase !== false}
                onChange={event => onChange({ ...condition, ignoreCase: event.target.checked })}
                sx={{ p: 0.5 }}
              />
            }
            label="Ignore case"
          />
        )}
      </Box>

      <Box sx={{ pt: { md: 3 }, alignSelf: { xs: 'flex-end', md: 'flex-start' } }}>
        <Tooltip title={canRemove ? 'Remove condition' : 'At least one condition is required'}>
          <span>
            <IconButton
              size="small"
              aria-label="Remove condition"
              disabled={!canRemove}
              onClick={onRemove}
            >
              <HighlightOffIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
    </Stack>
  );
};

export default memo(ConditionRow);
