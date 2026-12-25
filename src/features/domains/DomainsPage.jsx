import { responsiveTable } from '../../components/responsiveTable';
import { useLocation } from 'react-router-dom';
import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { domainsApi } from '../../services/domainsApi';
import { WidgetLoading } from '../../components';

const STATUS_COLOR = {
  verified: 'success',
  pending: 'warning',
  failed: 'error',
};

const copyText = async (text, label = 'Copied') => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} to clipboard`);
  } catch {
    toast.error('Failed to copy');
  }
};

const CodeBlock = ({ value, label }) => (
  <Box sx={{ bgcolor: 'grey.900', color: 'grey.100', borderRadius: 1, overflow: 'hidden' }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between"
      sx={{ px: 1.5, py: 0.5, borderBottom: '1px solid', borderColor: 'grey.800' }}>
      <Typography variant="caption" color="grey.300">{label}</Typography>
      <Button size="small" startIcon={<ContentCopyIcon />} aria-label={`Copy ${label}`}
        onClick={() => copyText(value, label)} sx={{ color: 'grey.100' }}>Copy</Button>
    </Stack>
    <Box component="pre" sx={{ m: 0, p: 1.5, fontFamily: 'ui-monospace, Consolas, monospace',
      fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
      <code>{value}</code>
    </Box>
  </Box>
);

const DomainSetupDialog = ({ domainId, onClose }) => {
  const queryClient = useQueryClient();
  const [methodTab, setMethodTab] = useState('dns_txt');

  const detailQuery = useQuery({
    queryKey: ['domains', 'detail', domainId],
    queryFn: () => domainsApi.get(domainId),
    enabled: Boolean(domainId),
  });

  const scriptQuery = useQuery({
    queryKey: ['domains', 'script', domainId],
    queryFn: () => domainsApi.trackingScript(domainId),
    enabled: Boolean(domainId),
  });

  const verifyMutation = useMutation({
    mutationFn: (method) => domainsApi.verify(domainId, method),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['domains'] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'web', 'context'] });
      if (res?.data?.verified) {
        toast.success('Domain ownership verified!');
      } else {
        toast.error(res?.data?.error || 'Verification failed. Please double-check your setup.');
      }
    },
  });

  const rotateMutation = useMutation({
    mutationFn: () => domainsApi.rotateKey(domainId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domains', 'script', domainId] });
      toast.success('Tracking key rotated. Update the script on your site.');
    },
  });

  const domain = detailQuery.data?.data;
  const verification = domain?.verification;
  const scriptData = scriptQuery.data?.data;

  return (
    <Dialog open={Boolean(domainId)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="body1" fontWeight={500}>
            {domain?.domainName || 'Domain Setup'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {domain?.host}
          </Typography>
        </Box>
        {domain && (
          <Chip
            size="small"
            color={STATUS_COLOR[domain.verificationStatus] || 'default'}
            label={domain.verificationStatus.toUpperCase()}
          />
        )}
      </DialogTitle>
      <DialogContent dividers>
        {detailQuery.isLoading ? (
          <WidgetLoading />
        ) : !domain ? (
          <Alert severity="error">Unable to load domain details.</Alert>
        ) : (
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" fontWeight={500} gutterBottom>
                1. Verify Domain Ownership
              </Typography>
              {domain.verificationStatus === 'verified' ? (
                <Alert icon={<CheckCircleOutlineIcon />} severity="success">
                  Verified on {new Date(domain.verifiedAt).toLocaleString()} via{' '}
                  <strong>{domain.verificationMethod}</strong>.
                </Alert>
              ) : (
                <>
                  {domain.verificationError && (
                    <Alert severity="error" sx={{ mb: 1.5 }}>
                      {domain.verificationError}
                    </Alert>
                  )}
                  <Tabs variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
                    value={methodTab}
                    onChange={(_e, next) => setMethodTab(next)}
                    sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
                  >
                    <Tab value="dns_txt" label="DNS TXT (Recommended)" />
                    <Tab value="meta_tag" label="HTML Meta Tag" />
                    <Tab value="well_known" label="Well-Known File" />
                  </Tabs>

                  {methodTab === 'dns_txt' && verification?.dns_txt && (
                    <Stack spacing={1.25}>
                      <Typography variant="body2" color="text.secondary">
                        Add a <strong>TXT</strong> record to your DNS provider with the host and
                        value below:
                      </Typography>
                      <Typography variant="caption" fontWeight={500}>
                        Host / Name (or use root domain {verification.dns_txt.alternateHost})
                      </Typography>
                      <CodeBlock value={verification.dns_txt.host} label="DNS host" />
                      <Typography variant="caption" fontWeight={500}>
                        Value
                      </Typography>
                      <CodeBlock value={verification.dns_txt.value} label="DNS TXT value" />
                    </Stack>
                  )}

                  {methodTab === 'meta_tag' && verification?.meta_tag && (
                    <Stack spacing={1.25}>
                      <Typography variant="body2" color="text.secondary">
                        Paste this tag inside the <code>&lt;head&gt;</code> section of{' '}
                        <strong>{verification.meta_tag.url}</strong>:
                      </Typography>
                      <CodeBlock value={verification.meta_tag.tag} label="Meta tag" />
                    </Stack>
                  )}

                  {methodTab === 'well_known' && verification?.well_known && (
                    <Stack spacing={1.25}>
                      <Typography variant="body2" color="text.secondary">
                        Create a plain text file accessible at{' '}
                        <strong>{verification.well_known.url}</strong> containing:
                      </Typography>
                      <CodeBlock value={verification.well_known.content} label="File content" />
                    </Stack>
                  )}

                  <Box sx={{ mt: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={<VerifiedUserOutlinedIcon />}
                      loading={verifyMutation.isPending}
                      onClick={() => verifyMutation.mutate(methodTab)}
                    >
                      Verify Domain Now
                    </Button>
                  </Box>
                </>
              )}
            </Box>

            <Divider />

            <Box>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mb: 1,
                }}
              >
                <Typography variant="subtitle2" fontWeight={500}>
                  2. Install Tracking Script
                </Typography>
                <Button
                  size="small"
                  startIcon={<RefreshIcon />}
                  loading={rotateMutation.isPending}
                  onClick={() => rotateMutation.mutate()}
                >
                  Rotate Key
                </Button>
              </Box>
              {domain.verificationStatus !== 'verified' && (
                <Alert severity="warning" sx={{ mb: 1.5 }}>
                  You can install this script now, but incoming events will be rejected until
                  ownership is verified and an Analytics trial or purchase is active.
                </Alert>
              )}
              {scriptData?.trackingScript ? (
                <Stack spacing={1.5}>
                  {/src="https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/"]/i.test(scriptData.trackingScript) && (
                    <Alert severity="warning">
                      Local testing only. Set ANALYTICS_SERVER_URL to your public HTTPS endpoint and restart the API before copying.
                    </Alert>
                  )}
                  <CodeBlock value={scriptData.trackingScript} label="Add once inside <head>" />
                  <Typography variant="body2">
                    After the script loads, call this when a visitor accepts analytics. First consent reloads the page.
                  </Typography>
                  <CodeBlock value="window.SiteIntel?.grantConsent?.();" label="Consent callback" />
                  <Typography variant="body2" color="text.secondary">
                    To test, accept analytics, switch tabs and refresh Analytics.
                  </Typography>
                </Stack>
              ) : (
                <WidgetLoading height={80} />
              )}
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

const RegisterDomainDialog = ({ open, onClose, onCreated }) => {
  const queryClient = useQueryClient();
  const [domainName, setDomainName] = useState('');
  const [domainUrl, setDomainUrl] = useState('');
  const [verificationMethod, setVerificationMethod] = useState('dns_txt');

  const mutation = useMutation({
    mutationFn: domainsApi.register,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['domains'] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'web', 'context'] });
      toast.success('Domain registered. Verify ownership to enable analytics and audits.');
      setDomainName('');
      setDomainUrl('');
      onClose();
      onCreated(res?.data?.domainId);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate({ domainName, domainUrl, verificationMethod });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Register domain</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Website Name"
              placeholder="My Marketing Site"
              value={domainName}
              onChange={(e) => setDomainName(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Domain URL"
              placeholder="example.com"
              value={domainUrl}
              onChange={(e) => setDomainUrl(e.target.value)}
              required
              fullWidth
              helperText="Protocol and www. are normalized automatically."
            />
            <FormControl fullWidth>
              <InputLabel>Preferred Verification Method</InputLabel>
              <Select
                label="Preferred Verification Method"
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
              >
                <MenuItem value="dns_txt">DNS TXT Record</MenuItem>
                <MenuItem value="meta_tag">HTML Meta Tag</MenuItem>
                <MenuItem value="well_known">Well-Known File</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={mutation.isPending}>
            Register Domain
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

const DomainsPage = () => {
  const queryClient = useQueryClient();
  const [registerOpen, setRegisterOpen] = useState(false);
  const { state } = useLocation();
  const [selectedDomainId, setSelectedDomainId] = useState(state?.setupDomainId || null);

  const domainsQuery = useQuery({
    queryKey: ['domains', 'list'],
    queryFn: domainsApi.list,
    staleTime: 30_000,
  });

  const deleteMutation = useMutation({
    mutationFn: (domainId) => domainsApi.remove(domainId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domains'] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'web', 'context'] });
      toast.success('Domain removed');
    },
  });

  const domains = domainsQuery.data?.data || [];

  return (
    <Box sx={{ p: { xs: 0, lg: 3 }, maxWidth: 1200, mx: 'auto', width: '100%' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Box>
          <Typography component="h1" variant="body1" fontWeight={500}>
            Domain Registration
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Register and verify websites for free. Choose a trial or purchase in Billing & Usage.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setRegisterOpen(true)}
        >
          Add Domain
        </Button>
      </Box>

      {domainsQuery.isLoading ? (
        <WidgetLoading />
      ) : !domains.length ? (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 4 }, textAlign: 'center', borderRadius: 1 }}>
          <Typography variant="body2" fontWeight={500} gutterBottom>
            No domains registered yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Register your first website domain to start verifying ownership and collecting analytics.
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setRegisterOpen(true)}>
            Register Domain
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1 }}>
          <Table sx={responsiveTable(["","Host","Status","Method",""], 'md')}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Host</TableCell>
                <TableCell>Verification Status</TableCell>
                <TableCell>Method</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {domains.map((domain) => (
                <TableRow key={domain.domainId} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{domain.domainName}</TableCell>
                  <TableCell>{domain.host}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={STATUS_COLOR[domain.verificationStatus] || 'default'}
                      label={domain.verificationStatus}
                    />
                  </TableCell>
                  <TableCell>{domain.verificationMethod}</TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => setSelectedDomainId(domain.domainId)}
                      sx={{ mr: 1 }}
                    >
                      {domain.verificationStatus === 'verified' ? 'Setup / Script' : 'Verify'}
                    </Button>
                    <Tooltip title="Delete domain">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          if (window.confirm(`Remove domain "${domain.host}"?`)) {
                            deleteMutation.mutate(domain.domainId);
                          }
                        }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <RegisterDomainDialog
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onCreated={(id) => id && setSelectedDomainId(id)}
      />
      <DomainSetupDialog
        domainId={selectedDomainId}
        onClose={() => setSelectedDomainId(null)}
      />
    </Box>
  );
};

export default DomainsPage;
