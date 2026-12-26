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
import { fetchProducts, PlanCard, ProductDetails, canBuy, showOffer, isBundle } from '../public/Pricing';
import { loadCheckout, money, openCheckout } from './checkout';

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

function InvoiceButton({ paymentId }) {
  const [pending,setPending] = useState(false);
  const [failed,setFailed] = useState(false);
  async function download() {
    setPending(true);
    setFailed(false);
    try {
      await api.download('/billing/payments/'+encodeURIComponent(paymentId)+'/invoice',{},
        'SiteIntel-Invoice-'+paymentId+'.pdf');
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }
  return <Box>
    <Button disabled={pending || !paymentId} onClick={download}>
      {pending?'Preparing PDF…':'Download invoice'}
    </Button>
    {failed && <Typography role="alert" variant="body2" color="error">Couldn’t download invoice. Please retry.</Typography>}
  </Box>;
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
        Your payments and invoices will appear here after checkout.</Typography>}
      <Stack divider={<Divider />}>{payments.map(item =>
        <Box key={item.paymentId} sx={row}>
          <Box flex="1 1 200px">
            <Typography variant="body2">{item.product.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {item.state === 'paid' && item.upgradeReview ? 'Payment under review' : item.state === 'paid' ? 'Paid' : 'Refunded'} · {date(item.refundedAt || item.paidAt)}
            </Typography>
          </Box>
          <Typography variant="body2">{money(item.product.amountPaise)}{item.product.creditPaise > 0 && " after "+money(item.product.creditPaise)+" Analytics credit"}</Typography>
          <InvoiceButton paymentId={item.paymentId}/>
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
  const requestedOffer = params.get('offer');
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
      domainIds:[domainId],requestId:request.current,immediate,
      expectedAmountPaise:total,upgradeFrom:preview.data.upgradeFrom},quiet).catch(async error=>{
        if (error.response?.status===409) {
          request.current=null;
          await preview.refetch();
        }
        throw error;
      });
    const proof = await openCheckout(data,{...offer,amountPaise:total},preview.data.mode);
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
  const total = preview.data?.amountPaise;
  const credit = preview.data?.creditPaise ?? 0;
  const validTotal = Number.isSafeInteger(total) && total>0 && Number.isSafeInteger(credit) && credit>=0 &&
    total+credit===offer?.amountPaise && (!credit || (isBundle(offer) && preview.data.upgradeFrom));
  if (status.isError || access.isError || catalog.isError) return <Alert severity="error">Could not load billing. <Button onClick={()=>{refresh();catalog.refetch();}}>Retry</Button></Alert>;
  if (!status.data || !access.data || !catalog.data) return <NdeCommonLoader height={120}/>;
  const {emailVerified,used,websiteLimit} = status.data;
  const activeCodes = new Set(rows.filter(g=>g.active && !g.revoked &&
    (g.code!=='site_audit' || g.remaining.auditRuns>0)).map(g=>g.code));
  function priority(product) {
    if (activeCodes.has(product.code)) return 0;
    if (isBundle(product)) return 1;
    return product.code===requestedOffer ? 2 : 3;
  }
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
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(2,minmax(0,1fr))'}}}>
      {catalog.data.filter(showOffer).sort((a,b)=>priority(a)-priority(b)).map(p=>{
        const analytics = p.code==='website_analytics';
        const grants = rows.filter(g=>!g.revoked && (analytics ? g.features.analytics : p.code==='site_audit' ? g.features.siteAudit : p.code==='seo_reports' ? g.features.seo : g.code===p.code));
        const active = grants.filter(g=>g.active);
        const credits = active.reduce((n,g)=>n+g.remaining.auditRuns,0);
        const eligible = p.available && p.trial && !used.includes(p.code) && !grants.some(g=>g.trial) && !(analytics && active.length);
        return <PlanCard key={p.code} product={p} products={catalog.data} billing>
            {isBundle(p) ? <>
              {grants.filter(g=>g.active || Date.parse(g.startsAt)>Date.now()).map(g=>
                <Alert key={g.startsAt} severity="info">
                  {g.active?'Active':'Scheduled from '+date(g.startsAt)} until {date(g.expiresAt)}
                  {g.active && <div>{g.remaining.analyticsEvents.toLocaleString()} events and {g.remaining.auditRuns} audit credits remaining</div>}
                </Alert>)}
              <Typography variant="body2">No bundle trial. Review your start date and any Analytics credit before payment.</Typography>
              <Button variant="contained" disabled={busy || !canBuy(p)} onClick={()=>{request.current=null;setImmediate(false);setOffer(p);}}>
                {canBuy(p)?paid.length===1 && paid[0].active && paid[0].code==='website_analytics'?'Review All Access upgrade':(active.length?'Renew All Access':'Buy All Access')+' - '+money(p.amountPaise):'All Access checkout unavailable'}
              </Button>
            </> : p.code==='seo_reports' ? <>
              <Typography>{active.length ? 'Active until '+date(active[0].expiresAt) : eligible ? 'Trial available after Google authorization' : 'Trial already used'}</Typography>
              <Button component={Link} to="/seo-reports" variant="outlined">Open SEO Reports</Button>
            </> : !p.available ? <Typography>Coming Soon</Typography> : <>
              {analytics ? <>
                {grants.filter(g=>g.active || Date.parse(g.startsAt)>Date.now()).map((g,i)=>{
                  const left=g.remaining.analyticsEvents,total=g.limits.analyticsEvents;
                  return <Box key={i} sx={{p:1.5,bgcolor:'action.hover',borderRadius:1,fontSize:12}}>
                    <Box sx={{fontWeight:500,color:g.active?'success.main':'text.secondary'}}>
                      {g.active ? (g.trial?'Trial active':'Active') : 'Scheduled from '+date(g.startsAt)} · Until {date(g.expiresAt)}
                    </Box>
                    {g.active && <>
                      <Box sx={{my:1,height:5,bgcolor:'divider',borderRadius:1,overflow:'hidden'}}>
                        <Box sx={{height:1,width:Math.min(100,Math.max(0,100*(total-left)/total))+'%',bgcolor:left<=total*.2?'warning.main':'primary.main'}}/>
                      </Box>
                      {(total-left).toLocaleString()} of {total.toLocaleString()} events used · {left ? left.toLocaleString()+' remaining':'Collection paused'}
                    </>}
                  </Box>;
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
        </PlanCard>;
      })}
    </Box>
    <AccountHistory domainId={domainId}/>
    <Dialog open={!!offer} onClose={()=>!busy && setOffer(null)} fullWidth maxWidth="xs">
      {offer && <>
        <DialogTitle>{offer.name} · {site.host}</DialogTitle>
        <DialogContent><Stack spacing={2}>
          <ProductDetails product={offer} checkout/>
          {isBundle(offer) && <Typography>Website Analytics, Site Audit and SEO Reports start together for {site.host}.</Typography>}
          {preview.data?.upgradeFrom && <Alert severity="info">
            Payment replaces your current Analytics plan immediately and starts a fresh {offer.validityDays}-day All Access plan.
            <div>{preview.data.remainingEvents.toLocaleString()} of {preview.data.totalEvents.toLocaleString()} events left · Analytics expires {date(preview.data.originalExpiresAt)}.</div>
            <div>Credit uses the lower of the unused time and event percentages on your {money(preview.data.originalAmountPaise)} payment.</div>
            <strong>{money(offer.amountPaise)} − {money(credit)} credit = {money(total)}</strong>
            <div>Start payment within 15 minutes of opening checkout.</div>
          </Alert>}
          {preview.isError ? <Alert severity="warning">Unable to confirm this offer. Close and retry.</Alert> :
            preview.data && (preview.data.expiresAt ? <Typography>Estimated access from {date(preview.data.startsAt)} to {date(preview.data.expiresAt)}. No automatic renewal.</Typography> :
              <Typography>Your credit stays available until consumed or refunded.</Typography>)}
          {exhausted && offer.code==='website_analytics' && <Button disabled={busy} onClick={()=>{request.current=null;setImmediate(!immediate);}}>
            {immediate?'Schedule after current period':'Start immediately instead of waiting for expiry'}</Button>}
          <Typography>Total {validTotal ? money(total) : "—"} · {preview.data?.mode === 'test' && 'Test checkout only. '} No tax charged. One website · One-time payment · No automatic renewal.</Typography>
          {notice?.[0]==='error' && <Alert severity="error">{notice[1]}</Alert>}
        </Stack></DialogContent>
        <DialogActions><Button disabled={busy} onClick={()=>setOffer(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy || !['test','live'].includes(preview.data?.mode) || preview.isFetching || preview.isError || !validTotal} onClick={()=>perform(pay)}>Pay {validTotal && money(total)}</Button></DialogActions>
      </>}
    </Dialog>
  </>;
}
