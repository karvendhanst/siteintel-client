import {test} from 'node:test';
import assert from 'node:assert/strict';
import {report} from './traffic.js';
import {report as audits} from './audits.js';
import {searchReport} from './search.js';
import {visits} from './previewData.js';

test('sample traffic totals survive filtering, comparison and drill-down',()=>{
  for(const preset of ['today','7days','28days','90days']){
    const params={preset,isCompare:'true'};
    const {rows}=report('/breakdown',{...params,dimension:'country'}).data;
    const total=report('/summary',params).data.metrics.find(m=>m.key==='visits');
    assert.ok(total.previous>0);
    assert.equal(total.value,rows.reduce((s,r)=>s+r.visits,0));
    if(preset==='28days') assert.equal(total.value,visits.reduce((s,n)=>s+n,0));
    for(const row of rows){
      const filters=JSON.stringify([{dimension:'country',operator:'is',value:row.value}]);
      const times=report('/timeseries',{...params,filters}).data;
      assert.equal(times.points.reduce((s,r)=>s+r.visits,0),row.visits);
    }
  }
});
test('audit pages and issues agree, strategy filters work, writes fail',()=>{
  for(const scan of audits('/audits','GET')){
    const get=path=>audits('/audits/'+scan.id+path,'GET');
    assert.equal(get('/issues?severity=critical').total,scan.criticalIssues);
    assert.equal(get('/pages').total,scan.pagesTotal);
    assert.equal(get('/pages/0').page.url,scan.startUrl);
    assert.equal(get('/lighthouse?strategy=mobile').total,1);
    assert.throws(()=>audits('/audits/'+scan.id,'DELETE'));
  }
});
test('search dimensions reconcile with the filtered summary',()=>{
  const dates=Array.from({length:28},(_,i)=>String(i+1).padStart(2,'0'));
  const totals=dimension=>searchReport({type:'web',dimension,startDate:'10',endDate:'23'},dates)
    .reduce((n,g)=>n+g.clicks,0);
  assert.ok(totals('summary')>0);
  for(const dimension of ['query','page','date','device','country'])assert.equal(totals(dimension),totals('summary'));
});
