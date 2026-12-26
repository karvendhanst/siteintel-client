const site='https://store.example/';
const dimensions={
  summary:['store.example'],query:['linen throw','ceramic mug','oak desk','woven rug'],
  page:['/products/throw','/products/mug','/products/desk','/products/rug'].map(path=>site+path.slice(1)),
  country:['ind','usa','gbr','sgp'],device:['MOBILE','DESKTOP','TABLET'],
  searchAppearance:['Product snippets','Merchant listings']
};
export function searchReport(body,dates){
  if(body.kind==='sites') return [site];
  if(body.kind==='sitemaps') return [{path:site+'sitemap.xml',lastDownloaded:dates.at(-1),errors:0,warnings:0}];
  if(body.kind==='inspect'){
    const url=body.inspectionUrl;
    if(!url) return null;
    const found=url===site||dimensions.page.includes(url);
    return {indexStatusResult:found?{coverageState:'Indexed',lastCrawlTime:dates.at(-1),indexingState:'Allowed',
      pageFetchState:'Successful',robotsTxtState:'Allowed',googleCanonical:url,userCanonical:url}:
      {coverageState:'URL unavailable in the demo. Try '+site+'products/mug'}};
  }
  if(body.offset) return [];
  const values=body.dimension==='date'?dates:dimensions[body.dimension];
  const groups=values.map(key=>({keys:[key],clicks:0,impressions:0,position:0}));
  const factor=({web:1,image:.5,video:.2,news:.15,discover:.1,googleNews:.08})[body.type];
  dates.forEach((date,i)=>{
    if(date<body.startDate||date>body.endDate)return;
    const group=groups[i%groups.length];
    const impressions=Math.round((600+i*14+(i%5)*85)*factor);
    group.clicks+=Math.round((24+i+(i%4)*7)*factor);
    group.impressions+=impressions;
    group.position+=(12-i/5)*impressions;
  });
  return groups.filter(g=>g.impressions).map(g=>({...g,ctr:g.clicks/g.impressions,position:g.position/g.impressions}));
}
