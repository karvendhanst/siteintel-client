import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useWebsites } from '../../../contexts/WebsiteContext';
import { createAnalyticsClient } from '../../../services/analyticsHttp';

const api = createAnalyticsClient();
import { Alert, Button, Paper, Stack, Typography, MenuItem, TextField } from '@mui/material';
import { fetchProducts } from '../../public/Pricing';

export default function HeroLauncher({onStarted}) {
  const {selectedDomainId:id} = useWebsites();
  const [device,setDevice] = useState('mobile');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const request = useRef({});
  const query = useQuery({queryKey:['billing','audit-policy',id],enabled:!!id,refetchInterval:30000,
    queryFn:async ({signal})=>{
      const quiet = {showErrorToast:false};
      const [grants,status,products] = await Promise.all([
        api.get('/analytics/domains/'+id+'/access',{},signal,quiet),
        api.get('/billing/trials',{},signal,quiet),fetchProducts({signal})]);
      return {rows:grants.data,status:status.data,product:products.find(p=>p.code==='site_audit')};
    }});
  if (query.isError) return <Button onClick={()=>query.refetch()}>Retry loading audit access</Button>;
  if (!query.data) return null;
  const {rows,status,product} = query.data;
  const prior = rows.filter(g=>g.active && /^[A-Z]/.test(g.code) &&
    (g.remaining.auditRuns || (g.code==='LIGHTHOUSE_SINGLE' && g.remaining.lighthouseRuns)));
  const credits = rows.filter(g=>!prior.includes(g)).reduce((n,g)=>n+(g.active && !g.trial?g.remaining.auditRuns:0),0);
  const trial = !status.used.includes(product.code);
  async function run(free,legacyCode) {
    if (busy) return;
    setBusy(true);
    setError('');
    const key = id+'-'+free+'-'+legacyCode;
    request.current[key] ||= crypto.randomUUID();
    try {
      await onStarted({requestId:request.current[key],trial:free,legacyCode,lighthouse:{strategies:[device]}});
      delete request.current[key];
    } catch(err) {
      setError(err.message);
      query.refetch();
    } finally {setBusy(false);}
  }
  return <Paper variant="outlined" sx={{p:2.5}}>
    <Stack spacing={2} alignItems="flex-start">
      <Typography component="h2" variant="body1" fontWeight={600}>Start an audit</Typography>
      <Typography>One full audit covers up to {product.limits.pagesPerAudit} pages and {product.limits.lighthouseRuns} Lighthouse reports. You have {credits} credits.</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {trial && <Alert severity="info">The free audit examines up to {product.trial.pagesPerAudit} pages and includes {product.trial.lighthouseRuns} Lighthouse report. Results stay available for {product.trial.reportDays} days.</Alert>}
      <TextField select label="Lighthouse device" size="small" sx={{minWidth:210}} value={device} onChange={e=>setDevice(e.target.value)}>
        <MenuItem value="mobile">Mobile</MenuItem><MenuItem value="desktop">Desktop</MenuItem>
      </TextField>
      <Stack direction="row" flexWrap="wrap" gap={1}>
        {trial && status.emailVerified && <Button disabled={busy} variant="outlined" onClick={()=>run(true)}>Run free limited audit</Button>}
        {prior.map((g,i)=><Button key={i} disabled={busy} onClick={()=>run(false,g.code)}>Use existing {g.name}</Button>)}
        {credits>0 && <Button disabled={busy} variant="contained" onClick={()=>run(false)}>Run full audit · 1 credit</Button>}
        <Button component={Link} to="/billing?offer=site_audit">{trial && !status.emailVerified?'Verify email to try free':'Buy an audit credit'}</Button>
      </Stack>
    </Stack>
  </Paper>;
}
