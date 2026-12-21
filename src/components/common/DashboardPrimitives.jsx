import NdeCommonLoader from '../../loader/NdeCommonLoader';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

export const KpiCard = ({ label, value, subtitle, icon, loading = false, tone = 'default' }) => {
  const accentColor =
    tone === 'success'
      ? 'success.main'
      : tone === 'warning'
        ? 'warning.main'
        : tone === 'error'
          ? 'error.main'
          : 'primary.main';

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={500} sx={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {label}
            </Typography>
            {loading ? (
              <NdeCommonLoader height={32} />
            ) : (
              <Typography variant="body1" fontWeight={500} sx={{ mt: 0.5, lineHeight: 1.2 }}>
                {value}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {icon && (
            <Box
              sx={{
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 0.75,
                borderRadius: 1,
                bgcolor: 'action.hover',
              }}
            >
              {icon}
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export const EmptyState = ({ title, description, action }) => (
  <Card>
    <CardContent sx={{ py: 5, px: 3, textAlign: 'center' }}>
      <Typography variant="body2" fontWeight={500} gutterBottom>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: action ? 2.5 : 0 }}>
          {description}
        </Typography>
      )}
      {action}
    </CardContent>
  </Card>
);
