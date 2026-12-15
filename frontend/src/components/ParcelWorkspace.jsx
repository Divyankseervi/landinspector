import {Context,ROI,tools} from './Context'
import Bands from './Bands'
import Notebook from './Notebook'
import {blankVisit,blankCosts,readField,estimate} from '../notebook'
function draft(){
 try{return JSON.parse(sessionStorage.getItem('terravo.visit')||'{}')||{}}catch{return {}}
}
import {Builder,LandTools} from './LandTools'
import {measure} from '../field'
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
function formatArea(area){return num(area)+" m²";}
function ClickToAdd({onAdd}){useMapEvents({click(e){onAdd([+e.latlng.lat.toFixed(7),+e.latlng.lng.toFixed(7)])}});return null}
function Vertices({points,edit,locked}){
 const [selected,select]=useState(0)
 const i=Math.min(selected,points.length-1)
 const [lat,lon]=points[i]
 return <details className="landbox"><summary>Edit or remove a boundary point</summary>
 <form key={i+':'+lat+':'+lon} onSubmit={e=>{
   e.preventDefault()
   const f=new FormData(e.currentTarget)
   edit(points.map((p,j)=>i===j?[Number(f.get('lat')),Number(f.get('lon'))]:p))
 }}>
 <div className="landgrid"><label>Point<select value={i} onChange={e=>select(+e.target.value)}>{points.map((_,j)=><option key={j} value={j}>Vertex {j+1}</option>)}</select></label>
 <label>Latitude °<input required name="lat" type="number" step="any" min="-85" max="85" defaultValue={lat}/></label>
 <label>Longitude °<input required name="lon" type="number" step="any" min="-180" max="180" defaultValue={lon}/></label></div>
 <div className="ts-actions"><button className="ts-btn primary" disabled={locked}>Update point</button>
 <button type="button" className="ts-btn danger" disabled={locked} onClick={()=>edit(points.filter((_,j)=>i!==j))}>Remove point</button></div>
 </form></details>
}
function CenterMap({center,onMove}){
 const map=useMapEvents({moveend(){const c=map.getCenter();onMove([c.lat,c.lng])}})
 useEffect(()=>{if(center){
   if(Array.isArray(center[0]))map.fitBounds(center,{padding:[35,35],maxZoom:19,animate:false})
   else map.setView(center,Math.max(map.getZoom(),16),{animate:false})
 }},[map,center])
 return null
}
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
    <p className="ts-help">{report.source} · Crowdsourced OpenStreetMap observations within {report.radius_m||"—"} m of the vertex-average centre. Counts are not complete coverage and do not prove safety, suitability or legal ownership.</p>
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
  const [points,setPoints]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('terravo.draft')||'[]')}catch{return []}})
  useEffect(()=>{try{sessionStorage.setItem('terravo.draft',JSON.stringify(points))}catch{}},[points])
  const [mapCenter,setMapCenter]=useState(()=>points.length?points:null);
  const [lat,setLat]=useState("");const [lon,setLon]=useState("");
  const [title,setTitle]=useState(()=>draft().title||'Untitled land parcel')
  const [visit,setVisit]=useState(()=>draft().visit||blankVisit())
  function resetNotes(){setTitle('Untitled land parcel');setVisit(blankVisit());setValues(blankCosts());setReport(null)}
  async function restore(e){
    const file=e.target.files?.[0];e.target.value=''
    if(!file||loading)return
    try{
      if(file.size>500000)throw Error('Field file is too large.')
      const c=readField(JSON.parse(await file.text()))
      if(points.length&&!window.confirm('Replace the current draft? Saved cases are unchanged.'))return
      setPoints(c.coordinates);setTitle(c.title);setVisit(c.visit);setValues(c.values);setReport(null);setMapCenter(c.coordinates)
      setError('');notify('Field file imported. Save a revision to keep it here.')
    }catch(err){setError('Could not import file. '+err.message)}
  }
  const [token,setToken]=useState(()=>local?"":sessionStorage.getItem("landinspector-token")||"");
  const [radius,setRadius]=useState(1200);const [useOsm,setUseOsm]=useState(false);
  const [report,setReport]=useState(null);const [cases,setCases]=useState([]);
  const [selected,setSelected]=useState([]);
  const [params,setParams]=useSearchParams()
  const tabs={explore:'Explore parcel',...tools,lab:'Setback lab',lots:'Divide land',cost:'Cost & fencing',convert:'Area converter',survey:'Survey export',...(local?{book:'Field notebook'}:{}),cases:'Saved cases',method:'Method & sources'}
  const tab=Object.hasOwn(tabs,params.get('view'))?params.get('view'):'explore'
  const [satellite,toggleSat]=useState(false)
  const [centre,move]=useState(initial),[tileError,tiles]=useState(false)
  const [values,setValues]=useState(()=>draft().values||blankCosts())
  useEffect(()=>{try{sessionStorage.setItem('terravo.visit',JSON.stringify({visit,title,values}))}catch{}},[visit,title,values])
  const [notice,notify]=useState('')
  const [builder,showBuilder]=useState(false)
  function setTab(view){setParams({view});setError('');notify('');window.scrollTo(0,0)}
  function apply(ring){
    if(loading)return;
    if(points.length&&!window.confirm("Replace this draft and its notes with a new plot? Saved revisions will remain."))return false
    if(points.length)resetNotes()
    setPoints(ring);setMapCenter(ring);setReport(null);setError('');showBuilder(false)
    notify('Plot created · '+formatArea(measure(ring).area_m2))
  }
  const preview=useMemo(()=>{if(points.length>=3)try{return measure(points)}catch(e){return {error:e.message}}},[points])
  const [loading,setLoading]=useState("");const [error,setError]=useState("");
  const polygon=useMemo(()=>points.length>=3?points:[],[points]);
  const appendPoint=p=>{if(loading)return;if(points.length>=100){setError("Maximum 100 points.");return}notify("");setError("");setPoints(v=>[...v,p]);setReport(null)};
  const auth={token};
  useEffect(()=>{if(!local)sessionStorage.setItem("landinspector-token",token)},[token]);
  async function refreshCases(){setError("");try{setCases(await call("/cases",{token}))}catch(e){setError(e.message)}}
  useEffect(()=>{if(tab==="cases")refreshCases()},[tab,token]);
  const body={coordinates:points,include_osm:useOsm,radius_m:radius};
  async function runAnalysis(){notify("");setError("");setLoading("analysis");try{setReport(await call("/analyze",{method:"POST",body,token}));notify("Analysis complete");requestAnimationFrame(()=>document.querySelector(".ts-report")?.scrollIntoView({block:"start"}))}catch(e){setError(e.message)}finally{setLoading("")}}
  async function save(){notify("");setError("");setLoading("save");try{
    if(local)estimate(preview,values)
    const result=await call("/cases",{method:"POST",body:{...body,...(local?{visit,values}:{}),title:title.trim()||"Untitled parcel"},token});
    setReport(result.report);await refreshCases();
    setError("");window.scrollTo(0,0);notify("Saved "+result.title+" · Open Saved cases to compare.");
  }catch(e){setError(e.message)}finally{setLoading("")}}
  async function remove(id){if(!window.confirm("Delete this saved land case?"))return;setError("");try{await call("/cases/"+id,{method:"DELETE",token});setSelected(v=>v.filter(x=>x!==id));await refreshCases();notify("Case removed")}catch(e){setError(e.message)}}
  async function openCase(id){setError("");setLoading("load");try{const c=await call("/cases/"+id,{token});setVisit(c.visit||blankVisit());setValues(c.values||blankCosts());setTitle(c.title);setPoints(c.coordinates);setReport(c.report);setMapCenter(c.coordinates);setTab("explore");notify("Opened "+c.title)}catch(e){setError(e.message)}finally{setLoading("")}}
  function addManual(e){e.preventDefault();const a=Number(lat),b=Number(lon);if(lat.trim()===""||lon.trim()===""||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>85||Math.abs(b)>180){setError("Enter latitude between −85 and 85 and longitude between −180 and 180.");return}
    appendPoint([a,b]);setMapCenter([a,b]);setLat("");setLon("");setError("")}
  async function importGeo(e){const file=e.target.files?.[0];if(!file)return;try{
      const text=await file.text();if(text.length>500000)throw Error("GeoJSON file is too large.");
      const obj=JSON.parse(text);
      const shape=obj.type==="FeatureCollection"?obj.features?.[0]?.geometry:obj.type==="Feature"?obj.geometry:obj;
      if(shape?.type!=="Polygon"||!Array.isArray(shape.coordinates?.[0]))throw Error("Import a GeoJSON Polygon or Feature containing one polygon.");
      if(shape.coordinates.length!==1 || (obj.type==="FeatureCollection" && obj.features.length!==1)) throw Error("Use one polygon without holes.");
      if(shape.coordinates[0].some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])))throw Error("Coordinates must be numbers.");const ring=shape.coordinates[0].map(p=>[Number(p[1]),Number(p[0])]);
      if(ring.length>1 && ring[0][0]===ring.at(-1)[0] && ring[0][1]===ring.at(-1)[1])ring.pop();
      if(ring.length<3||ring.length>100||ring.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))throw Error("The polygon contains invalid coordinates.");
      measure(ring);if(apply(ring)===false)return;notify("Boundary imported");
    }catch(err){setError(err.message)}finally{e.target.value=""}}
  function shareLocation(){if(!navigator.geolocation){setError("Your browser does not support location access.");return}
    navigator.geolocation.getCurrentPosition(p=>{setMapCenter([p.coords.latitude,p.coords.longitude]);setError("")},err=>setError("Could not access device position: "+err.message),{timeout:9000})}
  const comparing=cases.filter(c=>selected.includes(c.id));
  return <div className="ts-app">
    <aside className="ts-sidebar">
      <Link to="/" className="ts-brand"><span className="ts-brand-icon">◈</span><span>TERRA<span className="ts-mint">VO</span><small>LANDINSPECTOR</small></span></Link>
      <span className="ts-sidebar-label">PARCEL INTELLIGENCE</span>
      <nav aria-label="Workspace">{Object.entries(tabs).map(([id,label])=><button key={id} aria-current={tab===id?'page':undefined} className={tab===id?'active':''} disabled={!!loading} onClick={()=>setTab(id)}>{label}{id==='cases'&&cases.length>0?' ('+cases.length+')':''}</button>)}<Link style={{color:'#adf6d9',padding:10,fontSize:14}} to="/verify-land">Verify land ↗</Link></nav>
      <div className="ts-side-bottom"><div className="ts-live-dot"/>SOURCE-TRANSPARENT WORKSPACE<p>Maps from OpenStreetMap. Reports from geometry and requested OSM data only. No invented scores.</p><Link to="/">Field atlas ↗</Link></div>
    </aside>
    <main className="ts-main">
      <header className="ts-top"><div><div className="ts-kicker">FIELD INTELLIGENCE / PARCEL WORKSPACE</div><h1>{tabs[tab]}</h1><p>{({explore:'Click the map, enter coordinates, import GeoJSON or create a plot from dimensions.',lab:'Test nine uniform distances from each edge.',lots:'Create two to eight equal-area lots and export the new geometry.',cost:'Use your own land and fencing rates to build an estimate.',survey:'Review edge distances and compass bearings.',book:'Record observations, save revisions and print a parcel brief.',cases:'Select two saved revisions to compare their shape and area.',convert:'Switch between metric and local land units.',method:'Sources, assumptions and limits.'})[tab]}</p></div><span className="ts-env">{local?"● SAVED IN THIS BROWSER":"● SERVER STORAGE"}</span></header>
      {!local&&<div className="ts-token"><label>Access token (only if your server requires one) <input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="Optional bearer token" autoComplete="off" /></label><span>Stored in this browser tab only. Use HTTPS for remote deployment.</span></div>}
       {notice&&<div role="status" className="landalert">{notice}</div>}
      {['lots','cost','survey','convert'].includes(tab)&&<LandTools {...{tab,points,download,apply,values,setValues,title}} edit={()=>setTab('explore')}/>}
      {error&&<div className="ts-alert"  role="alert"><span>{error}</span><button aria-label="Dismiss error" onClick={()=>setError("")}>×</button></div>}
      {tab==="book"&&<Notebook {...{points,preview,title,setTitle,visit,setVisit,values,save,loading,download,restore,setTab}}/>}
      {['nearby','purpose','safety'].includes(tab)&&<Context key={JSON.stringify(points)} {...{tab,points,centre,setTab,download}}/>}
      {tab==='imagery'&&<Bands download={download}/>}
      {tab==='roi'&&<ROI download={download} estimate={(()=>{try{return estimate(preview,values).total}catch{return 0}})()}/>}
      {tab==="lab"&&<SetbackLab points={points} token={token} call={call} download={download} edit={()=>setTab("explore")}/>}
      {tab==="explore"&&<div className="ts-layout">
        <section className="ts-map-panel"><div className="ts-section-head"><div><div className="ts-kicker">01 / BOUNDARY SELECTION</div><h2>Parcel canvas</h2></div><div className="ts-actions"><button className="ts-btn quiet" onClick={()=>toggleSat(!satellite)}>{satellite?'Street map':'Satellite'}</button><button className="ts-btn quiet" onClick={shareLocation}>◎ My location</button><button className="ts-btn quiet" disabled={!points.length||!!loading} onClick={()=>{setPoints(v=>v.slice(0,-1));setReport(null);notify("");setError("")}}>↶ Undo</button><button className="ts-btn quiet" disabled={!points.length||!!loading} onClick={()=>{if(local&&(visit.notes||visit.date||visit.checks.some(c=>c!=="Unchecked")||Object.values(values).some(v=>Number(v)>0))&&!window.confirm("Clear the draft including notes and prices?"))return;setPoints([]);resetNotes();setError("");notify("");setMapCenter(centre)}}>× Clear</button></div></div>
          <div className="ts-actions"><button className="ts-btn primary" onClick={()=>showBuilder(!builder)}>{builder?"Close dimensions":"Enter dimensions"}</button>
          {points.length>=3&&<button className="ts-btn" onClick={()=>setMapCenter([...points])}>Fit boundary</button>}
          <button className="ts-btn" onClick={()=>{const a=Number(lat),b=Number(lon);if(!lat||!lon||Math.abs(a)>85||Math.abs(b)>180){setError("Fill in both coordinate fields below the map before choosing Locate.");return}setMapCenter([a,b]);setError("")}}>Locate coordinates</button></div>
          {builder&&<Builder {...{centre,apply}}/>}
          <p className="landtip" aria-live="polite">{preview?.error|| (preview?formatArea(preview.area_m2)+' · '+num(preview.perimeter_m)+' m perimeter':'Add '+(3-points.length)+' more points or enter dimensions to enable analysis.')}</p>
          {tileError&&<p className="landtip">Map tiles unavailable. Dimensions, coordinate entry and file import still work.</p>}
          <div className="ts-mapbox"><MapContainer center={initial} zoom={13} scrollWheelZoom={true} className="ts-map">{satellite?<TileLayer key="esri" attribution="Imagery © Esri and contributors" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"/>:<TileLayer key="osm" eventHandlers={{tileerror:()=>tiles(true),tileload:()=>tiles(false)}} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>}<ClickToAdd onAdd={appendPoint}/><CenterMap center={mapCenter} onMove={move}/>{points.map((p,i)=><CircleMarker key={i} center={p} radius={7} pathOptions={{color:"#0b241d",weight:2,fillColor:"#46e6ab",fillOpacity:1}}/>)}{polygon.length>=3?<Polygon positions={polygon} pathOptions={{color:"#0d9e75",fillColor:"#42d3a7",fillOpacity:0.3,weight:3}}/>:points.length>=2?<Polyline positions={points} pathOptions={{color:"#0d9e75",weight:3}}/>:null}</MapContainer>
            <div className="ts-map-caption">CLICK MAP TO ADD VERTICES · {points.length} POINT{points.length===1?"":"S"} SELECTED</div></div>
          <form className="ts-manual" onSubmit={addManual}><label>Latitude <input type="number" step="any" placeholder="12.9692" value={lat} onChange={e=>setLat(e.target.value)}/></label><label>Longitude <input type="number" step="any" placeholder="79.1559" value={lon} onChange={e=>setLon(e.target.value)}/></label><button className="ts-btn light" type="submit">+ Add coordinate</button><label className="ts-upload">↥ Import GeoJSON<input aria-label="Import GeoJSON polygon" type="file" accept=".json,.geojson,application/geo+json,application/json" onChange={importGeo}/></label></form>
          {points.length>0&&<Vertices points={points} locked={!!loading} edit={v=>{setReport(null);setPoints(v);setMapCenter(v.length?v:centre);notify("Boundary updated");setError("")}}/>}
          <div className="ts-footline">Map tiles require internet. Manual coordinates and area measurement remain available without external lookup.</div>
        </section>
        <section className="ts-right">
          <div className="ts-config"><div className="ts-kicker">02 / EVIDENCE SETTINGS</div><h2>Investigation</h2><label>Case name<input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Survey plot A"/></label><div className="ts-inline"><label>Nearby radius<select value={radius} onChange={e=>setRadius(Number(e.target.value))}><option value={500}>500 metres</option><option value={1200}>1.2 kilometres</option><option value={2000}>2 kilometres</option><option value={3000}>3 kilometres</option></select></label><label className="ts-check"><input type="checkbox" checked={useOsm} onChange={e=>setUseOsm(e.target.checked)}/> Send centre and radius to Overpass</label></div>
          <div className="ts-actions"><button className="ts-btn primary" disabled={!preview||!!preview.error||!!loading} onClick={runAnalysis}>{loading==="analysis"?"Checking sources…":"Analyze parcel →"}</button><button className="ts-btn light" disabled={!preview||!!preview.error||!!loading} onClick={save}>{loading==="save"?"Saving…":"Save case"}</button></div>{notice&&<p className="landtip">{notice}</p>}{!preview&&<p className="landtip">A boundary needs three points. Select Enter dimensions for a rectangular plot.</p>}{preview?.error&&<p role="alert">{preview.error}</p>}
          {preview&&!preview.error&&<div className="ts-actions"><button className="ts-btn" onClick={()=>setTab("lots")}>Divide this plot</button><button className="ts-btn" onClick={()=>setTab("nearby")}>Scan surroundings</button><button className="ts-btn" onClick={()=>setTab("cost")}>Estimate cost</button>{local&&<button className="ts-btn" onClick={()=>setTab("book")}>Field notebook</button>}<button className="ts-btn" onClick={()=>download("parcel.geojson",preview.geojson,"application/geo+json")}>Export boundary</button></div>}<p className="ts-help">The polygon is validated for crossings, invalid coordinates and area. External OSM queries can time out; missing data is reported explicitly.</p></div>
          <div className="ts-report"><div className="ts-kicker">03 / RESULT</div><Dossier report={report}/></div>
        </section>
      </div>}
      {tab==="cases"&&<div className="ts-library"><div className="ts-section-head"><div><h2>Saved investigations</h2><p>Each record contains the measured polygon, returned external observations and calculation methods.</p></div><button className="ts-btn light" onClick={refreshCases}>↻ Refresh</button></div>{cases.length===0?<div className="ts-empty">No saved cases found. Select and save a parcel from Explore.</div>:<>
        <div className="ts-scroll"><table><thead><tr><th>Compare</th><th>Case</th><th>Saved on</th><th>Area</th><th>Actions</th></tr></thead><tbody>{cases.map(c=><tr key={c.id}><td><input type="checkbox" aria-label={"Compare "+c.title} checked={selected.includes(c.id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev.filter(x=>x!==c.id).slice(-1),c.id]:prev.filter(x=>x!==c.id))}/></td><td><b>{c.title}</b><small>{c.id.slice(0,8)}</small></td><td>{nowTime(c.created_at)}</td><td>{formatArea(c.area_m2)}</td><td><div className="ts-actions"><button className="ts-btn quiet" onClick={()=>openCase(c.id)}>Open</button><button className="ts-btn quiet danger" onClick={()=>remove(c.id)}>Delete</button></div></td></tr>)}</tbody></table></div>
        {comparing.length===2&&<div className="ts-compare"><h3>Area comparison</h3><div className="ts-metrics">{comparing.map(c=><div key={c.id}><span>{c.title}</span><b>{formatArea(c.area_m2)}</b></div>)}<div><span>ABSOLUTE DIFFERENCE</span><b>{formatArea(Math.abs(comparing[0].area_m2-comparing[1].area_m2))}</b></div></div><p>Area alone cannot show whether boundaries match.</p>{local&&<Overlap cases={comparing}/>}</div>}
      </>}</div>}
      {tab==="method"&&<div className="ts-method"><div className="ts-info-grid"><article><span>01</span><h2>Boundary geometry</h2><p>The geometry engine checks latitude/longitude vertices. It rejects impossible coordinates, self-intersecting edges and negligible shapes. Area is calculated by the shoelace formula after a local equirectangular projection. Perimeter uses haversine edge lengths.</p></article><article><span>02</span><h2>Mapped facilities</h2><p>On request, Terravo queries the public OpenStreetMap Overpass API. It reports only returned facilities with straight-line distance and source attribution. Unavailable data is shown as unavailable rather than assumed zero.</p></article><article><span>03</span><h2>Case persistence</h2><p>{local?"Cases stay in this browser. Clearing site data removes them.":"Cases are stored in SQLite."} You can open, compare or delete a case, and export JSON or GeoJSON. Export a copy before clearing your data.</p></article><article><span>04</span><h2>Limits & ethics</h2><p>This tool cannot confirm land ownership, cadastral boundaries, zoning permissions, real-time crime risk or future land price. It provides location measurements and crowdsourced contextual evidence, not professional or government certification.</p></article></div><div className="ts-source-link"><a href={geoUrl} target="_blank" rel="noreferrer">OpenStreetMap licensing & attribution ↗</a> <a href="https://wiki.openstreetmap.org/wiki/Overpass_API" target="_blank" rel="noreferrer">Overpass documentation ↗</a> {!local&&<a href="/health">Backend health ↗</a>}</div></div>}
      <footer className="ts-footer">LANDINSPECTOR / TERRASCOPE — traceable input, explicit sources, reproducible measurements. <Link to="/">Main site</Link></footer>
    </main>
  </div>
}