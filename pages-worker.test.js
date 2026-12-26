import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './pages-worker.js';
import {pages} from './src/features/public/content.js';
import {readFile} from 'node:fs/promises';

test('deep links load the private shell while public routes keep their HTML',async()=>{
  const env={ASSETS:{fetch:req=>new URL(req.url).pathname}};
  for(const path of ['/demo/analytics','/audit/a/lighthouse/b','/register','/seo-reports','/billing?offer=site_audit']){
    assert.equal(await worker.fetch(new Request('https://ui.example'+path),env),'/shell');
  }
  for(const path of Object.keys(pages)) assert.equal(await worker.fetch(new Request('https://ui.example'+path),env),path);
});
test('API proxy preserves method and query and refuses an insecure upstream',async t=>{
  const req=new Request('https://ui.example/v1/public/products?test=1');
  assert.equal((await worker.fetch(req,{API_ORIGIN:'http://api.example'})).status,503);
  t.mock.method(globalThis,'fetch',async request=>{
    assert.equal(request.url,'https://api.example/v1/public/products?test=1');
    assert.equal(request.method,'GET');
    return new Response('ok');
  });
  const response=await worker.fetch(req,{API_ORIGIN:'https://api.example'});
  assert.equal(await response.text(),'ok');
  assert.match(response.headers.get('cache-control'),/no-store/);
});
test('generated titles and canonicals cover only public pages',async()=>{
  for(const [path,[title]] of Object.entries(pages)){
    const html=await readFile('dist'+(path==='/'?'/index':path)+'.html','utf8');
    assert.ok(html.includes('<title>'+title+' | SiteIntel</title>'));
    assert.ok(html.includes('rel="canonical"'));
    assert.ok(html.includes('property="og:image"'));
  }
  const shell=await readFile('dist/shell.html','utf8');
  assert.match(shell,/noindex/);
  const robots=await readFile('dist/robots.txt','utf8');
  if(robots.includes('Sitemap:')){
    const xml=await readFile('dist/sitemap.xml','utf8');
    assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname),Object.keys(pages));
  }
});
