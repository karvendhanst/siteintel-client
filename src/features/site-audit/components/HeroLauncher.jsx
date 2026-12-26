import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useWebsites } from '../../../contexts/WebsiteContext';
import { createAnalyticsClient } from '../../../services/analyticsHttp';

const api = createAnalyticsClient();
import { Alert, Button, Paper, Stack, Typography, MenuItem, TextField } from '@mui/material';

export default function HeroLauncher({onStarted}) {
  const {selectedDomainId:id} = useWebsites();
  const [device,setDevice] = useState('mobile');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const request = useRef({});
  const query = useQuery({queryKey:['billing','audit-policy',id],enabled:!!id,refetchInterval:30000,
    queryFn:async ({signal})=>{
      const quiet = {showErrorToast:false};
      const [grants,status] = await Promise.all([
        api.get('/analytics/domains/'+id+'/access',{},signal,quiet),
        api.get('/billing/trials',{},signal,quiet)]);
      return {rows:grants.data,status:status.data};
    }});
  if (query.isError) return <Button onClick={()=>query.refetch()}>Retry loading audit access</Button>;
  if (!query.data) return null;
  const {rows,status} = query.data;
  const prior = rows.filter(g=>g.active && /^[A-Z]/.test(g.code) &&
    (g.remaining.auditRuns || (g.code==='LIGHTHOUSE_SINGLE' && g.remaining.lighthouseRuns)));
  const credits = rows.filter(g=>!prior.includes(g)).reduce((n,g)=>n+(g.active && !g.trial?g.remaining.auditRuns:0),0);
  const trial = !status.used.includes('site_audit');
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
  return <Paper variant="outlined" sx={{px:{xs:1.25,sm:2.5},py:1}}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" aria-label="Start an audit" role="group"
      sx={{gap:{xs:1,sm:2},py:1.5,flexWrap:'wrap'}}>
      <Typography component="h2" variant="body1" fontWeight={500} sx={{display:{xs:'none',sm:'block'},mr:'auto'}}>Start an audit</Typography>
      <TextField select label="Lighthouse device" size="small" sx={{minWidth:{xs:142,sm:190}}} value={device} onChange={e=>setDevice(e.target.value)}>
        <MenuItem value="mobile">Mobile</MenuItem><MenuItem value="desktop">Desktop</MenuItem>
      </TextField>
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{maxWidth:'100%','& .MuiButton-root':{px:{xs:1,sm:1.75}}}}>
        {trial && status.emailVerified && <Button disabled={busy} variant="outlined" onClick={()=>run(true)}>Run free audit</Button>}
        {prior.map((g,i)=><Button key={i} disabled={busy} onClick={()=>run(false,g.code)}>Use existing {g.name}</Button>)}
        {credits>0 && <Button disabled={busy} variant="contained" onClick={()=>run(false)}>Run full audit</Button>}
        {!credits && !prior.length && <Button component={Link} to="/billing?offer=site_audit">{trial && !status.emailVerified?'Verify email to try free':'View audit options'}</Button>}
      </Stack>
    </Stack>
    {error && <Alert severity="error">{error}</Alert>}
  </Paper>;
}
