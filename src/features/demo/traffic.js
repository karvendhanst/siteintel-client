import dayjs from 'dayjs';
import { sessions } from './sampleData.js';

const places = {India:['IN','Tamil Nadu','Chennai'],'United States':['US','Oregon','Portland'],
  'United Kingdom':['GB','England','London'], Singapore:['SG','Singapore','Singapore']};
const recent=sessions.map((s,i)=>{
  const [countryCode,region,city]=places[s.country];
  const os=s.device==='Desktop'?'Windows':i%3?'Android':'iOS';
  return {...s,countryCode,region,city,visitorKey:'visitor-'+i,os,os_version:os==='Windows'?'Windows 11':os+' 17',
    browser:os==='iOS'?'Safari':i%5?'Chrome':'Firefox',channel:s.source,entry_page:s.page,exit_page:s.orders?'/checkout':s.page,
    referrer:({'Organic search':i%17?'google.com':'chatgpt.com',Social:'instagram.com',Email:'newsletter'})[s.source]||'Direct / None',
    title:s.page==='/'?'Home':s.page.slice(1),ai_assistant:s.source==='Organic search'&&i%17===0?'ChatGPT':'(none)',
    utm_source:s.source==='Email'?'newsletter':'(none)',utm_medium:s.source==='Email'?'email':'(none)',
    utm_content:s.source==='Email'?(i%2?'featured':'footer'):'(none)',utm_term:'(none)',event:'Purchase',
    utm_campaign:s.source==='Email'?'Spring collection':'(none)',hour:i%24};
});
// Repeat the seeded pattern with lower volume in earlier periods.
const rows=[6,5,4,3,2,1,0].flatMap(week=>week===0?recent:
  recent.filter((_,i)=>i%10>=week).map(r=>({...r,day:r.day-week*28,visitorKey:week+'-'+r.visitorKey})));
function metrics(list){
  const visits=list.length, conversions=list.reduce((n,r)=>n+r.orders,0);
  const views=list.reduce((n,r)=>n+r.views,0), returningVisitors=Math.floor(visits*.23);
  return {visitors:visits,visits,views,conversions,convertingSessions:conversions,returningVisitors,newVisitors:visits-returningVisitors,
    bounceRate:100*list.filter(r=>r.views===1).length/(visits||1),conversionRate:100*conversions/(visits||1),
    visitDuration:views*37/(visits||1),timeOnPage:37};
}
function group(list,key){
  const map=new Map();
  for(const item of list){
    const value=item[key]||'Purchase';
    if(!map.has(value)) map.set(value,[]);
    map.get(value).push(item);
  }
  return [...map].map(([value,items])=>({value,code:key==='country'?items[0].countryCode:null,...metrics(items)}));
}
export function report(path,p={}){
  if(path==='/context') return {data:{websites:[]}};
  const live=5+Math.floor(Date.now()/12000)%6;
  if(path==='/realtime') return {data:{activeVisitors:live}};
  const now=dayjs().startOf('day');
  const end=p.endDate?dayjs(p.endDate):now.subtract(p.preset==='yesterday'?1:0,'day');
  const count=p.startDate?end.diff(dayjs(p.startDate),'day')+1:parseInt(p.preset)||1;
  const filters=JSON.parse(p.filters||'[]');
  const sample=rows.filter(r=>filters.every(({dimension,operator,value})=>{
    const v=String(r[dimension]??'');
    return operator==='contains'?v.toLowerCase().includes(value.toLowerCase()):operator==='is_not'?v!==value:v===value;
  }));
  const period=last=>{
    const offset=now.diff(last,'day');
    return sample.filter(r=>{
    const age=28-r.day-offset;
    return age>=0&&age<count;
    });
  };
  const list=period(end), compare=p.isCompare==='true';
  const priorEnd=p.compareEndDate?dayjs(p.compareEndDate):end.subtract(count,'day');
  const previous=compare?period(priorEnd):[];
  const meta={interval:p.interval||"day",previous:compare && previous.length>0,allowedIntervals:['day','week','month']};
  const result=data=>({data,meta});
  if(path==='/summary'){
    const before=metrics(previous);
    return result({conversionsConfigured:true,metrics:Object.entries(metrics(list)).map(([key,value])=>({
      key,value,previous:meta.previous?before[key]:null,change:before[key]?100*(value-before[key])/before[key]:null
    }))});
  }
  if(path==='/timeseries'){
    const interval=p.interval||'day';
    const points=data=>group(data.map(r=>({...r,date:now.subtract(28-r.day,'day').startOf(interval).format('YYYY-MM-DD')})),'date')
      .map(r=>({...r,date:r.value}));
    return result({interval,points:points(list),previousPoints:points(previous)});
  }
  const limit=Number(p.limit||10),start=(Number(p.page||1)-1)*limit;
  const page=(all,extra={})=>result({rows:all.slice(start,start+limit),total:all.length,...extra});
  if(path==='/visitors') return page(list.slice().reverse().map((r,i)=>({...r,visits:1,online:i<live,
    lastSeen:dayjs().subtract(28-r.day,'day').subtract(i%300,'minute').toISOString()})));
  if(path==='/cta-clicks'){
    const clicks=group(list.filter(r=>r.views>1),'page').map(r=>({elementText:'View product',elementType:'link',
      pagePath:r.value,href:'/products/mug',clicks:r.visits,users:r.visits,clickRate:100*r.visits/list.length}));
    return page(clicks,{totalClicks:clicks.reduce((n,r)=>n+r.clicks,0)});
  }
  if(path==='/bot-traffic'){
    const flagged=Math.floor(list.length*.02);
    return result({flagged,visits:list.length,share:2,byType:[{value:'VPN',visits:flagged}],byNetwork:[{value:'Example VPN',visits:flagged}]});
  }
  const ai=path==='/ai-referrals';
  const all=group(ai?list.filter(r=>r.referrer==='chatgpt.com'):list,ai?'ai_assistant':p.dimension)
    .filter(r=>r.value.toLowerCase().includes((p.search||'').toLowerCase()));
  if(path==='/conversions/breakdown'&&compare){
    const before=new Map(group(previous,p.dimension).map(r=>[r.value,r.conversions]));
    for(const row of all){
      const n=before.get(row.value);
      row.change=n?100*(row.conversions-n)/n:null;
    }
  }
  for(const row of all) row.share=100*row.visitors/(list.length||1);
  const sort=p.sort||'visitors';
  all.sort((a,b)=>(p.order==='asc'?1:-1)*(sort==='value'?a.value.localeCompare(b.value):a[sort]-b[sort]));
  return page(all,{configured:true});
}
