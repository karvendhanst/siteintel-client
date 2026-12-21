import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';

const PAGE_PRESETS = [25, 100, 250, 500];

export default function HeroLauncher({ onStarted }) {
  const [url, setUrl] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [maxPages, setMaxPages] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please enter a domain name or URL (e.g. example.com).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      await onStarted({
        url: normalizedUrl,
        maxPages,
        lighthouse: {
          mode: 'sample',
          strategies: ['mobile', 'desktop'],
        },
      });
      setUrl('');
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
        // background: (theme) =>
        //   theme.palette.mode === 'dark'
        //     ? 'linear-gradient(135deg, rgba(79,70,229,0.16) 0%, rgba(15,23,42,0.95) 60%)'
        //     : 'linear-gradient(135deg, rgba(79,70,229,0.06) 0%, rgba(255,255,255,1) 60%)',
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            {/* <Typography variant="h3" sx={{ fontWeight: 600, lineHeight: 1.3 }} gutterBottom>
              Start with a domain
            </Typography> */}
           <Typography
  variant="h3"
  gutterBottom
  sx={{
    fontWeight: 700,
    lineHeight: 1.3,
    display: 'inline-block',
    backgroundImage: 'linear-gradient(90deg, #6D28D9 0%, #4F46E5 45%, #0EA5E9 100%)',
    backgroundSize: '100%',
    backgroundRepeat: 'no-repeat',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'transparent',
   fontFamily: "Kenia"
  }}
>
  Enter domain to inspect.
</Typography>
          </Box>

          <Box component="form" onSubmit={handleSubmit}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} alignItems="center">
              <TextField
                fullWidth
                size="small"
                placeholder="Enter domain or URL (e.g. example.com or https://example.com)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={submitting}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LanguageIcon color="primary" fontSize="small" />
                    </InputAdornment>
                  ),
                  sx: {
                    height: 38,
                    fontSize: '0.8125rem',
                  },
                }}
                sx={{
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                }}
              />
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
                disabled={submitting}
                sx={{ height: 38, px: 2.5, whiteSpace: 'nowrap' }}
              >
                {submitting ? 'Starting…' : 'Run Audit'}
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
