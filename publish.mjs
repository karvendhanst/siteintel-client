import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {loadEnv} from 'vite';
import {pages} from './src/features/public/content.js';

const env=loadEnv('production',process.cwd(),'VITE_');
const base=env.VITE_SITE_URL||process.env.CF_PAGES_URL;
const origin=base?new URL(base).origin:'';
const shell=await readFile('dist/index.html','utf8');
await writeFile('dist/shell.html',shell.replace('<head>','<head><meta name="robots" content="noindex,nofollow">'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const [path,[title,description,...sections]] of Object.entries(pages)){
  const file='dist'+(path==='/'?'/index':path)+'.html';
  const url=origin+path;
  const tags=Object.entries({title:title+' | SiteIntel',description,type:'website',url,image:origin+'/share.svg'})
    .map(([k,v])=>'<meta property="og:'+k+'" content="'+escape(v)+'">').join('');
  const schema=JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,url});
  const html=shell.replace(/<title>.*?<\/title>/,'<title>'+escape(title)+' | SiteIntel</title>')
    .replace(/<meta name="description"[^>]+>/,'<meta name="description" content="'+escape(description)+'">'+tags+
      '<link rel="canonical" href="'+escape(url)+'"><script data-site type="application/ld+json">'+schema+'</script>')
    .replace('<div id="root">','<div id="root"><main><h1>'+escape(title)+'</h1><p>'+escape(description)+'</p>'+
      sections.map(([h,p])=>'<h2>'+escape(h)+'</h2><p>'+escape(p)+'</p>').join('')+'</main>');
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,html);
}
if(origin) await writeFile('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  Object.keys(pages).map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>');
else console.warn('Set VITE_SITE_URL or CF_PAGES_URL for absolute metadata and sitemap.');
await writeFile('dist/robots.txt','User-agent: *\nAllow: /\n'+(origin?'Sitemap: '+origin+'/sitemap.xml\n':''));
await copyFile('src/assets/siteintel-logo.svg','dist/share.svg');
await copyFile('pages-worker.js','dist/_worker.js');
await writeFile('dist/_routes.json',JSON.stringify({
  version:1,include:['/*'],exclude:['/assets/*','/robots.txt','/sitemap.xml','/share.svg',...Object.keys(pages)]
}));
