import { useId } from 'react';
import { Box, Button, Stack, Typography, useTheme } from '@mui/material';
import { Link } from 'react-router-dom';
import mark from '../assets/siteintel-mark.svg';

const copy = {
  overview: ['Connect your first website', 'Register a domain for free to explore traffic, site health and search performance.'],
  domains: ['Add your first domain', 'Enter your website address to get started. You can verify ownership in the next step.'],
  analytics: ['See how visitors find you', 'Verify a domain and install the tracker to see visits, traffic sources and conversions.'],
  audit: ['Check your website health', 'Verify your domain to check for broken links, SEO issues and slow pages.'],
  seo: ['Explore search performance', 'Verify your website, then connect Search Console to see clicks, impressions and queries.'],
  billing: ['Manage access by website', 'Verify a website to start trials, purchase tools and review usage. Registration is free.'],
  locked: ['Start collecting visitor data', 'Activate Analytics and confirm your tracker installation to start your trial.'],
  expired: ['Analytics access has expired', 'Renew Analytics to resume tracking and view your reports.'],
  google: ['Connect Google Search Console', 'Grant read-only access to see how this website performs in Google Search.'],
};

function Detail({ kind }) {
  if (kind === 'audit' || kind === 'verified') return <>
    <path d="M18 8 29 12v8q0 9-11 14Q7 29 7 20v-8Z" fill="#20bd99" fillOpacity=".14" stroke="#20ad91" strokeWidth="2"/>
    <path d="m13 20 4 4 7-8" stroke="#20ad91" strokeWidth="2.5"/>
    <path d="M39 16h21M39 23h14" stroke="currentColor" strokeWidth="3" opacity=".65"/>
  </>;
  if (kind === 'seo' || kind === 'google') return <>
    <path d="M9 14h25M9 21h18M9 28h13" stroke="currentColor" strokeWidth="3" opacity=".5"/>
    <circle cx="47" cy="18" r="9" stroke="currentColor" strokeWidth="3"/>
    <path d="m54 25 7 7" stroke="currentColor" strokeWidth="4"/>
  </>;
  if (kind === 'billing') return <>
    <rect x="9" y="9" width="49" height="25" rx="5" fill="currentColor" opacity=".14"/>
    <path d="M10 16h47M16 27h10" stroke="currentColor" strokeWidth="3"/>
    <circle cx="49" cy="27" r="3" fill="#22bc9c"/>
  </>;
  if (kind === 'domains') return <>
    <circle cx="25" cy="21" r="13" stroke="currentColor" strokeWidth="2"/>
    <ellipse cx="25" cy="21" rx="6" ry="13" stroke="currentColor" strokeWidth="1.6"/>
    <path d="M12 21h26m9 0h12m-6-6v12" stroke="currentColor" strokeWidth="2.5"/>
  </>;
  if (kind === 'analytics' || kind === 'locked' || kind === 'expired') return <>
    {[9,16,12,21,18,26].map((h,i)=><rect key={i} x={10+i*9} y={34-h} width="6" height={h} rx="2" fill="currentColor" opacity={.35+i*.13}/>)}
  </>;
  return <>
    <path d="M8 31 20 22 30 25 42 14 50 17 60 9V35H8Z" fill="currentColor" opacity=".12"/>
    <path d="M8 31 20 22 30 25 42 14 50 17 60 9" stroke="currentColor" strokeWidth="2.6"/>
    <circle cx="60" cy="9" r="3.5" fill="#22bc9c"/>
  </>;
}

function Illustration({ kind }) {
  const id = useId().replace(/:/g, '');
  const dark = useTheme().palette.mode === 'dark';
  const paint = name => 'url(#' + id + name + ')';
  const surface = dark ? '#253550' : '#fff';
  const edge = dark ? '#435778' : '#d6e1f6';
  return <Box component="svg" viewBox="0 0 280 158" aria-hidden="true"
    sx={{ display:'block', width:'min(232px, 100%)', color:dark ? '#94b7ff' : '#426ce4' }}>
    <defs>
      <pattern id={id+'dots'} width="11" height="11" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r=".9" fill="currentColor"/>
      </pattern>
      <radialGradient id={id+'fade'}>
        <stop offset=".35" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
      </radialGradient>
      <mask id={id+'mask'}><rect width="280" height="158" fill={paint('fade')}/></mask>
      <linearGradient id={id+'blue'} x2=".85" y2="1">
        <stop stopColor="#83a6ff"/><stop offset=".55" stopColor="#416be5"/><stop offset="1" stopColor="#2448ba"/>
      </linearGradient>
      <filter id={id+'lift'} x="-50%" y="-50%" width="200%" height="220%">
        <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor={dark?'#030b20':'#233f89'} floodOpacity={dark?'.4':'.14'}/>
      </filter>
    </defs>
    <rect width="280" height="158" fill={paint('dots')} mask={paint('mask')} opacity=".55"/>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-12 98 76)" filter={paint('lift')}>
        <rect x="45" y="37" width="112" height="81" rx="12" fill={paint('blue')}/>
        <path d="M46 55h110" stroke="white" strokeOpacity=".28"/>
        <path d="M57 46h.1m6 0h.1m6 0h.1" stroke="white" strokeWidth="3"/>
        <path d="M58 70h26M58 78h18" stroke="white" strokeOpacity=".67" strokeWidth="3.5"/>
        <path d="M58 103V95m8 8V89m8 14v-5m8 5V85" stroke="#a8ccff" strokeWidth="4"/>
      </g>
      <g transform="rotate(9 167 69)" filter={paint('lift')}>
        <rect x="106" y="24" width="110" height="88" rx="13" fill={surface} stroke={edge}/>
        <circle cx="199" cy="40" r="4" fill="#30bea0"/>
        <path d="M153 40h32m-18 17h33m-33 9h21" stroke={edge} strokeWidth="4"/>
      </g>
      <g filter={paint('lift')}>
        <rect x="95" y="36" width="82" height="82" rx="23" fill="#fff" stroke="#dbe5fa"/>
        <image href={mark} x="109" y="50" width="54" height="54"/>
      </g>
      <g transform="translate(164 86)" filter={paint('lift')}>
        <rect width="69" height="42" rx="11" fill={surface} stroke={edge}/>
        <Detail kind={kind}/>
      </g>
      <path d="M66 17q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7Z" fill="currentColor"/>
      <circle cx="237" cy="63" r="3" fill="#36c4aa"/>
      <circle cx="86" cy="131" r="2.5" fill="currentColor"/>
    </g>
  </Box>;
}

export default function SetupState({kind, pending, onAction, action, to='/websites', disabled, children}) {
  const [title,description] = pending
    ? ['Verify website ownership', 'Confirm ownership of '+pending+' using DNS, a meta tag or a verification file.']
    : copy[kind];
  return <Stack alignItems="center" justifyContent="center" textAlign="center"
    sx={{minHeight:'clamp(330px, 68dvh, 700px)',py:3,px:1}}>
    <Illustration kind={pending?'verified':kind}/>
    <Typography component="h2" sx={{mt:1.75,fontSize:'0.8125rem',fontWeight:500,lineHeight:1.4,letterSpacing:'-.02em'}}>
      {title}
    </Typography>
    <Typography variant="body2" color="text.secondary"
      sx={{mt:.75,mb:2.25,maxWidth:370,fontSize:'.78125rem',lineHeight:1.65,textWrap:'balance',overflowWrap:'anywhere'}}>
      {description}
    </Typography>
    <Button variant="contained" disabled={disabled} sx={{px:2, fontSize:'.78125rem',borderRadius:1.5}}
      {...(onAction?{onClick:onAction}:{component:Link,to})}>
      {action || (pending?'Verify domain':'Register domain')}
    </Button>
    {children}
  </Stack>;
}
