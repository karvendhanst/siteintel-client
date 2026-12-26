import { useId, useState } from 'react';
import { visits } from '../demo/previewData';
import './visitChart.css';

const weeks = Array.from({length:4}, (_,i) => {
  const days = visits.slice(i*7,i*7+7);
  return {days, total:days.reduce((sum,n)=>sum+n,0)};
});
const total = weeks.reduce((sum,w)=>sum+w.total,0);
const growth = Math.round((weeks[3].total/weeks[2].total-1)*100);
const peak = visits.indexOf(Math.max(...visits));
const x = i => 8 + i*18;
const y = count => 183-count*.34;
// Keep each curve between its endpoints so peaks match the daily counts.
const curve = visits.map((count,i)=>{
  if(!i) return 'M'+x(i)+' '+y(count);
  const mid=x(i)-9;
  return 'C'+[mid,y(visits[i-1]),mid,y(count),x(i),y(count)].join(' ');
}).join(' ');

export default function VisitChart(){
  const id = useId().replaceAll(':','');
  const [day,select] = useState(peak);
  const px=x(day), py=y(visits[day]);
  const ratio=px/502;
  return <div className="visit-chart">
    <div className="visit-stats">
      <div>Visits · Last 28 days<strong>{total.toLocaleString('en-IN')}</strong></div>
      <div><b>↗ {growth}%</b>Week 4 vs week 3</div>
    </div>
    <div className="visit-plot">
      <svg viewBox="0 0 502 190" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id+'line'}>
            <stop stopColor="#8c7bff"/><stop offset=".55" stopColor="#518eff"/><stop offset="1" stopColor="#17bfaf"/>
          </linearGradient>
          <linearGradient id={id+'fill'} x2="0" y2="1">
            <stop stopColor="#32c3cc" stopOpacity=".32"/><stop offset=".6" stopColor="#568fff" stopOpacity=".18"/>
            <stop offset="1" stopColor="#718bff" stopOpacity=".015"/>
          </linearGradient>
        </defs>
        {[47,81,115,149,183].map(h=><line key={h} x1="8" x2="494" y1={h} y2={h} stroke="currentColor" strokeOpacity=".13" strokeDasharray="3 5"/>)}
        <path d={curve+' L494 183 H8 Z'} fill={'url(#'+id+'fill)'}/>
        <path d={curve} stroke={'url(#'+id+'line)'} fill="none" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        <path d={'M'+px+' '+py+' V183'} stroke="currentColor" opacity=".48" strokeDasharray="4 4"/>
      </svg>
      <div className="visit-point" style={{left:ratio*100+'%',top:py/190*100+'%'}}/>
      <output style={{left:ratio*100+'%',top:py/190*100+'%',transform:'translate(-'+ratio*100+'%,calc(-100% - 13px))'}}>
        Day {day+1} <strong>{visits[day]} visits</strong>
      </output>
      <input type="range" min={0} max={27} value={day} aria-label="Daily visits" aria-valuetext={'Day '+(day+1)+', '+visits[day]+' visits'}
        onChange={e=>select(Number(e.target.value))}
        onPointerMove={e=>{
          if(e.pointerType!=='mouse'||e.buttons) return;
          const rect=e.currentTarget.getBoundingClientRect();
          select(Math.max(0,Math.min(27,Math.round(((e.clientX-rect.left)*502/rect.width-8)/18))));
        }}/>
    </div>
    <div className="visit-weeks" aria-label="Weekly visits" role="group">
      {weeks.map(({days,total},i)=><button key={i} aria-pressed={Math.floor(day/7)===i}
        onClick={()=>select(i*7+days.indexOf(Math.max(...days)))}>
        Week {i+1}<strong>{total.toLocaleString('en-IN')}</strong>
        <span aria-hidden="true">{days.map((v,j)=><i key={j} style={{height:v/405*100+'%'}}/>)}</span>
      </button>)}
    </div>
  </div>;
}
