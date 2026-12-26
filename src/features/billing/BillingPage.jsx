import SetupState from '../../components/SetupState';
import OtpInput from '../../components/OtpInput';
import { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link, useSearchParams } from 'react-router-dom';
import { useWebsites } from '../../contexts/WebsiteContext';
import { createAnalyticsClient } from '../../services/analyticsHttp';
import NdeCommonLoader from '../../loader/NdeCommonLoader';
import { fetchProducts, ProductDetails, canBuy, showOffer, isBundle } from '../public/Pricing';
import { loadCheckout, money, openCheckout, receipt } from './checkout';

const api = createAnalyticsClient();
const quiet = { showErrorToast: false };
const date = value => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1.5, py: 1.5 };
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

function History({ page, setPage, hideEmpty, domainId }) {
  const query = useQuery({
    queryKey: ['billing', 'history', domainId, page], retry: false,
    queryFn: async ({ signal }) => (await api.get('/billing/payments', { page, domainId }, signal, quiet)).data,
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
  const { selectedDomainId, selectedWebsite, websites, verified, selectWebsite, loadingWebsites, websiteError } = useWebsites();
  if (loadingWebsites) return <NdeCommonLoader height={120}/>;
  if (websiteError) return <Alert severity="error">Could not load websites.</Alert>;
  return <Stack spacing={2}>
    {!selectedDomainId ? <>
      <SetupState kind="billing" pending={websites[0]?.host}/>
      <AccountHistory/>
    </> : <>
      <TextField select label="Verified website" size="small" value={selectedDomainId}
        onChange={e=>selectWebsite(e.target.value)} sx={{maxWidth:360}}>
        {verified.map(w=><MenuItem value={w.domainId} key={w.domainId}>{w.host}</MenuItem>)}
      </TextField>
      <WebsiteBilling key={selectedDomainId} site={selectedWebsite} count={websites.length}/>
    </>}
  </Stack>;
}

function AccountHistory({domainId}) {
  const [page,setPage] = useState(1);
  return <History hideEmpty={!domainId} domainId={domainId} page={page} setPage={setPage}/>;
}

function WebsiteBilling({site,count}) {
  const domainId = site.domainId;
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [offer,setOffer] = useState(null);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState(null);
  const [setup,setSetup] = useState('');
  const [pin,setPin] = useState('');
  const [sent,setSent] = useState(false);
  const [immediate,setImmediate] = useState(false);
  const request = useRef(null);
  const catalog = useQuery({queryKey:['public','products'],queryFn:fetchProducts,staleTime:60000});
  const access = useQuery({queryKey:['billing','access',domainId],refetchInterval:setup?4000:30000,
    queryFn:async ({signal})=>(await api.get('/analytics/domains/'+domainId+'/access',{},signal,quiet)).data});
  const status = useQuery({queryKey:['billing','trials',domainId],
    queryFn:async ({signal})=>(await api.get('/billing/trials',{},signal,quiet)).data});
  const rows = access.data || [];
  const refresh = ()=>client.invalidateQueries({queryKey:['billing']});
  async function perform(action) {
    setBusy(true);
    setNotice(null);
    try { await action(); await refresh(); }
    catch (err) { setNotice(['error',err.response?.data?.message || err.message]); }
    finally { setBusy(false); }
  }
  async function email(code) {
    await api.post('/billing/email',code ? {code} : {},quiet);
    setSent(true);
    setNotice(['success',code ? 'Email verified.' : 'Check your email for a six-digit verification code.']);
  }
  async function trial() {
    const {data} = await api.post('/billing/trials',{domainId,code:'website_analytics'},quiet);
    setSetup(data.url);
  }
  async function pay() {
    await loadCheckout();
    request.current ||= crypto.randomUUID();
    const {data} = await api.post('/billing/orders',{code:offer.code,version:offer.version,
      domainIds:[domainId],requestId:request.current,immediate},quiet);
    const proof = await openCheckout(data,offer,preview.data?.mode);
    if (!proof) return;
    setOffer(null);
    try {
      const result = await api.post('/billing/verify',proof,quiet);
      setNotice(result.data.state==='paid' ? ['success','Payment confirmed. Check your updated access below.'] :
        ['warning','Payment status is '+result.data.state+'. Check payment history before retrying.']);
    } catch {
      setNotice(['warning','Confirmation is delayed. Check payment history before retrying.']);
    }
  }
  const paid = rows.filter(g=>g.features.analytics && !g.trial && !g.revoked && Date.parse(g.expiresAt)>Date.now());
  const exhausted = paid.length>0 && paid.every(g=>g.active && !g.remaining.analyticsEvents);
  const preview = useQuery({
    queryKey:['billing','preview',domainId,offer?.code,offer?.version,immediate],
    enabled:!!offer,retry:false,
    queryFn:async ()=>(await api.post('/billing/checkout-preview',{
      domainIds:[domainId],code:offer.code,version:offer.version,immediate
    },quiet)).data
  });
  if (status.isError || access.isError || catalog.isError) return <Alert severity="error">Could not load billing. <Button onClick={()=>{refresh();catalog.refetch();}}>Retry</Button></Alert>;
  if (!status.data || !access.data || !catalog.data) return <NdeCommonLoader height={120}/>;
  const {emailVerified,used,websiteLimit} = status.data;
  return <>
    <Typography variant="body2">{count} of {websiteLimit} websites registered · Manual renewal only</Typography>
    {notice && <Alert severity={notice[0]} onClose={()=>setNotice(null)}>{notice[1]}</Alert>}
    {!emailVerified && <Section title="Verify your email to start free trials">
      <Stack direction="row" flexWrap="wrap" gap={1}>
        <Button disabled={busy} onClick={()=>perform(()=>email())}>{sent?'Resend code':'Send verification code'}</Button>
        {sent && <><OtpInput value={pin} onChange={setPin} disabled={busy}/>
          <Button disabled={busy || !/^\d{6}$/.test(pin)} onClick={()=>perform(()=>email(pin))}>Verify</Button></>}
      </Stack>
    </Section>}
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'1fr',md:'repeat(2,minmax(0,1fr))'}}}>
      {catalog.data.filter(showOffer).sort((a,b)=>Number(b.code===params.get('offer'))-Number(a.code===params.get('offer'))).map(p=>{
        const analytics = p.code==='website_analytics';
        const grants = rows.filter(g=>!g.revoked && (analytics ? g.features.analytics : p.code==='site_audit' ? g.features.siteAudit : p.code==='seo_reports' ? g.features.seo : g.code===p.code));
        const active = grants.filter(g=>g.active);
        const credits = active.reduce((n,g)=>n+g.remaining.auditRuns,0);
        const eligible = p.available && p.trial && !used.includes(p.code) && !grants.some(g=>g.trial) && !(analytics && active.length);
        return <Section key={p.code} title={p.name}>
          <Stack spacing={1.5}>
            <ProductDetails product={p}/>
            {isBundle(p) ? <>
              {grants.filter(g=>g.active || Date.parse(g.startsAt)>Date.now()).map(g=>
                <Alert key={g.startsAt} severity="info">
                  {g.active?'Active':'Scheduled from '+date(g.startsAt)} until {date(g.expiresAt)}
                  {g.active && <div>{g.remaining.analyticsEvents.toLocaleString()} events and {g.remaining.auditRuns} audit credits remaining</div>}
                </Alert>)}
              <Typography variant="body2">One verified website. No bundle trial or automatic renewal. Check the start date before paying if you already have access.</Typography>
              <Button variant="contained" disabled={busy || !canBuy(p)} onClick={()=>{request.current=null;setImmediate(false);setOffer(p);}}>
                {canBuy(p)?(active.length?'Renew All Access':'Buy All Access')+' - '+money(p.amountPaise):'All Access checkout unavailable'}
              </Button>
            </> : p.code==='seo_reports' ? <>
              <Typography>{active.length ? 'Active until '+date(active[0].expiresAt) : eligible ? 'Trial available after Google authorization' : 'Trial already used'}</Typography>
              <Button component={Link} to="/seo-reports" variant="outlined">Open SEO Reports</Button>
            </> : !p.available ? <Typography>Coming Soon</Typography> : <>
              {analytics ? <>
                {grants.filter(g=>g.active || Date.parse(g.startsAt)>Date.now()).map((g,i)=>{
                  const left=g.remaining.analyticsEvents,total=g.limits.analyticsEvents;
                  return <Alert key={i} severity={g.active && left<=total*.2?'warning':'info'}>
                    {g.active ? (g.trial?'Trial active':'Active') : 'Scheduled from '+date(g.startsAt)} · Until {date(g.expiresAt)}
                    {g.active && <div>{total-left} of {total} events used · {left ? left+' remaining':'Collection paused'}</div>}
                  </Alert>;
                })}
                {!active.length && grants.length>0 && <Alert severity="warning">{grants[0].trial?'Trial expired':'Access expired'}. Data is retained for {p.limits.graceDays} days after expiry.</Alert>}
                {eligible && <Button disabled={busy || !emailVerified} onClick={()=>perform(trial)}>Start {p.trial.hours}-hour free trial</Button>}
                {setup && eligible && <Alert severity="info">Install the tracker from <Link to="/websites">Websites</Link>, then <a href={setup} target="_blank" rel="noreferrer">open your website</a> within 15 minutes. Your trial starts when the tracker confirms installation.</Alert>}
              </> : <>
                <Typography>{credits} audit credits available</Typography>
                {(eligible || credits>0) && <Button component={Link} to="/audit">{eligible?'Run free limited audit':'Open Site Audit'}</Button>}
              </>}
              <Button variant="outlined" disabled={busy || !canBuy(p)} onClick={()=>{request.current=null;setImmediate(false);setOffer(p);}}>
                {canBuy(p) ? (analytics ? (active.length?'Renew Analytics':'Activate Analytics') : 'Buy audit credit')+' · '+money(p.amountPaise) : 'Checkout unavailable'}
              </Button>
            </>}
          </Stack>
        </Section>;
      })}
    </Box>
    <AccountHistory domainId={domainId}/>
    <Dialog open={!!offer} onClose={()=>!busy && setOffer(null)} fullWidth maxWidth="xs">
      {offer && <>
        <DialogTitle>{offer.name} · {site.host}</DialogTitle>
        <DialogContent><Stack spacing={2}>
          <ProductDetails product={offer} checkout/>
          {isBundle(offer) && <Typography>Website Analytics, Site Audit and SEO Reports start together for {site.host}.</Typography>}
          {preview.isError ? <Alert severity="warning">Unable to confirm this offer. Close and retry.</Alert> :
            preview.data && (preview.data.expiresAt ? <Typography>Estimated access from {date(preview.data.startsAt)} to {date(preview.data.expiresAt)}. No automatic renewal.</Typography> :
              <Typography>Your credit stays available until consumed or refunded.</Typography>)}
          {exhausted && offer.code==='website_analytics' && <Button disabled={busy} onClick={()=>{request.current=null;setImmediate(!immediate);}}>
            {immediate?'Schedule after current period':'Start immediately instead of waiting for expiry'}</Button>}
          <Typography>Total {money(offer.amountPaise)} · {preview.data?.mode === 'test' && 'Test checkout only. '} No tax charged. One website · One-time payment · No automatic renewal.</Typography>
          {notice?.[0]==='error' && <Alert severity="error">{notice[1]}</Alert>}
        </Stack></DialogContent>
        <DialogActions><Button disabled={busy} onClick={()=>setOffer(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy || !['test','live'].includes(preview.data?.mode) || preview.isFetching || preview.isError || preview.data?.amountPaise!==offer.amountPaise} onClick={()=>perform(pay)}>Pay {money(offer.amountPaise)}</Button></DialogActions>
      </>}
    </Dialog>
  </>;
}
