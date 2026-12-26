import { memo } from 'react';
import { Box, Divider, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { FILTER_OPERATORS, WEB_DIMENSIONS } from '../constants';
import useWebFilters from '../hooks/useWebFilters';
import { DimensionIcon } from './DimensionLabel';

const OPERATOR_LABELS = { is: 'Is', is_not: 'Is not', contains: 'Contains' };
const operatorLabel = value =>
  OPERATOR_LABELS[value] || FILTER_OPERATORS.find(option => option.value === value)?.label;

const FilterChip = ({ filter, onRemove }) => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={0.75}
    sx={{
      pl: 1.5,
      pr: 0.5,
      py: 0.5,
      borderRadius: 1,
      bgcolor: 'action.hover',
      minWidth: 0,
      maxWidth: 'min(360px, 100%)',
      flexShrink: 0,
    }}
  >
    <Typography variant="body2" fontWeight={500} noWrap>
      {WEB_DIMENSIONS[filter.dimension].label}
    </Typography>
    <Typography variant="body2" color="text.secondary" noWrap>
      {operatorLabel(filter.operator)}
    </Typography>
    <DimensionIcon dimension={filter.dimension} value={filter.value} />
    <Typography variant="body2" fontWeight={500} noWrap title={filter.value} sx={{ minWidth: 0 }}>
      {filter.value}
    </Typography>
    <IconButton
      size="small"
      onClick={onRemove}
      aria-label={`Remove ${WEB_DIMENSIONS[filter.dimension].label} filter`}
      sx={{ ml: 0.5 }}
    >
      <CloseIcon sx={{ fontSize: 16 }} />
    </IconButton>
  </Stack>
);

const FilterChips = () => {
  const { filters, removeFilter, clearFilters } = useWebFilters();
  if (!filters.length) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        left: '50%',
        bottom: 'calc(var(--dock-height, 0px) + 12px)',
        transform: 'translateX(-50%)',
        zIndex: theme => theme.zIndex.drawer - 1,
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <Paper
        elevation={8}
        role="region"
        aria-label="Active filters"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1,
          borderRadius: 1,
          border: '1px solid',
          borderColor: 'divider',
          flexWrap:'wrap',maxHeight:'32dvh',overflowY:'auto',
        }}
      >
        {filters.map(filter => (
          <FilterChip
            key={filter.dimension}
            filter={filter}
            onRemove={() => removeFilter(filter.dimension)}
          />
        ))}
        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
        <Tooltip title="Clear all filters">
          <IconButton size="small" onClick={clearFilters} aria-label="Clear all filters">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Paper>
    </Box>
  );
};

export default memo(FilterChips);
