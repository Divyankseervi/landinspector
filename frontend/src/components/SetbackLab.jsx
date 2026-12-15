import { useEffect, useState } from "react";
import "./SetbackLab.css";

// Fictional two-lobed parcel. No imagery or external lookup required.
export const example = [[0,0],[41,0],[41,16],[62,16],[62,0],[102,0],
  [106,37],[62,48],[62,24],[41,24],[41,42],[5,38]]
  .map(([x,y])=>[12.97+y/111195,79.15+x/108360]);
const number = value => value.toLocaleString("en-IN",{maximumFractionDigits:2});

export function Plan({base, current}) {
  const ring = base.geometry.coordinates[0][0];
  const scale = Math.cos(ring[0][1]*Math.PI/180);
  const project = ([x,y])=>[(x-ring[0][0])*scale*111195,(ring[0][1]-y)*111195];
  const bounds = [0,1].map(i=>ring.map(p=>project(p)[i]));
  const [left,top] = bounds.map(a=>Math.min(...a));
  const [width,height] = bounds.map(a=>Math.max(...a)-Math.min(...a));
  const pad = Math.max(width,height)*.08;
  const path = feature => feature.geometry?.coordinates.flatMap(poly=>
    poly.map(line=>"M"+line.map(project).join(" L")+" Z")).join(" ");
  return <svg viewBox={[left-pad,top-pad,width+2*pad,height+2*pad].join(" ")}
    role="img" aria-label="Original parcel outline and remaining interior in green">
    <path d={path(base)} fill="#ba925b55" stroke="#ffcd87" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
    <path d={path(current)} fill="#49d4a2" fillRule="evenodd" stroke="#afffe1" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
    {ring.slice(1).map((p,i)=><circle key={i} cx={project(p)[0]} cy={project(p)[1]} r={pad*.068} fill="#ffe0a6"/>)}
  </svg>;
}

export default function SetbackLab({points,token,call,download,edit}) {
  const [index,setIndex]=useState(2);
  const [data,setData]=useState(null);
  const [error,setError]=useState("");
  const demo = points.length===0;
  useEffect(()=>{
    let active=true;
    setData(null);setError("");
    call("/setbacks",{method:"POST",token,body:{coordinates:demo?example:points,include_osm:false}})
      .then(result=>{if(active)setData(result)})
      .catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false};
  },[points,token,demo,call]);
  if(error)return <div role="alert" className="ts-alert">{error}<button onClick={edit}>Edit boundary</button></div>;
  if(!data)return <p role="status">Calculating interior boundaries…</p>;
  const current=data.features[index], p=current.properties;
  return <section className="setlab">
    <div className="plan">
      <div className="plan-head"><span>{demo?"SAMPLE PARCEL":"YOUR BOUNDARY"} / {number(data.source_area_m2)} m²</span><span>↑ N</span></div>
      <Plan base={data.features[0]} current={current}/>
      <div className="plan-head"><span>▰ Remaining interior</span><span>◇ Original boundary</span></div>
    </div>
    <div className="offsets">
      <small>UNIFORM INSET / {p.offset_m} m</small>
      <h2 aria-live="polite">{number(p.remaining_m2)} m²</h2>
      <p>{p.retained_pct}% retained · {number(p.removed_m2)} m² removed</p>
      <strong>{p.pieces===0?"No interior remains":p.pieces===1?"One continuous area":p.pieces+" separate areas"}</strong>
      <div className="choices">{data.features.map(({properties:f},i)=>
        <button key={i} aria-pressed={i===index} onClick={()=>setIndex(i)}>
          <span>{f.offset_m} m</span><meter min="0" max="100" value={f.retained_pct}/><span>{f.retained_pct}%</span>
        </button>)}</div>
      <div className="ts-actions"><button className="ts-btn" onClick={()=>download("terravo-setbacks.geojson",data,"application/geo+json")}>Export GeoJSON</button>
      <button className="ts-btn light" onClick={()=>window.print()}>Print</button></div>
    </div>
    <div className="lab-note"><button onClick={edit}>{demo?"Draw your own parcel":"Edit boundary"} →</button>
      <p>{demo?"This fictional plot has an 8 m neck. Compare 3 m with 5 m to see where the connection breaks. ":""}
      Each distance applies to every edge. These approximate scenarios do not determine permitted construction or zoning.</p></div>
  </section>
}
