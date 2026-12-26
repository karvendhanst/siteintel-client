import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Button, Avatar, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { useWebsites } from '../contexts/WebsiteContext';
import { fetchProducts } from '../features/public/Pricing';
import { ModeToggle } from '../theme/Appearance';
import NdeCommonLoader from '../loader/NdeCommonLoader';
import { createAnalyticsClient } from '../services/analyticsHttp';

const api = createAnalyticsClient();
const date = value => new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});

function Panel({title,children}) {
  return <Paper component="section" variant="outlined" sx={{p:{xs:2,sm:2.5},minWidth:0}}>
    <Typography component="h2" fontWeight={500} mb={2}>{title}</Typography>
    {children}
  </Paper>;
}

function Plans() {
  const {selectedDomainId:id,verified,selectWebsite,loadingWebsites,websiteError,refreshWebsites}=useWebsites();
  const access=useQuery({
    queryKey:['billing','access',id],enabled:Boolean(id),refetchInterval:30000,
    queryFn:async ({signal})=>(await api.get('/analytics/domains/'+id+'/access',{},signal,{showErrorToast:false})).data
  });
  const catalog=useQuery({queryKey:['public','products'],queryFn:fetchProducts,enabled:!!id,staleTime:60000});
  const trials=useQuery({queryKey:['billing','trials',id],enabled:!!id,
    queryFn:async ({signal})=>(await api.get('/billing/trials',{domainId:id},signal,{showErrorToast:false})).data});
  if (loadingWebsites) return <NdeCommonLoader height={80}/>;
  if (websiteError) return <Button onClick={()=>refreshWebsites()}>Retry loading websites</Button>;
  if (!id) return <Stack alignItems="start" gap={1}>
    <Typography variant="body2">Verify a website to see its plans and usage.</Typography>
    <Button component={Link} to="/websites" variant="outlined">Manage websites</Button>
  </Stack>;
  const plans=(access.data || []).filter(g=>!g.revoked && (g.active || Date.parse(g.startsAt)>Date.now())
    && (g.code!=='site_audit' || !g.active || g.remaining.auditRuns>0));
  const seoTrial=catalog.data?.find(p=>p.code==='seo_reports')?.trial;
  const audit=catalog.data?.find(p=>p.code==='site_audit');
  const credits=plans.reduce((sum,g)=>sum+(g.active && !g.trial ? g.remaining.auditRuns || 0 : 0),0);
  return <Stack gap={2}>
    <TextField select label="Verified website" size="small" value={id} onChange={e=>selectWebsite(e.target.value)}>
      {verified.map(site=><MenuItem key={site.domainId} value={site.domainId}>{site.host}</MenuItem>)}
    </TextField>
    {access.isLoading ? <NdeCommonLoader height={72}/> : access.isError ?
      <Alert severity="warning" action={<Button onClick={()=>access.refetch()}>Retry</Button>}>Unable to load plans.</Alert> :
      !plans.length ? <Typography variant="body2">No active plan or unused audit credits.</Typography> :
      plans.map((g,i)=><Box key={g.code+i} sx={{p:2,bgcolor:'action.hover',borderRadius:1,border:1,borderColor:'divider'}}>
        <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="space-between">
          <Typography fontWeight={500}>{g.name}</Typography>
          <Typography variant="body2" sx={{display:'flex',alignItems:'center',gap:.75,'&:before':{content:'""',width:6,height:6,borderRadius:'50%',bgcolor:'currentColor'}}} color={g.active?'success.main':'primary.main'}>
            {!g.active?'Scheduled':g.trial?'Trial active':'Active'}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {!g.active && 'Starts '+date(g.startsAt)+' · '}{g.expiresAt?'Expires '+date(g.expiresAt):'No expiry'}
        </Typography>
        {g.active && g.features.analytics && <Stack gap={1} mt={2}>
          <LinearProgress variant="determinate" aria-label="Events remaining"
            value={Math.min(100,100*g.remaining.analyticsEvents/(g.limits.analyticsEvents||1))}
            sx={{height:6,borderRadius:1}}/>
          <Typography variant="body2">{g.remaining.analyticsEvents.toLocaleString()} events remaining of {g.limits.analyticsEvents.toLocaleString()}</Typography>
        </Stack>}
        {g.features.analytics && <Typography variant="body2">{g.limits.retentionDays} days of Analytics history</Typography>}
        {g.features.seo && <Typography variant="body2">{g.limits.historyDays} days of search history · {g.trial?'One saved report':g.limits.properties+' Search Console property'}</Typography>}
        {g.active && g.features.siteAudit && g.code==='all_access' && <Typography variant="body2">{g.remaining.auditRuns} audit credits remaining in this plan</Typography>}
      </Box>)}
    {access.isSuccess && <Box sx={{borderTop:1,borderColor:'divider',pt:2}}>
      <Stack direction="row" justifyContent="space-between" gap={1}>
        <Typography fontWeight={500}>Site Audit credits</Typography>
        <Typography color="primary.main">{credits.toLocaleString()} available</Typography>
      </Stack>
      {audit && <Typography variant="body2" sx={{mt:.75}}>Full audit · Up to {audit.limits.pagesPerAudit} pages,
        {' '}{audit.limits.lighthouseRuns} Lighthouse reports · Reports kept for {audit.limits.reportDays} days</Typography>}
      {audit?.trial && trials.data && !trials.data.used.includes(audit.code) &&
        <Typography variant="body2" sx={{mt:.75}}>Free audit · Up to {audit.trial.pagesPerAudit} pages,
          {' '}{audit.trial.lighthouseRuns} Lighthouse report · Reports kept for {audit.trial.reportDays} days</Typography>}
    </Box>}
    {access.isSuccess && seoTrial && trials.data && !trials.data.used.includes('seo_reports') &&
      !plans.some(g=>g.features.seo) && <Box sx={{borderTop:1,borderColor:'divider',pt:2}}>
        <Typography fontWeight={500}>SEO Reports trial</Typography>
        <Typography variant="body2">{seoTrial.hours} hours from the first successful sync · {seoTrial.historyDays} days of search history · One saved report</Typography>
      </Box>}
    <Button component={Link} to="/billing" variant="contained">Manage billing &amp; usage</Button>
  </Stack>;
}

export default function Settings({demo=false}) {
  const {user,logout}=useAuth(demo);
  const {verified,websites,loadingWebsites,websiteError}=useWebsites();
  const [busy,setBusy]=useState(false);
  const name=user?.name?.trim();
  const initial=Array.from(name || user?.email || '?')[0].toUpperCase();
  return <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',md:demo?'1fr':'repeat(2,minmax(0,1fr))'},alignItems:'start'}}>
    <Stack gap={2} minWidth={0}>
      {!demo && <Paper variant="outlined" component="section" aria-label="Profile" sx={{overflow:'hidden'}}>
        <Stack direction="row" alignItems="center" gap={2} sx={{p:{xs:2,sm:2.5},
          background:theme=>'linear-gradient(115deg,'+theme.palette.primary.main+'28,transparent)'}}>
          <Avatar sx={{height:54,width:54,fontSize:23,fontWeight:500,bgcolor:'primary.main',color:'primary.contrastText'}}>{initial}</Avatar>
          <Box sx={{minWidth:0,overflowWrap:'anywhere'}}>
            <Typography component="h2" sx={{fontSize:16,fontWeight:500}}>{name || 'My profile'}</Typography>
            <Typography variant="body2">{user?.email}</Typography>
          </Box>
        </Stack>
        <Stack direction="row" alignItems="center" flexWrap="wrap" gap={2} justifyContent="space-between"
          sx={{p:2,borderTop:1,borderColor:'divider'}}>
          <Box>
            <Typography variant="caption">Account role</Typography>
            <Typography sx={{textTransform:'capitalize'}}>{user?.role || 'Not provided'}</Typography>
          </Box>
          {!loadingWebsites && !websiteError && <Box>
            <Typography variant="caption">Verified websites</Typography>
            <Typography>{verified.length} of {websites.length}</Typography>
          </Box>}
          <Button component={Link} to="/websites" size="small">Manage websites →</Button>
        </Stack>
      </Paper>}
      <Panel title="Appearance">
        <ModeToggle/>
        <Typography variant="caption" sx={{display:'block',mt:1.5}}>Your theme is saved on this device.</Typography>
      </Panel>
      {!demo && <Button variant="contained" color="error" loading={busy} sx={{alignSelf:'start',minWidth:120,bgcolor:'#c62828',color:'white','&:hover':{bgcolor:'#a51f1f'}}}
        onClick={async()=>{setBusy(true);try {await logout();} catch { /* Auth clears the local session and reports request errors. */ }}}>
        Sign out
      </Button>}
    </Stack>
    {!demo && <Panel title="Current plans"><Plans/></Panel>}
  </Box>;
}
