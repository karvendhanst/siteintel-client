import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';

const PAGE_PRESETS = [25, 100, 250, 500];

export default function HeroLauncher({ onStarted }) {
  const [showOptions, setShowOptions] = useState(false);
  const [maxPages, setMaxPages] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onStarted({
        maxPages,
        lighthouse: {
          mode: 'sample',
          strategies: ['mobile', 'desktop'],
        },
      });
    } catch (err) {
      setError(err.message || 'Failed to start audit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 1,
        borderWidth: 1,
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography component="h1" variant="body1" fontWeight={500}>Site Audit</Typography>
          </Box>

          <Box component="form" onSubmit={handleSubmit}>
            <Stack direction="row" spacing={1.25} alignItems="center" useFlexGap flexWrap="wrap">
              <Button
                type="button"
                variant="outlined"
                size="small"
                onClick={() => setShowOptions((v) => !v)}
                sx={{ height: 38, px: 2, whiteSpace: 'nowrap' }}
              >
                Options
              </Button>
              <Button
                type="submit"
                variant="contained"
                size="small"
                loading={submitting}
                sx={{ height: 38, px: 2.5, whiteSpace: 'nowrap' }}
              >
                Run Audit
              </Button>
            </Stack>

            <Collapse in={showOptions}>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2.5}
                sx={{
                  mt: 2.5,
                  pt: 2.5,
                  borderTop: '1px solid',
                  borderColor: 'divider',
                }}
                alignItems={{ xs: 'stretch', md: 'center' }}
              >
                <FormControl size="small" sx={{ minWidth: 170 }}>
                  <InputLabel>Max Pages</InputLabel>
                  <Select
                    label="Max Pages"
                    value={maxPages}
                    onChange={(e) => setMaxPages(Number(e.target.value))}
                  >
                    {PAGE_PRESETS.map((n) => (
                      <MenuItem key={n} value={n}>
                        {n} pages
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
            </Collapse>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}
