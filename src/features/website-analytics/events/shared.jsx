import { memo } from 'react';
import { OPERATOR_LABELS } from './eventConstants';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

const valueText = condition => {
  if (condition.type === 'boolean') return '';
  if (Array.isArray(condition.value)) return condition.value.join(', ');
  return String(condition.value ?? '');
};

export const ConditionChip = memo(function ConditionChip({ condition }) {
  return (
    <Chip
      size="small"
      variant="outlined"
      label={
        <Box component="span" sx={{ display: 'inline-flex', gap: 0.5, minWidth: 0 }}>
          <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {condition.param}
          </Box>
          <span>{OPERATOR_LABELS[condition.operator] || condition.operator}</span>
          {valueText(condition) && (
            <Box
              component="span"
              sx={{ color: 'primary.main', overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {valueText(condition)}
            </Box>
          )}
        </Box>
      }
      sx={{ maxWidth: '100%', borderRadius: '16px' }}
    />
  );
});

export const ConfirmDialog = memo(function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  danger = false,
  pending = false,
  onConfirm,
  onClose,
}) {
  return (
    <Dialog open={open} onClose={pending ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontSize: 16, fontWeight: 600 }}>{title}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={pending}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
});
