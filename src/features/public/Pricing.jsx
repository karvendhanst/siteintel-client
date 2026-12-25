import { Box, Button, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import NdeCommonLoader from '../../loader/NdeCommonLoader';

const root = (import.meta.env.VITE_API_BASE_URL || '/v1').replace(/\/$/, '');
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

export function ProductDetails({product:p}) {
  const l = p.limits, t = p.trial;
  return <Stack spacing={1}>
    <Typography variant="body2" color="text.secondary">{p.description}</Typography>
    <Typography fontWeight={600}>{money.format(p.amountPaise / 100)} {p.validityDays ? 'for '+p.validityDays+' days' : 'per full audit'}</Typography>
    {l.analyticsEvents && <Typography variant="body2">{l.analyticsEvents.toLocaleString()} events · {l.retentionDays} days of history</Typography>}
    {l.auditRuns && <Typography variant="body2">{l.auditRuns} audit · Up to {l.pagesPerAudit} pages and {l.lighthouseRuns} Lighthouse reports · Reports kept for {l.reportDays} days</Typography>}
    {l.properties && <Typography variant="body2">One Search Console property · {l.historyDays} days of history</Typography>}
    {t && <Typography variant="body2" color="text.secondary">Free trial · {t.hours ? t.hours+' hours' : t.pagesPerAudit+' pages and '+t.lighthouseRuns+' Lighthouse report'}
      {t.analyticsEvents ? ' · '+t.analyticsEvents.toLocaleString()+' events' : ''}
      {t.historyDays ? ' · '+t.historyDays+' days of history' : ''}</Typography>}
  </Stack>;
}
function Offers({products}) {
  const total = products.filter(p=>p.type==='module').reduce((sum,p)=>sum+p.amountPaise,0);
  return <>
    <Typography color="text.secondary" mb={3}>Register websites for free. Each purchase covers one verified website. Renew manually.</Typography>
    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'1fr',sm:'repeat(2,1fr)',lg:'repeat(4,1fr)'}}}>
      {products.map(p=><Stack key={p.code} spacing={2} sx={{p:2.5,border:1,borderColor:'divider',borderRadius:2}}>
        <Typography variant="h6">{p.name}</Typography>
        <ProductDetails product={p}/>
        {p.type==='bundle' && <Typography variant="body2">Save {money.format((total-p.amountPaise)/100)} compared with individual purchases</Typography>}
        <Box flex={1}/>
        {p.code==='seo_reports' ? <Button component={Link} to="/seo-reports" variant="outlined">Try SEO Reports</Button> : p.available ? <Button component={Link} to={'/billing?offer='+p.code} variant="outlined">Try or activate</Button> :
          <Typography color="text.secondary">Coming Soon</Typography>}
      </Stack>)}
    </Box>
  </>;
}

export default function Pricing({ full }) {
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
        catalog.data?.length ? <Offers products={catalog.data} /> :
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
