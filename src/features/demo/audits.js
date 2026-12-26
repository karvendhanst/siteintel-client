import { scans, labReports } from './sampleData.js';

const origin = 'https://store.example';
const audits = scans.map((scan,i)=>({
  id:'scan-'+(2-i),startUrl:origin+'/',status:'completed',healthScore:scan.score,
  pagesTotal:scan.pages,pagesCrawled:scan.pages,criticalIssues:scan.counts[0],
  createdAt:'2026-04-'+(i?'14':'28')+'T09:00:00Z',config:{maxPages:100},
  lighthouse:{total:2,completed:2}
}));
const types = Object.fromEntries(scans[0].issues.map(({title,advice})=>[title,{title,description:advice,recommendation:advice}]));
const runs = Object.entries(labReports['/products/mug']).map(([name,{scores,values}])=>({
  id:name.toLowerCase(),strategy:name.toLowerCase(),status:'completed',url:origin+'/products/mug',
  performanceScore:scores[0],accessibilityScore:scores[1],bestPracticesScore:scores[2],seoScore:scores[3],
  lcpMs:parseFloat(values[0])*1000,tbtMs:parseFloat(values[1]),cls:parseFloat(values[2]),
  fcpMs:1200,ttfbMs:280,speedIndexMs:2100,
  findings:[{id:'image',category:'performance',severity:'warning',savingsBytes:84000,title:'Reduce product image size',description:'Serve a smaller image for narrow screens.',score:0.5}]
}));

export function report(path,method){
  if(method!=='GET') throw Error('Sign up to manage audits');
  const {pathname,searchParams:q}=new URL(path,origin);
  if(pathname==='/issue-types') return types;
  if(pathname==='/audits') return audits;
  const [,,id,section,key,detail]=pathname.split('/');
  const index=audits.findIndex(a=>a.id===id);
  const scan=scans[index];
  if(!scan) throw Error('Sample audit unavailable');
  if(!section) return audits[index];
  const [critical,a,b]=scan.counts;
  if(section==='summary') return {healthScore:scan.score,issues:{bySeverity:{critical,warning:a+b,info:0}}};
  if(section==='lighthouse'){
    if(detail==='screenshots'){
      const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 520"><rect width="360" height="520" fill="#f7f5ef"/><g fill="#163532" font-family="sans-serif"><text x="24" y="42" font-size="18">STORE / HOME</text><rect x="24" y="65" width="312" height="270" fill="#d6dfdd"/><circle cx="235" cy="204" r="37" fill="none" stroke="#926044" stroke-width="13"/><rect x="114" y="144" width="119" height="132" rx="26" fill="#ae7750"/><ellipse cx="173" cy="149" rx="58" ry="14" fill="#694631"/><text x="24" y="380" font-size="24">Ceramic mug</text><rect x="24" y="420" width="312" height="54"/><text x="132" y="452" fill="white">Add to bag</text></g></svg>';
      return {finalScreenshot:'data:image/svg+xml,'+encodeURIComponent(svg)};
    }
    if(!key){
      const items=runs.filter(run=>!q.has('strategy')||q.get('strategy')===run.strategy);
      return {items,total:items.length};
    }
    const run=runs.find(r=>r.id===key);
    if(!run) throw Error('Unknown demo report');
    return run;
  }
  const issues=scan.issues.flatMap(({title,urls,advice,severity},i)=>urls.map((url,j)=>({
    id:i+'-'+j,issueType:title,pageUrl:origin+url,severity:severity.toLowerCase(),severityRank:i+1,
    message:advice,recommendation:advice
  })));
  if(section==='issues'){
    const items=issues.filter(r=>!q.has('severity')||r.severity===q.get('severity'));
    return {items,total:items.length};
  }
  const urls=[...new Set([...issues.map(i=>i.pageUrl),origin+'/summer-sale',...Array.from({length:scan.pages},(_,i)=>origin+'/journal/post-'+(i+1))])];
  const pages=urls.slice(0,scan.pages).map((url,i)=>({
    id:String(i),url,statusCode:url.endsWith('summer-sale')?404:200,
    title:scan.issues[1].urls.some(path=>origin+path===url)?'':(url.slice(origin.length+1)||'Home')+' | Store',
    isIndexable:!url.endsWith('summer-sale'),canonicalUrl:url,wordCount:235+i*9,h1Count:1,h2Count:3,h3Count:2,
    metaDescription:'Browse the store collection and discover new products.',imagesTotal:6,internalLinkCount:8,externalLinkCount:1,
    imagesMissingAlt:Number(scan.issues[2].urls.some(path=>origin+path===url)),responseTimeMs:110+i*7,issues:issues.filter(r=>r.pageUrl===url)
  }));
  if(key){
    const page=pages.find(p=>p.id===key);
    return {page,issues:page.issues,lighthouse:runs.filter(r=>r.url===page.url)};
  }
  const items=pages.filter(p=>(!q.has('status')||String(p.statusCode)[0]===q.get('status')[0])&&
    p.url.includes((q.get('search')||'').toLowerCase()));
  const size=Number(q.get('pageSize')||25), start=(Number(q.get('page')||1)-1)*size;
  return {items:items.slice(start,start+size),total:items.length};
}
