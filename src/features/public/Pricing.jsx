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

const number = value => value.toLocaleString('en-IN');

function Purchase({ product }) {
  const trial = product.type === 'trial';
  const enabled = trial ? !product.preview : product.checkoutEnabled;
  const destination = trial ? '/websites' : '/billing?offer=' + encodeURIComponent(product.code);
  const label = trial ? 'Verify a website' : product.type === 'pass' ? 'Choose ' + product.name.replace(' Pass', '') : 'Buy now';
  return <Button variant={product.type === 'pass' ? 'contained' : 'outlined'}
    {...(enabled ? { component: Link, to: destination } : { disabled: true })}
    aria-label={label + ' · ' + product.name} sx={{ whiteSpace: 'nowrap' }}>
    {label}
  </Button>;
}

export function Plan({ product, action }) {
  const { limits: l, features, type } = product;
  const rows = l ? [
    [l.websites === 1 ? 'Website' : 'Websites', l.websites],
    ['Pageviews', number(l.analyticsPageviews)],
    ['Events', number(l.analyticsEvents)],
    ['Site audits', l.auditRuns],
    ['Pages per audit', number(l.pagesPerAudit)],
    ['Lighthouse reports', l.lighthouseRuns],
    ['Data retention', l.retentionDays + ' days'],
    ['CSV export', features.csvExport ? 'Included' : 'Unavailable'],
    ['Report downloads', features.reportDownload ? 'Included' : 'Unavailable'],
  ] : [];
  return <Stack component="article" sx={{ minWidth: 0, border: 1, borderColor: 'divider',
    borderRadius: 1, bgcolor: 'background.paper', p: { xs: 2, sm: 2.25 }, gap: 1.5 }}>
    <Typography component="h3" variant="body1" fontWeight={500}>{product.name}</Typography>
    <Stack direction="row" alignItems="baseline" gap={1} flexWrap="wrap">
      <Typography component="span" sx={{ fontSize: 28, fontWeight: 500, letterSpacing: '-.04em' }}>
        {type === 'trial' ? 'Free' : money.format(product.amountPaise / 100)}
      </Typography>
      <Typography variant="body2" color="text.secondary">for {product.validityDays} days</Typography>
    </Stack>
    <Box component="dl" sx={{ m: 0, flex: 1, borderTop: 1, borderColor: 'divider', pt: 1 }}>
      {rows.map(([name, value]) => <Stack key={name} direction="row" justifyContent="space-between" gap={1} py={0.55}>
        <Typography component="dt" variant="body2" color="text.secondary">{name}</Typography>
        <Typography component="dd" variant="body2" sx={{ m: 0, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{value}</Typography>
      </Stack>)}
    </Box>
    {action ?? <Purchase product={product} />}
  </Stack>;
}

export function singleDescription(product) {
  const l = product.limits;
  if (!l) return 'Choose an individual service when you need it.';
  if (product.features.analytics) return number(l.analyticsPageviews) + ' pageviews and ' +
    number(l.analyticsEvents) + ' events · ' + product.validityDays + ' days of access · ' + l.retentionDays + ' days of retention';
  if (product.features.siteAudit) return 'One scan of up to ' + number(l.pagesPerAudit) + ' pages';
  return 'One page on mobile or desktop · Download included';
}

function Offers({ products }) {
  const plans = products.filter(item => item.type !== 'one_time');
  const singles = products.filter(item => item.type === 'one_time');
  return <>
    <Typography variant="body2" color="text.secondary">
      Start with a verified website. Pay once and renew when you need more access.
    </Typography>
    {plans.length > 0 && <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))',
        lg: 'repeat(' + Math.min(plans.length, 4) + ', minmax(0,1fr))' }, gap: 1.5, mt: 3, mb: 1.5 }}>
        {plans.map(product => <Plan product={product} key={product.code} />)}
      </Box>
      <Typography color="text.secondary" variant="body2">
        Limits are shared across selected websites. One audit can run at a time per pass. No automatic renewal.
      </Typography>
    </>}
    {singles.length > 0 && <>
      <Typography component="h2" variant="body1" fontWeight={500} mt={4} mb={1}>Pay as you go</Typography>
      <Typography color="text.secondary" variant="body2">Buy a single service for one verified website. No pass required.</Typography>
      <Box sx={{ mt: 2, border: 1, borderRadius: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        {singles.map(product => <Box key={product.code} sx={{ display: 'grid', alignItems: 'center',
          gridTemplateColumns: { xs: '1fr auto', sm: '1fr auto auto' }, gap: 1.5, p: 2,
          '& + &': { borderTop: 1, borderColor: 'divider' } }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
            <Typography component="h3" variant="body1" fontWeight={500}>{product.name}</Typography>
            <Typography color="text.secondary" variant="body2">{singleDescription(product)}</Typography>
          </Box>
          <Typography fontWeight={500} mr={1}>{product.startingPrice && 'From '}{money.format(product.amountPaise / 100)}</Typography>
          <Purchase product={product} />
        </Box>)}
      </Box>
    </>}
    {!products.some(item => item.checkoutEnabled) &&
      <Typography variant="body2" mt={2} color="text.secondary">Paid checkout is currently unavailable.</Typography>}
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
