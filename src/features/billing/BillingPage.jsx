import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link, useSearchParams } from 'react-router-dom';
import { useWebsites } from '../../contexts/WebsiteContext';
import { createAnalyticsClient } from '../../services/analyticsHttp';
import NdeCommonLoader from '../../loader/NdeCommonLoader';
import { fetchProducts, Plan, singleDescription } from '../public/Pricing';
import { loadCheckout, money, openCheckout, receipt } from './checkout';

const api = createAnalyticsClient();
const quiet = { showErrorToast: false };
const date = value => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1.5, py: 1.5 };
const meters = { auditRuns: 'Site audits', lighthouseRuns: 'Lighthouse reports',
  analyticsPageviews: 'Pageviews', analyticsEvents: 'Events' };

function Section({ title, children }) {
  return <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
    {title && <Typography component="h2" variant="body1" fontWeight={500} mb={1}>{title}</Typography>}
    {children}
  </Paper>;
}

function Results({ query, children }) {
  if (query.isLoading) return <NdeCommonLoader height={72} />;
  if (query.isError) return <Alert severity="warning" action={<Button onClick={() => query.refetch()}>Retry</Button>}>
    Couldn’t load this section.</Alert>;
  return children(query.data);
}

function Allowances({ product, remaining }) {
  const { limits, features } = product;
  const entries = Object.entries(meters).filter(([key]) => limits[key] > 0);
  const details = [];
  if (features.siteAudit) details.push(['Pages per audit', limits.pagesPerAudit], ['Concurrent audits', limits.concurrentAudits]);
  if (features.analytics) details.push(['Data retention', limits.retentionDays + ' days']);
  if (features.csvExport) details.push(['CSV export', 'Included']);
  if (features.reportDownload) details.push(['Report downloads', 'Included']);
  const terms = <Stack component="dl" spacing={1} sx={{ m: 0, mt: 1.5, maxWidth: 400 }}>
    {details.map(([label, value]) => <Stack key={label} direction="row" justifyContent="space-between" gap={1}>
      <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0 }}>{value}</Typography>
    </Stack>)}
  </Stack>;
  return <>
    {remaining && <Typography variant="body2" color="text.secondary" mb={1.5}>Remaining usage</Typography>}
    <Box sx={{ display: 'grid', columnGap: 3, rowGap: 2, my: 1.5,
      gridTemplateColumns: remaining ? 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' : '1fr' }}>
      {entries.map(([key, label]) => {
        const total = limits[key];
        const left = remaining?.[key];
        return <Box key={key}>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" flexWrap="wrap" gap={0.75}>
            <Typography variant="body2">{label}</Typography>
            <Typography component="span" variant="body2" fontWeight={500} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {remaining ? <>
                {left.toLocaleString()}
                <Box component="span" color="text.secondary" fontWeight={400}> / {total.toLocaleString()}</Box>
              </> : total.toLocaleString()}
            </Typography>
          </Stack>
          {remaining && <Box role="meter" aria-label={label + ' remaining'} aria-valuenow={left}
            aria-valuemin={0} aria-valuemax={total} sx={{ mt: 1, height: 5, bgcolor: 'action.selected', borderRadius: 1, overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: (left / total * 100) + '%', bgcolor: 'primary.main' }} />
          </Box>}
        </Box>;
      })}
    </Box>
    {details.length > 0 && (remaining ?
      <Box component="details" sx={{ mt: 2.5, '& summary': { cursor: 'pointer', color: 'primary.main', width: 'fit-content', typography: 'body2' } }}>
        <summary>Plan details</summary>{terms}
      </Box> : terms)}
  </>;
}

function History({ page, setPage, hideEmpty }) {
  const query = useQuery({
    queryKey: ['billing', 'history', page], retry: false,
    queryFn: async ({ signal }) => (await api.get('/billing/payments', { page }, signal, quiet)).data,
  });
  if (hideEmpty && !query.isError && !query.data?.payments.length) return null;
  return <Section title="Payment history">
    <Results query={query}>{({ payments, hasMore }) => <>
      {!payments.length && <Typography variant="body2" color="text.secondary">
        Your payments and receipts will appear here after checkout.</Typography>}
      <Stack divider={<Divider />}>{payments.map(item =>
        <Box key={item.paymentId} sx={row}>
          <Box flex="1 1 200px">
            <Typography variant="body2">{item.product.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {item.state === 'paid' ? 'Paid' : 'Refunded'} · {date(item.refundedAt || item.paidAt)}
            </Typography>
          </Box>
          <Typography variant="body2">{money(item.product.amountPaise)}</Typography>
          <Button component="a" download={'SiteIntel-' + item.paymentId + '.txt'}
            href={'data:text/plain;charset=utf-8,' + encodeURIComponent(receipt(item))}>Download receipt</Button>
        </Box>)}</Stack>
      {(page > 1 || hasMore) && <Stack direction="row" justifyContent="end">
        <Button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button disabled={!hasMore} onClick={() => setPage(page + 1)}>Next</Button>
      </Stack>}
    </>}</Results>
  </Section>;
}

export default function BillingPage() {
  const { verified, selectedDomainId, selectWebsite, loadingWebsites, websiteError, refreshWebsites } = useWebsites();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [offer, setOffer] = useState(null);
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');
  const request = useRef(null);
  const access = useQuery({
    queryKey: ['billing', 'access', selectedDomainId], enabled: !!selectedDomainId, retry: false,
    queryFn: async ({ signal }) => (await api.get('/analytics/domains/' + selectedDomainId + '/access', {}, signal, quiet)).data,
  });
  const [params, setParams] = useSearchParams();
  const requested = params.get('offer');
  const [category, setCategory] = useState(null);
  const catalog = useQuery({
    enabled: Boolean(selectedDomainId && (requested || category)),
    queryKey: ['public', 'products'], queryFn: fetchProducts, staleTime: 60000, retry: false });
  const refresh = () => client.invalidateQueries({ queryKey: ['billing'] });

  function closeDialog() {
    if (busy) return;
    setCategory(null);
    setOffer(null);
    if (requested) setParams({}, { replace: true });
  }

  function review(product) {
    setIds([selectedDomainId]);
    setOffer(product);
    setError('');
    request.current = null;
  }

  useEffect(() => {
    if (!requested || !selectedDomainId || !catalog.data) return;
    const product = catalog.data.find(p => p.code === requested && p.checkoutEnabled);
    if (product) {
      setIds([selectedDomainId]);
      setOffer(product);
      request.current = null;
    } else {
      setMessage(['info', 'This offer is unavailable. Choose a different purchase.']);
    }
    setParams({}, { replace: true });
  }, [requested, selectedDomainId, catalog.data, setParams]);

  async function pay() {
    if (busy || !ids.length) return;
    setBusy(true);
    setError('');
    let submitted = false;
    try {
      await loadCheckout();
      request.current ||= crypto.randomUUID();
      const { data } = await api.post('/billing/orders', {
        code: offer.code, version: offer.version, domainIds: ids, requestId: request.current,
      }, quiet);
      const proof = await openCheckout(data, offer);
      if (!proof) return;
      submitted = true;
      const result = await api.post('/billing/verify', proof, quiet);
      const state = result.data.state;
      setMessage(state === 'paid' ? ['success', 'Payment confirmed. Your access is active.']
        : state === 'failed' ? ['error', 'Payment failed. No access was added.']
        : state === 'refunded' ? ['info', 'This payment was refunded.']
        : ['info', 'Payment confirmation is pending. Refresh your history before paying again.']);
    } catch (err) {
      if (submitted) setMessage(['warning', 'Payment confirmation is delayed. Check your history before retrying.']);
      else setError(err.response?.data?.message || err.message);
    } finally {
      if (submitted) {
        setOffer(null);
        setCategory(null);
        setPage(1);
        refresh();
      }
      setBusy(false);
    }
  }

  return <Stack spacing={2}>
    <Box sx={{ ...row, py: 0 }}>
      <Box>
        <Typography component="h1" variant="body1" fontWeight={500}>Usage &amp; Billing</Typography>
        <Typography variant="body2" color="text.secondary">One-time purchases and prepaid access. No automatic renewal.</Typography>
      </Box>
      {selectedDomainId && <Button onClick={refresh}>Refresh</Button>}
    </Box>
    {message && <Alert severity={message[0]} onClose={() => setMessage(null)}>{message[1]}</Alert>}
    <Section title={selectedDomainId ? null : "Verify a website to get started"}>
      {loadingWebsites ? <NdeCommonLoader height={72} /> : websiteError ?
        <Button onClick={() => refreshWebsites()}>Retry loading websites</Button> :
        !selectedDomainId ? <>
          <Typography variant="body2">Verify a domain to view usage and purchase access.</Typography>
          <Button component={Link} to="/websites" variant="contained" sx={{ mt: 2 }}>Register domain</Button>
        </> : <>
          {verified.length === 1 ?
            <Typography variant="body1" component="h2" fontWeight={500} sx={{ overflowWrap: 'anywhere' }}>{verified[0].host}</Typography> :
          <TextField select size="small" label="Verified website" value={selectedDomainId}
            onChange={e => selectWebsite(e.target.value)} sx={{ width: '100%', maxWidth: 360, my: 1 }}>
            {verified.map(site => <MenuItem key={site.domainId} value={site.domainId}>{site.host}</MenuItem>)}
          </TextField>}
          <Divider sx={{ my: 2 }} />
          <Results query={access}>{items => {
            const active = items.filter(item => item.active && (!item.expiresAt || Date.parse(item.expiresAt) > Date.now()));
            return active.length ? <Stack divider={<Divider />}>{active.map((item, index) =>
              <Box key={index} sx={{ '& + &': { mt: 2 }, py: 0.5 }}>
                <Stack direction="row" alignItems="baseline" justifyContent="space-between" flexWrap="wrap" gap={0.5} mb={2}>
                  <Typography variant="body1" fontWeight={500}>{item.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.expiresAt ? 'Valid until ' + date(item.expiresAt) : 'No expiry'}
                  </Typography>
                </Stack>
                {item.websiteCount > 1 && <Typography variant="body2" color="text.secondary">Shared across {item.websiteCount} websites</Typography>}
                <Allowances product={item} remaining={item.remaining} />
              </Box>)}</Stack> : <Typography variant="body2" color="text.secondary">
                {items.length && !items[0].revoked && items[0].expiresAt ? 'Access ended on ' + date(items[0].expiresAt) + '. ' : 'No active access. '}
                Buy a single service or choose a prepaid pass.</Typography>;
          }}</Results>
          <Divider sx={{ my: 2 }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.25} justifyContent="flex-end">
            <Button variant="outlined" onClick={() => setCategory('one_time')}>Buy additional usage</Button>
            <Button variant="contained" onClick={() => setCategory('pass')}>Upgrade or renew</Button>
          </Stack>
        </>}
    </Section>
    <History page={page} setPage={setPage} hideEmpty={!selectedDomainId} />
    <Dialog open={Boolean(selectedDomainId && (offer || category || requested))} onClose={closeDialog}
      PaperProps={{ sx: { m: { xs: 1.5, sm: 4 }, width: { xs: 'calc(100% - 24px)', sm: '100%' },
        '& .MuiDialogTitle-root': { typography: 'body1', fontWeight: 500, px: 2.5, py: 2 },
        '& .MuiDialogContent-root': { px: 2.5 },
        '& .MuiDialogActions-root': { px: 2.5, py: 1.75, gap: 1 } } }}
      fullWidth maxWidth={offer ? 'xs' : category === 'pass' ? 'md' : 'sm'}>
      {!offer && (category || requested) && <>
        <DialogTitle>{requested ? 'Review purchase' : category === 'pass' ? 'Compare prepaid passes' : 'Buy additional usage'}</DialogTitle>
        <DialogContent dividers>
          <Results query={catalog}>{products => {
            if (requested) return null;
            const options = products.filter(p => p.checkoutEnabled && p.type === category);
            if (!options.length) return <Typography variant="body2">
              Checkout is currently unavailable. <Button component={Link} to="/pricing">View pricing</Button>
            </Typography>;
            if (category === 'pass') return <>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Share limits across selected websites. Renew manually.
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0,1fr))' } }}>
                {options.map(p => <Plan key={p.code} product={p} action={
                  <Button variant="contained" onClick={() => review(p)}>
                    {access.data?.some(item => item.code === p.code) ? 'Renew pass' : 'Choose pass'}
                  </Button>
                } />)}
              </Box>
            </>;
            return <Stack divider={<Divider />}>{options.map(p =>
              <Box key={p.code} sx={{ ...row, py: 2 }}>
                <Box flex="1 1 220px">
                  <Typography variant="body2" fontWeight={500} mb={0.5}>{p.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{singleDescription(p)}</Typography>
                </Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                  <Typography variant="body2" fontWeight={500}>{money(p.amountPaise)}</Typography>
                  <Button size="small" variant="outlined" onClick={() => review(p)}>Review purchase</Button>
                </Stack>
              </Box>)}</Stack>;
          }}</Results>
        </DialogContent>
        <DialogActions><Button onClick={closeDialog}>Close</Button></DialogActions>
      </>}
      {offer && <>
        <DialogTitle>Review purchase</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} py={0.5}>
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" gap={2}>
                <Typography variant="body1" fontWeight={500}>{offer.name}</Typography>
                <Typography variant="body1" fontWeight={500}>{money(offer.amountPaise)}</Typography>
              </Stack>
              {offer.type === 'one_time' ?
                <Typography variant="body2" color="text.secondary" mt={0.5}>{singleDescription(offer)}</Typography> :
                <Box component="details" mt={1} sx={{ '& summary': { cursor: 'pointer', typography: 'body2', color: 'primary.main' } }}>
                  <summary>Included usage</summary>
                  <Allowances product={offer} />
                </Box>}
            </Box>
            {offer.scope === 'account' ? <Box>
              <Typography variant="body2" color="text.secondary">
                Select up to {offer.limits.websites} websites to share this pass
              </Typography>
              <Stack mt={0.5}>{verified.map(({ domainId, host }) =>
                <FormControlLabel key={domainId} label={<Typography variant="body2">{host}</Typography>}
                  sx={{ overflowWrap: 'anywhere', mr: 0 }}
                  control={<Checkbox size="small" checked={ids.includes(domainId)} disabled={busy ||
                    (!ids.includes(domainId) && ids.length >= offer.limits.websites)}
                    onChange={e => {
                      request.current = null;
                      setIds(e.target.checked ? [...ids, domainId] : ids.filter(id => id !== domainId));
                    }} />} />)}</Stack>
            </Box> : <Stack direction="row" justifyContent="space-between" gap={1} flexWrap="wrap">
              <Typography variant="body2" color="text.secondary">Website</Typography>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {verified.find(site => site.domainId === ids[0])?.host}
              </Typography>
            </Stack>}
            {offer.validityDays && <Typography variant="body2" color="text.secondary">
              {offer.type === 'pass' ? offer.validityDays + ' days from payment. No automatic renewal.' : 'No automatic renewal.'}
              {access.data?.some(item => item.code === offer.code && item.active) && ' This purchase starts immediately, even if you have time left.'}
            </Typography>}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setOffer(null)}>{category ? 'Back' : 'Cancel'}</Button>
          <Button variant="contained" disabled={busy || !ids.length || ids.some(id => !verified.some(site => site.domainId === id))} onClick={pay}>
            {busy ? 'Processing…' : 'Pay ' + money(offer.amountPaise)}
          </Button>
        </DialogActions>
      </>}
    </Dialog>
  </Stack>;
}
