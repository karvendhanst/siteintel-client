import {Explorer, Journey, Reader} from './Explore';
﻿import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Menu, MenuItem, Stack, Typography } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SiteIntelBrand from '../../components/SiteIntelBrand';
import { ModeToggle } from '../../theme/Appearance';
import { useAuth } from '../auth/AuthContext';
import { pages, products } from './content';
import Pricing from './Pricing';
import ReportPreview from './ReportPreview';
import './public.css';

const resources=['/docs','/blog','/about','/contact'];
const productPaths=products.map(p=>p.path);
const questions=[
  ['Can I explore without signing up?','Yes. Open the live demo to explore store.example. Trials use your own verified website and have separate limits.'],
  ['Which product should I start with?','Use Analytics to measure visits and conversions, Site Audit to inspect technical issues, and SEO Reports to understand Google searches.'],
  ['Can I buy a single product?','Analytics and Site Audit are sold individually. All Access combines Analytics, Site Audit and SEO Reports for one verified website when bundle checkout is available.'],
  ['How many websites can I add?','You can register multiple websites up to your account limit. Switch websites in the dashboard to manage access separately.'],
  ['What happens when access expires?','Analytics collection pauses at the event limit. Renew manually in Billing & Usage to continue access. Check the displayed start date before confirming. Unused All Access audit credits expire with the plan.'],
  ['Can I upgrade or turn off renewal?','There are no automatic charges or tier upgrades. Review your next purchase and remaining allowance in Billing & Usage.'],
  ['Where can I get help?',<>Read the <Link to="/docs">setup guide</Link> or visit <Link to="/contact">support</Link>.</>]
];
function Dropdown({label,paths}){
  const [anchor,set]=useState(null);
  useEffect(()=>{
    if(!anchor) return;
    const dismiss=()=>set(null);
    window.addEventListener('scroll',dismiss,{passive:true});
    window.addEventListener('resize',dismiss);
    return ()=>{
      window.removeEventListener('scroll',dismiss);
      window.removeEventListener('resize',dismiss);
    };
  },[anchor]);
  return <><Button color="inherit" aria-label={label} aria-haspopup="menu" aria-expanded={!!anchor}
    onClick={e=>set(e.currentTarget)}>{label==='Menu'?<MenuIcon/>:label+' ▾'}</Button>
    <Menu disableScrollLock anchorEl={anchor} open={!!anchor} onClose={()=>set(null)}>
      {paths.map(path=><MenuItem key={path} component={Link} to={path} reloadDocument={path==='/demo'} onClick={()=>set(null)}>
        {pages[path]?.[0]||({'/demo':'Live demo','/sign-in':'Sign in'})[path]}
      </MenuItem>)}
    </Menu></>;
}
function Showcase({product,user}){
  const [index,select]=useState(Math.max(0,products.indexOf(product)));
  const active=products[index];
  return <>
    <section className="si-hero">
      <div className="si-copy">
        <Typography component="span" color="primary" className="eyebrow">{product?.name||'Website intelligence'}</Typography>
        <h1>{product?.headline||<>Your website.<br/><span style={{color:"var(--accent)"}}>Fully understood.</span></>}</h1>
        <Typography color="text.secondary">{pages[product?.path||'/'][1]}</Typography>
        <Stack direction="row" gap={1.5} flexWrap="wrap">
          <Button variant="contained" component={Link} to={user?'/home':'/register'}>{user?'Dashboard':'Get started'}</Button>
          <Button variant="outlined" href={'/demo/'+active.demo}>Explore live demo ↗</Button>
        </Stack>
      </div>
      <div className="scene"><ReportPreview index={index} setIndex={select}/>
      </div>
    </section>
    <Explorer index={index} select={select} product={product}/>
    <Journey/>
    <Pricing code={product?.code}/>
    <section className="si-section si-faq"><h2 className="si-heading">Frequently asked questions</h2>
      {[...(product?[product.faq]:products.map(p=>p.faq)),...questions].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <section className="si-section si-final"><h2 className="si-heading">See what’s happening on your site.</h2>
      <Button component={Link} to={user?'/websites':'/register'} variant="contained">Get started</Button></section>
  </>;
}
export default function PublicSite({path}){
  const {user}=useAuth();
  const product=products.find(p=>p.path===path);
  return <Box className="si-public" sx={t=>({'--surface':t.palette.background.default,'--line':t.palette.divider,'--accent':t.palette.primary.main,'--on-accent':t.palette.primary.contrastText,'--paper':t.palette.background.paper,'--positive':t.palette.success.main})}>
    <header><Link to="/" aria-label="SiteIntel home"><SiteIntelBrand/></Link>
      <nav><Dropdown label="Products" paths={productPaths}/><Link to="/pricing">Pricing</Link><a href="/demo">Live demo</a><Dropdown label="Resources" paths={resources}/></nav>
      <Stack direction="row" alignItems="center" gap={1}><ModeToggle/>
        {!user&&<Button className="signin" component={Link} to="/sign-in">Sign in</Button>}
        <Button variant="contained" component={Link} to={user?'/home':'/register'}>{user?'Dashboard':'Get started'}</Button>
        <div className="compact"><Dropdown label="Menu" paths={[...productPaths,'/pricing','/demo',...resources,'/sign-in']}/></div>
      </Stack>
    </header>
    <main>{path==='/'||product?<Showcase key={path} product={product} user={user}/>:path==='/pricing'?<Pricing full/>:
      <Reader key={path} path={path}/>}</main>
    <footer>{Object.entries({Products:productPaths,Resources:['/docs','/blog','/pricing'],Company:['/about','/contact'],Legal:['/privacy','/terms','/refund-policy']}).map(([heading,paths])=>
      <Stack spacing={1} key={heading}><strong>{heading}</strong>{paths.map(p=><Link key={p} to={p}>{pages[p][0]}</Link>)}</Stack>)}</footer>
  </Box>;
}
