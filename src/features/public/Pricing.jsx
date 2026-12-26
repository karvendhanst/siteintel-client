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
export const featuredFirst = (a,b) => Number(isBundle(b))-Number(isBundle(a));
export const showOffer = product => product.available || isBundle(product);
export const canBuy = product => product.available && product.purchasable && product.checkoutEnabled;

const price = paise => money.format(paise / 100);

function bundleComparison(products, bundle) {
  const analytics = products.find(p=>p.code==='website_analytics');
  const audit = products.find(p=>p.code==='site_audit');
  if (!analytics?.purchasable || !audit?.purchasable ||
      analytics.validityDays!==bundle.validityDays || analytics.limits.analyticsEvents!==bundle.limits.analyticsEvents ||
      audit.limits.auditRuns!==bundle.limits.auditRuns) return null;
  const separate = analytics.amountPaise + audit.amountPaise;
  const extra = bundle.amountPaise - separate;
  if (extra<=0 || extra>separate*.1) return null;
  return <>Analytics + one audit cost {price(separate)}. <strong>Get SEO Reports for {price(extra)} more.</strong></>;
}

export function ProductDetails({product:p,checkout=false}) {
  const l=p.limits, t=p.trial, bundle=isBundle(p);
  const trialOnly=!p.purchasable && !bundle;
  const features = trialOnly ? [
    t.historyDays+' days of search history',
    t.syncs+' Google Search Console sync',
    'Search queries, clicks and rankings'
  ] : [
    l.analyticsEvents && l.analyticsEvents.toLocaleString('en-IN')+' events · '+l.retentionDays+' days of history',
    !bundle && l.analyticsEvents && 'Live visitors and traffic sources',
    !bundle && l.analyticsEvents && 'Top pages, locations and devices',
    !bundle && l.analyticsEvents && 'Conversion and custom event tracking',
    l.auditRuns && l.auditRuns+' audit · Up to '+l.pagesPerAudit+' pages',
    l.auditRuns && l.lighthouseRuns+' Lighthouse reports · '+l.reportDays+' days of storage',
    l.properties && l.properties+' Search Console property · '+l.historyDays+' days of history',
    !bundle && l.auditRuns && 'Keep your credit until used or refunded'
  ].filter(Boolean);
  return <>
    <Box sx={{display:'flex',alignItems:'baseline',gap:1,flexWrap:'wrap',lineHeight:1.2}}>
      <Box component="span" sx={{fontSize:checkout?22:27,fontWeight:500,letterSpacing:'-.045em'}}>
        {trialOnly?'Free':price(p.amountPaise)}
      </Box>
      <Box component="span" sx={{fontSize:12.5,color:'text.secondary'}}>
        {trialOnly?t.hours+'-hour trial only':p.validityDays?'for '+p.validityDays+' days':'per full audit'}
      </Box>
    </Box>
    <Box component="ul" sx={{listStyle:'none',m:0,p:0,pt:1.6,borderTop:1,borderColor:'divider',display:'grid',gap:.85}}>
      {features.map(feature=><Box component="li" key={feature} sx={{display:'flex',gap:1.25,fontSize:12.5,lineHeight:1.55}}>
        <Box component="span" aria-hidden="true" sx={{color:'primary.main',fontWeight:500}}>✓</Box>{feature}
      </Box>)}
    </Box>
    {bundle && <Box sx={{fontSize:12,color:'text.secondary'}}>Connect Search Console for SEO Reports. The audit credit expires with the plan.</Box>}
    {!checkout && t && !trialOnly && <Box sx={{fontSize:12,color:'text.secondary'}}>
      Free trial · {t.hours?t.hours+' hours · '+t.analyticsEvents.toLocaleString('en-IN')+' events':
        t.pagesPerAudit+' pages · '+t.lighthouseRuns+' Lighthouse report · '+t.reportDays+' days of storage'}
    </Box>}
  </>;
}

export function PlanCard({product:p,products,children,billing=false}) {
  const bundle=isBundle(p);
  const comparison=bundle && bundleComparison(products,p);
  const tag=bundle?'All 3 products':p.code==='site_audit'?'Pay per audit':p.code==='seo_reports'?'Trial only':'Prepaid';
  return <Stack className={billing?'billing-offer':'pricing-offer'} data-bundle={bundle}
    sx={theme=>({
      minWidth:0,gap:1.6,p:{xs:2,sm:2.5,lg:3},borderRadius:1,border:1,
      borderColor:bundle?'primary.main':'divider',bgcolor:'background.paper',
      backgroundImage:bundle?(theme.palette.mode==='dark'
        ?'radial-gradient(ellipse at top right,#334d87 0%,transparent 65%),linear-gradient(125deg,#233456,#1c2943)'
        :'radial-gradient(ellipse at top right,#d5e4ff,transparent 65%),linear-gradient(125deg,#f4f8ff,#eaf1ff)'):'none',
      transition:'border-color .2s, box-shadow .2s',
      '&:hover, &:focus-within':{borderColor:'primary.main',boxShadow:'0 6px 22px rgba(12,30,66,.09)'},
      '& > .MuiButton-root:last-child':{mt:'auto',minHeight:42},
      '& > .MuiTypography-root':{fontSize:12.5},
      '& .MuiAlert-root':{fontSize:12.5}
    })}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
      <Typography component={billing?'h2':'h3'} sx={{fontSize:16,fontWeight:500}}>{p.name}</Typography>
      <Box component="span" sx={{px:1.1,py:.5,borderRadius:1,fontSize:11,fontWeight:500,
        bgcolor:bundle?'primary.main':'action.hover',color:bundle?'primary.contrastText':'text.secondary'}}>{tag}</Box>
    </Stack>
    <ProductDetails product={p}/>
    {!billing && p.code==='seo_reports' && <Box sx={{fontSize:12,color:'text.secondary'}}>Connect Google Search Console to start. Continued access is included in All Access.</Box>}
    {comparison && <Box sx={{fontSize:12.5,py:1.25,px:1.5,bgcolor:'action.hover',borderRadius:1,
      '& strong':{color:'primary.main',fontWeight:500}}}>{comparison}</Box>}
    {children}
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
    <p>One verified website · One-time payment · No automatic renewal · No tax charged</p>
    {full && <Stack className="si-plan-switch" direction="row" flexWrap="wrap" gap={1} mb={3}>
      {[{code:'',name:'Compare all'},...available].map(p=><Button key={p.code} aria-pressed={selected===p.code}
        variant={selected===p.code?'contained':'outlined'} onClick={()=>set(p.code)}>{p.name}</Button>)}
    </Stack>}
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',md:selected?'minmax(0, 660px)':'repeat(2,minmax(0,1fr))'}}}>
      {available.filter(p=>!selected||selected===p.code).sort(featuredFirst).map(p=><PlanCard key={p.code} product={p} products={products}>
        {!isBundle(p)&&p.purchasable&&!p.checkoutEnabled&&<small>Paid checkout currently unavailable</small>}
        {isBundle(p)?<Button component={Link} to="/billing?offer=all_access" variant="contained" disabled={!canBuy(p)}>
          {canBuy(p)?'Choose All Access':'All Access checkout unavailable'}
        </Button>:<Button component={Link} to={p.code==='seo_reports'?'/seo-reports':'/billing?offer='+p.code} variant="outlined">
          {p.code==='seo_reports'?'Explore SEO Reports':p.checkoutEnabled?(p.code==='site_audit'?'Try or buy an audit':'Try or activate Analytics'):'Check trial eligibility'}</Button>}
      </PlanCard>)}
    </Box>
    {full?<><h2>Compare access</h2><div className="compare"><table>
      <thead><tr><th>Included</th>{available.map(p=><th key={p.code}>{p.name}</th>)}</tr></thead>
      <tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{available.map(p=><td data-product={p.name} key={p.code}>{value(p)}</td>)}</tr>)}</tbody>
    </table></div>
    <p>Verify your email and domain for trial eligibility. Each product has its own limits. Analytics collection pauses when events run out. Standalone audit credits remain available until consumed or refunded. All Access audit credits expire with the plan. Upgrading a single paid Analytics plan without overlapping paid periods starts All Access immediately. Credit is based on the smaller of the unused time and event percentages. Review the start date in Billing &amp; Usage before renewing Analytics. The order summary shows the payable amount and tax treatment.</p></>:<Button component={Link} to="/pricing">Compare all products →</Button>}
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
