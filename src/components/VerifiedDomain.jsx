import { MenuItem, TextField, Typography } from '@mui/material';
import { useWebsites } from '../contexts/WebsiteContext';

export default function VerifiedDomain({ inline = false }) {
  const { verified, selectedWebsite, selectWebsite } = useWebsites();
  const sx = { minWidth: 0, mb: inline ? 0 : 2 };
  if (verified.length === 1) return (
    <Typography variant="body2" title={selectedWebsite.host} noWrap={inline}
      sx={{ ...sx, overflowWrap: 'anywhere' }}>{selectedWebsite.host}</Typography>
  );
  return (
    <TextField select size="small" label="Verified domain" value={selectedWebsite.domainId}
      onChange={e => selectWebsite(e.target.value)} sx={{ ...sx, width: '100%', maxWidth: 320 }}>
      {verified.map(w => <MenuItem key={w.domainId} value={w.domainId}>{w.host}</MenuItem>)}
    </TextField>
  );
}
