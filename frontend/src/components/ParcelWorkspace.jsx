import SetbackLab from "./SetbackLab";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CircleMarker, MapContainer, Polygon, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "./ParcelWorkspace.css";

import {localCall,compare} from '../field'
import {useSearchParams} from 'react-router-dom'
const local=import.meta.env.VITE_FIELD_MODE==='local'
function Overlap({cases}){
  try{
    const [a,b]=cases.map(c=>c.coordinates)
    const {shared,unique,similarity}=compare(a,b)
    const points=[...a,...b],xs=points.map(p=>p[1]),ys=points.map(p=>p[0])
    const x=Math.min(...xs),y=Math.max(...ys),scale=Math.cos(y*Math.PI/180)
    const k=200/Math.max((Math.max(...xs)-x)*scale,y-Math.min(...ys))
    const line=arr=>arr.map(([lat,lon])=>[(lon-x)*scale*k+10,(y-lat)*k+10].join(',')).join(' ')
    return <section><svg className="overlay-plan" viewBox="0 0 220 220" role="img" aria-label="Selected boundaries overlaid at a common scale">{[a,b].map((ring,i)=><polygon key={i} points={line(ring)} fill={i?'#fbb867':'#58f6bc'} fillOpacity=".48" stroke={i?'#fbb867':'#58f6bc'}/>)}</svg>
    <p>Mint · {cases[0].title} / Gold · {cases[1].title}</p>
    <h3>{similarity}% overlap</h3><p>{num(shared)} m² shared · {num(unique)} m² in only one outline. Percentage uses intersection divided by union.</p></section>
  }catch{return <p>These boundaries cannot be overlaid.</p>}
}
const API="/api/parcel";
const initial=[12.9692,79.1559];
const num=v=>typeof v==="number"?v.toLocaleString("en-IN",{maximumFractionDigits:2}):"—";
const nowTime=iso=>{try{return new Date(iso).toLocaleString("en-IN")}catch{return iso||"—"}};
const geoUrl="https://www.openstreetmap.org/copyright";

async function call(path,{method="GET",body,token}={}){
  if(local)return localCall(path,{method,body});
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),47000);
  try{
    const response=await fetch(API+path,{method,
      headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal});
    let data=await response.json().catch(()=>({detail:"Unexpected server response"}));
    if(!response.ok){const detail=data?.detail;
      throw new Error(typeof detail==="string"?detail:Array.isArray(detail)?detail.map(x=>x.msg).join("; "):"Request failed (HTTP "+response.status+")");
    }
    return data;
  }finally{clearTimeout(timer)}
}
function download(name,data,type="application/json"){
  const file=new Blob([typeof data==="string"?data:JSON.stringify(data,null,2)],{type});
  const url=URL.createObjectURL(file),a=document.createElement("a");
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function formatArea(area){return area>=10000?num(area/10000)+" ha":num(area)+" m²";}
function ClickToAdd({onAdd}){useMapEvents({click(e){onAdd([+e.latlng.lat.toFixed(7),+e.latlng.lng.toFixed(7)])}});return null}
function CenterMap({center}){const map=useMap();useEffect(()=>{if(center)map.flyTo(center,Math.max(map.getZoom(),14),{duration:0.65})},[map,center]);return null}
function Status({good,children}){return <span className={"ts-badge "+(good?"good":"warn")}>{children}</span>}
function Dossier({report}){
  if(!report)return <div className="ts-empty"><span>◇</span><b>No parcel analysed yet</b><p>Draw a boundary on the map or enter at least three coordinate points. Every figure below comes from those points and the optional OpenStreetMap lookup.</p></div>;
  const g=report.geometry||{},p=report.facilities||[];
  const grouped=p.reduce((acc,f)=>{acc[f.category]=(acc[f.category]||0)+1;return acc},{});
  return <div className="ts-dossier">
    <div className="ts-report-head"><div><span className="ts-kicker">PARCEL EVIDENCE · GENERATED {nowTime(report.created_at)}</span><h3>Field assessment</h3></div>
      <Status good={report.external_data_status==="available"}>{report.external_data_status==="available"?"OSM response received":report.external_data_status==="not_requested"?"Local geometry only":"OSM unavailable"}</Status></div>
    <div className="ts-metrics">
      <div><span>AREA (APPROX.)</span><b>{formatArea(g.area_m2)}</b></div>
      <div><span>PERIMETER</span><b>{num(g.perimeter_m)} m</b></div>
      <div><span>BOUNDARY POINTS</span><b>{g.boundary_points??"—"}</b></div>
      <div><span>MAPPED FACILITIES</span><b>{report.facility_count??"N/A"}</b></div>
    </div>
    <div className="ts-coordinate"><b>Computed centre</b> <span>{g.centroid?.lat?.toFixed(6)}, {g.centroid?.lon?.toFixed(6)}</span></div>
    {g.shape_metrics&&<><h4>Boundary intelligence</h4><div className="ts-metrics">{[["Compactness (0–1)",g.shape_metrics.compactness],["Bounding box fill (%)",g.shape_metrics.bounding_box_fill_pct],["East–west span (m)",g.shape_metrics.east_west_m],["North–south span (m)",g.shape_metrics.north_south_m]].map(([label,value])=><div key={label}><span>{label}</span><b>{num(value)}</b></div>)}</div><h4>Boundary edge schedule</h4><div className="ts-scroll"><table><thead><tr><th>Edge</th><th>Length</th></tr></thead><tbody>{g.shape_metrics.edge_lengths_m.map((v,i)=><tr key={i}><td>Vertex {i+1} → {(i+1)%g.boundary_points+1}</td><td>{num(v)} m</td></tr>)}</tbody></table></div><p className="ts-help">Compactness is 4πA/P²; it describes shape, not development suitability. Dimensions are approximate projected spans.</p></>}<h4>Nearby mapped features</h4>
    <p className="ts-help">Crowdsourced OpenStreetMap observations within {report.radius_m||"—"} m of the vertex-average centre. Counts are not complete coverage and do not prove safety, suitability or legal ownership.</p>
    {report.external_data_status==="unavailable"?<div className="ts-alert">{report.external_data_warning||"External source unavailable."}</div>:
      report.external_data_status==="not_requested"?<div className="ts-empty slim">The external data lookup was switched off. No nearby facility counts are inferred.</div>:
      p.length===0?<div className="ts-empty slim">No matching mapped features returned. This does not mean that no facilities exist.</div>:
      <><div className="ts-chips">{Object.entries(grouped).map(([k,v])=><span className="ts-chip" key={k}>{k.replaceAll("_"," ")} <b>{v}</b></span>)}</div>
      <div className="ts-scroll"><table><thead><tr><th>Mapped feature</th><th>Type</th><th>Distance*</th></tr></thead><tbody>{p.slice(0,35).map(f=><tr key={f.id}><td>{f.name}</td><td>{f.category.replaceAll("_"," ")}</td><td>{num(f.distance_m)} m</td></tr>)}</tbody></table></div></>}
    <div className="ts-sources"><b>Evidence and limitations</b><p>* Straight-line distance from the arithmetic mean of vertices; actual route distances may differ. Parcel area uses a local geometric approximation, not a cadastral survey. This report does not validate property title, zoning, investment value or personal safety.</p><a href={geoUrl} target="_blank" rel="noreferrer">© OpenStreetMap contributors ↗</a></div>
    <div className="ts-actions"><button className="ts-btn light" onClick={()=>download("parcel-evidence.json",report)}>↓ JSON evidence</button><button className="ts-btn light" onClick={()=>download("parcel-boundary.geojson",g.geojson)}>↓ GeoJSON boundary</button><button className="ts-btn light" onClick={()=>window.print()}>↗ Print report</button></div>
  </div>
}
export default function ParcelWorkspace(){
  const [points,setPoints]=useState([]);
  const [mapCenter,setMapCenter]=useState(null);
  const [lat,setLat]=useState("");const [lon,setLon]=useState("");
  const [title,setTitle]=useState("Untitled land parcel");
  const [token,setToken]=useState(()=>sessionStorage.getItem("landinspector-token")||"");
  const [radius,setRadius]=useState(1200);const [useOsm,setUseOsm]=useState(false);
  const [report,setReport]=useState(null);const [cases,setCases]=useState([]);
  const [selected,setSelected]=useState([]);
  const [params]=useSearchParams(); const [tab,setTab]=useState(["cases","lab","method"].includes(params.get("view"))?params.get("view"):"explore");
  const [loading,setLoading]=useState("");const [error,setError]=useState("");
  const polygon=useMemo(()=>points.length>=3?points:[],[points]);
  const appendPoint=p=>{setPoints(v=>[...v,p]);setReport(null)};
  const auth={token};
  useEffect(()=>{sessionStorage.setItem("landinspector-token",token)},[token]);
  async function refreshCases(){setError("");try{setCases(await call("/cases",{token}))}catch(e){setError(e.message)}}
  useEffect(()=>{if(tab==="cases")refreshCases()},[tab,token]);
  const body={coordinates:points,include_osm:useOsm,radius_m:radius};
  async function runAnalysis(){setError("");setLoading("analysis");try{setReport(await call("/analyze",{method:"POST",body,token}))}catch(e){setError(e.message)}finally{setLoading("")}}
  async function save(){setError("");setLoading("save");try{
    const result=await call("/cases",{method:"POST",body:{...body,title:title.trim()||"Untitled parcel"},token});
    setReport(result.report);await refreshCases();
    setError("");setTab("explore");
  }catch(e){setError(e.message)}finally{setLoading("")}}
  async function remove(id){if(!window.confirm("Delete this saved land case?"))return;setError("");try{await call("/cases/"+id,{method:"DELETE",token});setSelected(v=>v.filter(x=>x!==id));await refreshCases()}catch(e){setError(e.message)}}
  async function openCase(id){setError("");setLoading("load");try{const c=await call("/cases/"+id,{token});setTitle(c.title);setPoints(c.coordinates);setReport(c.report);setMapCenter([c.report.geometry.centroid.lat,c.report.geometry.centroid.lon]);setTab("explore")}catch(e){setError(e.message)}finally{setLoading("")}}
  function addManual(e){e.preventDefault();const a=Number(lat),b=Number(lon);if(lat.trim()===""||lon.trim()===""||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180){setError("Enter latitude between −90 and 90 and longitude between −180 and 180.");return}
    appendPoint([a,b]);setMapCenter([a,b]);setLat("");setLon("");setError("")}
  async function importGeo(e){const file=e.target.files?.[0];if(!file)return;try{
      const text=await file.text();if(text.length>500000)throw Error("GeoJSON file is too large.");
      const obj=JSON.parse(text);
      const shape=obj.type==="FeatureCollection"?obj.features?.[0]?.geometry:obj.type==="Feature"?obj.geometry:obj;
      if(shape?.type!=="Polygon"||!Array.isArray(shape.coordinates?.[0]))throw Error("Import a GeoJSON Polygon or Feature containing one polygon.");
      if(shape.coordinates.length!==1 || (obj.type==="FeatureCollection" && obj.features.length!==1)) throw Error("Use one polygon without holes.");
      const ring=shape.coordinates[0].map(p=>[Number(p[1]),Number(p[0])]);
      if(ring.length>1 && ring[0][0]===ring.at(-1)[0] && ring[0][1]===ring.at(-1)[1])ring.pop();
      if(ring.length<3||ring.length>100||ring.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))throw Error("The polygon contains invalid coordinates.");
      setPoints(ring);setReport(null);setMapCenter(ring[0]);setError("");
    }catch(err){setError(err.message)}finally{e.target.value=""}}
  function shareLocation(){if(!navigator.geolocation){setError("Your browser does not support location access.");return}
    navigator.geolocation.getCurrentPosition(p=>{setMapCenter([p.coords.latitude,p.coords.longitude]);setError("")},err=>setError("Could not access device position: "+err.message),{timeout:9000})}
  const comparing=cases.filter(c=>selected.includes(c.id));
  return <div className="ts-app">
    <aside className="ts-sidebar">
      <Link to="/" className="ts-brand"><span className="ts-brand-icon">◈</span><span>TERRA<span className="ts-mint">VO</span><small>LANDINSPECTOR</small></span></Link>
      <span className="ts-sidebar-label">PARCEL INTELLIGENCE</span>
      <nav aria-label="Workspace"><button className={tab==="explore"?"active":""} onClick={()=>setTab("explore")}>⌖ &nbsp; Explore parcel</button><button className={tab==="lab"?"active":""} onClick={()=>setTab("lab")}>◩ &nbsp; Setback lab</button><button className={tab==="cases"?"active":""} onClick={()=>setTab("cases")}>▣ &nbsp; Saved cases <span>{cases.length||""}</span></button><button className={tab==="method"?"active":""} onClick={()=>setTab("method")}>◷ &nbsp; Method & sources</button></nav>
      <div className="ts-side-bottom"><div className="ts-live-dot"/>SOURCE-TRANSPARENT WORKSPACE<p>Maps from OpenStreetMap. Reports from geometry and requested OSM data only. No invented scores.</p><Link to="/">Field atlas ↗</Link></div>
    </aside>
    <main className="ts-main">
      <header className="ts-top"><div><div className="ts-kicker">FIELD INTELLIGENCE / PARCEL WORKSPACE</div><h1>{tab==="lab"?"Setback lab":tab==="explore"?"Know the ground.":tab==="cases"?"Your evidence library.":"Methodology, not magic."}</h1><p>{tab==="lab"?"Compare nine distances from the parcel edge. Select a row to redraw the interior.":tab==="explore"?"Select a polygon. Measure its area. Check mapped surroundings. Save a traceable investigation.":tab==="cases"?"Reopen a case or select two to compare their boundaries.":"Every number has a source, a method and a stated limit."}</p></div><span className="ts-env">{local?"● SAVED IN THIS BROWSER":"● SERVER STORAGE"}</span></header>
      {!local&&<div className="ts-token"><label>Access token (only if your server requires one) <input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="Optional bearer token" autoComplete="off" /></label><span>Stored in this browser tab only. Use HTTPS for remote deployment.</span></div>}
      {error&&<div className="ts-alert" role="alert"><span>{error}</span><button aria-label="Dismiss error" onClick={()=>setError("")}>×</button></div>}
      {tab==="lab"&&<SetbackLab points={points} token={token} call={call} download={download} edit={()=>setTab("explore")}/>}
      {tab==="explore"&&<div className="ts-layout">
        <section className="ts-map-panel"><div className="ts-section-head"><div><div className="ts-kicker">01 / BOUNDARY SELECTION</div><h2>Parcel canvas</h2></div><div className="ts-actions"><button className="ts-btn quiet" onClick={shareLocation}>◎ My location</button><button className="ts-btn quiet" disabled={points.length===0} onClick={()=>{setPoints(v=>v.slice(0,-1));setReport(null)}}>↶ Undo</button><button className="ts-btn quiet" disabled={points.length===0} onClick={()=>{setPoints([]);setReport(null)}}>× Clear</button></div></div>
          <div className="ts-mapbox"><MapContainer center={initial} zoom={13} scrollWheelZoom={true} className="ts-map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><ClickToAdd onAdd={appendPoint}/><CenterMap center={mapCenter}/>{points.map((p,i)=><CircleMarker key={i} center={p} radius={7} pathOptions={{color:"#0b241d",weight:2,fillColor:"#46e6ab",fillOpacity:1}}/>)}{polygon.length>=3?<Polygon positions={polygon} pathOptions={{color:"#0d9e75",fillColor:"#42d3a7",fillOpacity:0.3,weight:3}}/>:points.length>=2?<Polyline positions={points} pathOptions={{color:"#0d9e75",weight:3}}/>:null}</MapContainer>
            <div className="ts-map-caption">CLICK MAP TO ADD VERTICES · {points.length} POINT{points.length===1?"":"S"} SELECTED</div></div>
          <form className="ts-manual" onSubmit={addManual}><label>Latitude <input type="number" step="any" placeholder="12.9692" value={lat} onChange={e=>setLat(e.target.value)}/></label><label>Longitude <input type="number" step="any" placeholder="79.1559" value={lon} onChange={e=>setLon(e.target.value)}/></label><button className="ts-btn light" type="submit">+ Add coordinate</button><label className="ts-upload">↥ Import GeoJSON<input aria-label="Import GeoJSON polygon" type="file" accept=".json,.geojson,application/geo+json,application/json" onChange={importGeo}/></label></form>
          <div className="ts-footline">Map tiles require internet. Manual coordinates and area measurement remain available without external lookup.</div>
        </section>
        <section className="ts-right">
          <div className="ts-config"><div className="ts-kicker">02 / EVIDENCE SETTINGS</div><h2>Investigation</h2><label>Case name<input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Survey plot A"/></label><div className="ts-inline"><label>Nearby radius<select value={radius} onChange={e=>setRadius(Number(e.target.value))}><option value={500}>500 metres</option><option value={1200}>1.2 kilometres</option><option value={2000}>2 kilometres</option><option value={3000}>3 kilometres</option></select></label><label className="ts-check"><input type="checkbox" checked={useOsm} onChange={e=>setUseOsm(e.target.checked)}/> Send centre and radius to Overpass</label></div>
          <div className="ts-actions"><button className="ts-btn primary" disabled={points.length<3||!!loading} onClick={runAnalysis}>{loading==="analysis"?"Checking sources…":"Analyze parcel →"}</button><button className="ts-btn light" disabled={points.length<3||!!loading} onClick={save}>{loading==="save"?"Saving…":"Save case"}</button></div><p className="ts-help">The polygon is validated for crossings, invalid coordinates and area. External OSM queries can time out; missing data is reported explicitly.</p></div>
          <div className="ts-report"><div className="ts-kicker">03 / RESULT</div><Dossier report={report}/></div>
        </section>
      </div>}
      {tab==="cases"&&<div className="ts-library"><div className="ts-section-head"><div><h2>Saved investigations</h2><p>Each record contains the measured polygon, returned external observations and calculation methods.</p></div><button className="ts-btn light" onClick={refreshCases}>↻ Refresh</button></div>{cases.length===0?<div className="ts-empty">No saved cases found. Select and save a parcel from Explore.</div>:<>
        <div className="ts-scroll"><table><thead><tr><th>Compare</th><th>Case</th><th>Saved on</th><th>Area</th><th>Actions</th></tr></thead><tbody>{cases.map(c=><tr key={c.id}><td><input type="checkbox" aria-label={"Compare "+c.title} checked={selected.includes(c.id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev.filter(x=>x!==c.id).slice(-1),c.id]:prev.filter(x=>x!==c.id))}/></td><td><b>{c.title}</b><small>{c.id.slice(0,8)}</small></td><td>{nowTime(c.created_at)}</td><td>{formatArea(c.area_m2)}</td><td><div className="ts-actions"><button className="ts-btn quiet" onClick={()=>openCase(c.id)}>Open</button><button className="ts-btn quiet danger" onClick={()=>remove(c.id)}>Delete</button></div></td></tr>)}</tbody></table></div>
        {comparing.length===2&&<div className="ts-compare"><h3>Area comparison</h3><div className="ts-metrics">{comparing.map(c=><div key={c.id}><span>{c.title}</span><b>{formatArea(c.area_m2)}</b></div>)}<div><span>ABSOLUTE DIFFERENCE</span><b>{formatArea(Math.abs(comparing[0].area_m2-comparing[1].area_m2))}</b></div></div><p>Area alone cannot show whether boundaries match.</p>{local&&<Overlap cases={comparing}/>}</div>}
      </>}</div>}
      {tab==="method"&&<div className="ts-method"><div className="ts-info-grid"><article><span>01</span><h2>Boundary geometry</h2><p>The geometry engine checks latitude/longitude vertices. It rejects impossible coordinates, self-intersecting edges and negligible shapes. Area is calculated by the shoelace formula after a local equirectangular projection. Perimeter uses haversine edge lengths.</p></article><article><span>02</span><h2>Mapped facilities</h2><p>On request, the server queries the public OpenStreetMap Overpass API. It reports only returned facilities with straight-line distance and source attribution. Unavailable data is shown as unavailable rather than assumed zero.</p></article><article><span>03</span><h2>Case persistence</h2><p>{local?"Cases stay in this browser. Clearing site data removes them.":"Cases are stored in SQLite."} You can open, compare or delete a case, and export JSON or GeoJSON. Export a copy before clearing your data.</p></article><article><span>04</span><h2>Limits & ethics</h2><p>This tool cannot confirm land ownership, cadastral boundaries, zoning permissions, real-time crime risk or future land price. It provides location measurements and crowdsourced contextual evidence, not professional or government certification.</p></article></div><div className="ts-source-link"><a href={geoUrl} target="_blank" rel="noreferrer">OpenStreetMap licensing & attribution ↗</a> <a href="https://wiki.openstreetmap.org/wiki/Overpass_API" target="_blank" rel="noreferrer">Overpass documentation ↗</a> {!local&&<a href="/health">Backend health ↗</a>}</div></div>}
      <footer className="ts-footer">LANDINSPECTOR / TERRASCOPE — traceable input, explicit sources, reproducible measurements. <Link to="/">Main site</Link></footer>
    </main>
  </div>
}