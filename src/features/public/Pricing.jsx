import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import NdeCommonLoader from '../../loader/NdeCommonLoader';

import { apiBase as root } from '../../services/apiOrigin';
const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', trailingZeroDisplay: 'stripIfInteger',
});

export async function fetchProducts({ signal }) {
  const response = await fetch(root + '/public/products', { signal, credentials: 'omit' });
  if (!response.ok) throw new Error('Catalog unavailable');
  const result = await response.json();
  if (!result.success || !Array.isArray(result.data) || result.data.some(product =>
    product.currency !== 'INR' || !Number.isSafeInteger(product.amountPaise) || product.amountPaise < 0
  )) throw new Error('Invalid catalog');
  return result.data;
}

export const isBundle = product => product.code === 'all_access';
export const showOffer = product => product.available || isBundle(product);
export const canBuy = product => product.available && product.purchasable && product.checkoutEnabled;

export function ProductDetails({product:p,checkout=false}) {
  const l = p.limits, t = p.trial;
  return <Stack spacing={1}>
    <Typography variant="body2" color="text.secondary">{p.description}</Typography>
    {p.purchasable || isBundle(p) ? <>
    <Typography fontWeight={600}><span className="si-price">{money.format(p.amountPaise / 100)}</span> {p.validityDays ? 'for '+p.validityDays+' days' : 'per full audit'}</Typography>
    {l.analyticsEvents && <Typography variant="body2">{l.analyticsEvents.toLocaleString()} events · {l.retentionDays} days of history</Typography>}
    {l.auditRuns && <Typography variant="body2">{l.auditRuns} audit · Up to {l.pagesPerAudit} pages and {l.lighthouseRuns} Lighthouse reports · Reports kept for {l.reportDays} days</Typography>}
    {l.properties && <Typography variant="body2">{l.properties} Search Console property · {l.historyDays} days of history</Typography>}
    {isBundle(p) && <Typography variant="body2">Connect Google Search Console for SEO Reports. Unused audit credit expires with this plan.</Typography>}
    </> : <Typography fontWeight={600}>Standalone trial only</Typography>}
    {!checkout && t && <Typography variant="body2" color="text.secondary">Free trial · {t.hours ? t.hours+' hours' : t.pagesPerAudit+' pages and '+t.lighthouseRuns+' Lighthouse report'}
      {t.analyticsEvents ? ' · '+t.analyticsEvents.toLocaleString()+' events' : ''}
      {t.historyDays ? ' · '+t.historyDays+' days of history · '+t.syncs+' sync' : ''}{t.reportDays ? ' · Reports kept for '+t.reportDays+' days' : ''}</Typography>}
  </Stack>;
}
function Offers({products,full,code}) {
  const [selected,set]=useState('');
  const available=products.filter(p=>showOffer(p) && (!code||p.code===code||p.modules?.includes(code)));
  const rows=[
    ['Website scope',p=>p.limits.websites+' verified website'],
    ['Trial',p=>!p.trial?'No trial':p.trial.hours?p.trial.hours+' hours':p.trial?.pagesPerAudit+' pages'],
    ['Paid allowance',p=>isBundle(p)?p.limits.analyticsEvents.toLocaleString()+' events, '+p.limits.auditRuns+' audit, SEO Reports':!p.purchasable?'Unavailable':p.limits.analyticsEvents?p.limits.analyticsEvents.toLocaleString()+' events':p.limits.auditRuns+' audit'],
    ['Report history',p=>isBundle(p)?p.limits.retentionDays+' days analytics, '+p.limits.reportDays+' days audit, '+p.limits.historyDays+' days SEO':p.purchasable?(p.limits.retentionDays||p.limits.reportDays)+' days':p.trial.historyDays+' days in snapshot'],
    ['Renewal',p=>isBundle(p)||p.purchasable?'Manual':'Trial only']
  ];
  return <>
    <p>Choose an individual product or All Access for one verified website. No automatic renewal.</p>
    {full && <Stack className="si-plan-switch" direction="row" flexWrap="wrap" gap={1} mb={3}>
      {[{code:'',name:'Compare all'},...available].map(p=><Button key={p.code} aria-pressed={selected===p.code}
        variant={selected===p.code?'contained':'outlined'} onClick={()=>set(p.code)}>{p.name}</Button>)}
    </Stack>}
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',sm:selected?'1fr':'repeat(2,minmax(0,1fr))'}}}>
      {available.filter(p=>!selected||selected===p.code).map(p=><Stack className="si-offer" data-bundle={isBundle(p)} key={p.code} spacing={2} sx={{p:3,border:1,borderColor:'divider',borderRadius:1,bgcolor:'background.paper'}}>
        <Stack direction="row" alignItems="center" gap={1}><Typography component="h3" variant="h6">{p.name}</Typography></Stack>
        <ProductDetails product={p}/>
        <small>{p.limits.websites} verified website · {p.purchasable||isBundle(p)?"One-time payment · No tax charged":"No payment required"}</small>
        <Box flex={1}/>
        {!isBundle(p)&&p.purchasable&&!p.checkoutEnabled&&<small>Paid checkout currently unavailable</small>}
        {isBundle(p)?<Button component={Link} to="/billing?offer=all_access" variant="contained" disabled={!canBuy(p)}>
          {canBuy(p)?'Choose All Access':'All Access checkout unavailable'}
        </Button>:<Button component={Link} to={p.code==='seo_reports'?'/seo-reports':'/billing?offer='+p.code} variant="outlined">
          {p.checkoutEnabled?'Try or activate':'Check trial eligibility'}</Button>}
      </Stack>)}
    </Box>
    {full?<><h2>Compare access</h2><div className="compare"><table>
      <thead><tr><th>Included</th>{available.map(p=><th key={p.code}>{p.name}</th>)}</tr></thead>
      <tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{available.map(p=><td data-product={p.name} key={p.code}>{value(p)}</td>)}</tr>)}</tbody>
    </table></div>
    <p>Verify your email and domain for trial eligibility. Each product has its own limits. Analytics collection pauses when events run out. Standalone audit credits remain available until consumed or refunded. All Access credits expire with the plan. Review the start date in Billing &amp; Usage before renewing Analytics. The order summary shows the payable amount and tax treatment.</p></>:<Button component={Link} to="/pricing">Compare all products →</Button>}
  </>;
}

export default function Pricing({ full, code }) {
  const catalog = useQuery({
    queryKey: ['public', 'products'],
    queryFn: fetchProducts,
    staleTime: 60_000,
    retry: 1,
  });

  return (
    <Box component="section" className="si-section" sx={{ borderColor: 'divider' }}>
      <Typography component={full ? "h1" : "h2"} className="si-heading">Pricing</Typography>
      {catalog.isLoading ? <NdeCommonLoader title="Loading pricing" height={112} /> :
        catalog.data?.length ? <Offers full={full} code={code} products={catalog.data} /> :
          <Typography role="status" variant="body2">
            {catalog.isError ? 'Pricing is temporarily unavailable.' : 'There are no published offers yet.'}
          </Typography>}
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={2} mt={2}>
        {(!catalog.data?.length || catalog.isError) && !catalog.isLoading && (
          <Button disabled={catalog.isFetching} onClick={() => catalog.refetch()}>Reload pricing</Button>
        )}
      </Stack>
    </Box>
  );
}
