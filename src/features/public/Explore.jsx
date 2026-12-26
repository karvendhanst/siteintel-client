import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {Button, LinearProgress, TextField} from '@mui/material';
import Arrow from '@mui/icons-material/ArrowForward';
import Check from '@mui/icons-material/CheckCircleOutline';
import {products,pages} from './content';
import {findings} from '../demo/previewData';
import './explore.css';

const samples=[
  [
    ['Visits by channel','Organic search|Direct|Social|Email',[3012,1654,1326,624]],
    ['Exit pages','/products|/collections|/journal|/offers',[1240,986,875,342]],
    ['Conversion rate by device','Desktop|Mobile|Tablet',[4.5,2.4,1.9],'%']
  ],
  [
    ['Pages crawled','Latest audit|Previous audit',[48,46]],
    ['Issues by type',findings.map(f=>f[0]).join('|'),[6,4,12]],
    ['Lighthouse · Mobile','Performance|Accessibility|Best practices|SEO',[72,88,96,91],'/100']
  ],
  [
    ['Clicks by query','woven rug|oak desk|ceramic mug|linen throw',[420,364,308,252]],
    ['Search impressions','woven rug|oak desk|ceramic mug|linen throw',[7455,6762,6069,5971]],
    ['Clicks by page','/products/rug|/products/desk|/products/mug|/products/throw',[420,364,308,252]]
  ]
];

function Chart({index,step}){
  const [label,names,values,unit='']=samples[index][step];
  const [focus,setFocus]=useState(0);
  const labels=names.split('|');
  return <div className={'si-data tone-'+index}>
    <div className="si-kicker">store.example</div>
    <h3>{label}</h3>
    <div className="si-metric" aria-live="polite">{values[focus].toLocaleString()}{unit} <small>{labels[focus]}</small></div>
    {labels.map((name,i)=><button key={name} aria-pressed={i===focus} onClick={()=>setFocus(i)}>
      <span>{name}</span><b>{values[i].toLocaleString()}{unit}</b>
      <span className="si-track"><i style={{width:100*values[i]/(unit==='/100'?100:Math.max(...values))+'%'}}/></span>
    </button>)}
    <a href={'/demo/'+products[index].demo}>Open interactive report ↗</a>
  </div>;
}

export function Explorer({index,select,product}){
  const [step,set]=useState(0);
  const active=products[index];
  return <section className="si-section">
    <div className="si-kicker">Explore the reports</div>
    <h2 className="si-heading">{active.headline}</h2>
    <div className="si-pills">{products.map((p,i)=><button key={p.code} aria-pressed={index===i} onClick={()=>{select(i);set(0)}}>
      {p.name}</button>)}</div>
    <div className="si-split">
      <div>{active.steps.map(([heading,copy],i)=><button className="si-choice" key={heading} aria-expanded={step===i} onClick={()=>set(i)}>
        <small>0{i+1}</small><strong>{heading}</strong><span>{step===i?'−':'+'}</span>
        {step===i&&<span className="si-explain">{copy}</span>}
      </button>)}
      <Button sx={{mt:2}} component={Link} to={active===product?'/docs':active.path} endIcon={<Arrow/>}>{active===product?'Read setup guide':'Explore '+active.name}</Button></div>
      <Chart key={index+'-'+step} index={index} step={step}/>
    </div>
  </section>;
}

export function Journey(){
  const [step,set]=useState(0);
  const steps=[['Register','Create an account with your email verification code.','Create account','/register'],
    ['Verify','Choose DNS or a homepage meta tag to confirm ownership.','Read verification guide','/docs'],
    ['Connect','Install the tracker, start a crawl or authorize Search Console.','Compare access','/pricing'],
    ['Explore','Filter traffic, inspect a page or review search clicks.','Try the live demo','/demo']];
  const [,copy,label,url]=steps[step];
  return <section className="si-journey"><div className="si-kicker">Getting started</div>
    <h2 className="si-heading">From first visit to first fix</h2>
    <div className="si-road">{steps.map(([name],i)=><button key={name} onClick={()=>set(i)} aria-pressed={i===step}>
      <span>{i<step?<Check fontSize="small"/>:i+1}</span>{name}</button>)}</div>
    <div className="si-next" aria-live="polite"><p>{copy}</p><Button href={url} variant="outlined" endIcon={<Arrow/>}>{label}</Button></div>
  </section>;
}

export function Reader({path}){
  const [title,intro,...sections]=pages[path];
  const [active,set]=useState(0);
  const [query,search]=useState('');
  const [done,mark]=useState([]);
  const docs=path==='/docs', blog=path==='/blog', contact=path==='/contact', about=path==='/about';
  const email=import.meta.env.VITE_SUPPORT_EMAIL;
  const matches=sections.map((_,i)=>i).filter(i=>sections[i].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const current=matches.includes(active)?active:matches[0];
  const [heading,text]=sections[current]||[];
  const contents=useRef(null);
  useEffect(()=>{
    const rail=contents.current;
    const item=rail.querySelector('[aria-pressed=true]');
    if(item && rail.scrollWidth>rail.clientWidth){
      rail.scrollLeft+=item.getBoundingClientRect().left-rail.getBoundingClientRect().left;
    }
  },[current]);
  const category=docs?'Documentation':blog?'Insights':contact?'Help centre':about?'Our product':'Policies';
  return <div className="si-reader">
    <div className="si-reader-head"><div className="si-kicker">{category}</div><h1>{title}</h1><p>{intro}</p></div>
    {about&&<Journey/>}
    {docs&&<div className="si-progress">
      <TextField size="small" label="Search the guide" type="search" value={query} onChange={e=>search(e.target.value)}/>
      <div>{done.length} of {sections.length} topics reviewed<LinearProgress sx={{mt:1}} variant="determinate" value={100*done.length/sections.length}/></div>
    </div>}
    <div className="si-library">
      <div ref={contents} className="si-contents">{matches.map(i=><button key={i} onClick={()=>set(i)} aria-pressed={current===i}>
        {done.includes(i)?<Check color="success"/>:<small>0{i+1}</small>}
        {sections[i][0].replace(/^\d+\. /,'')}<Arrow fontSize="small"/>
      </button>)}</div>
      {heading?<div className="si-page" key={heading}>
        <div className="si-kicker">{category} / {current+1} of {sections.length}</div>
        <h2>{heading}</h2><p>{text}</p>
        <div className="si-actions">
          {docs&&<Button variant="outlined" startIcon={<Check/>} onClick={()=>mark(done.includes(current)?done.filter(i=>i!==current):[...done,current])}>{done.includes(current)?'Mark unread':'Mark reviewed'}</Button>}
          {blog&&<Button href={current?'/demo/audit/scan-2':'/demo/seo-reports'}>Explore the example ↗</Button>}
          {matches.indexOf(current)<matches.length-1&&<Button endIcon={<Arrow/>} onClick={()=>set(matches[matches.indexOf(current)+1])}>Next topic</Button>}
        </div>
      </div>:<div role="status">No matching topics. <Button onClick={()=>search('')}>Reset search</Button></div>}
    </div>
    {contact&&<div className="si-next">{email?<Button href={'mailto:'+email} variant="contained">Email support</Button>:<p>Direct support contact details are pending publication.</p>}</div>}
    <div className="si-actions"><Button component={Link} to={docs?'/pricing':'/docs'}>{docs?'Compare products':'Setup guide'}</Button>
      {!contact&&<Button component={Link} to="/contact">Support</Button>}</div>
  </div>;
}
