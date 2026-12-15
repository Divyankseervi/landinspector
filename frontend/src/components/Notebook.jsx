import {checks,statuses,estimate,readField} from '../notebook'
import {Plan} from './SetbackLab'
import './Notebook.css'

export default function Notebook({points,preview:g,title,setTitle,visit,setVisit,values,save,loading,download,restore,setTab}){
 const ready=g&&!g.error
 let quote,warning
 if(ready)try{quote=estimate(g,values)}catch(e){warning=e.message}
 const boundary=ready&&{geometry:{coordinates:[g.geojson.geometry.coordinates]}}
 const update=patch=>setVisit({...visit,...patch})
 const count=visit.checks.filter(s=>s==='Observed').length
 const file={format:'terravo-field-v1',coordinates:points,title:title.trim()||'Untitled parcel',visit,values}
 const load=<label className="ts-btn light">Import field file<input className="fieldfile" type="file" accept=".json" onChange={restore}/></label>
 if(!ready)return <section className="landbox"><h3>{g?.error||'Start a field visit'}</h3><p>Choose a saved case, draw a parcel or import a previous field file.</p><div className="ts-actions"><button className="ts-btn primary" onClick={()=>setTab('explore')}>Open map</button><button className="ts-btn" onClick={()=>setTab('cases')}>Saved cases</button>{load}</div></section>
 return <article className="book">
   <div className="landbox">
    <div className="paperonly"><small>TERRAVO / PARCEL BRIEF</small><h2>{file.title}</h2><p>Visit date · {visit.date||'Unrecorded'}</p></div>
    <div className="landgrid screenonly"><label>Parcel name<input maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Visit date<input type="date" max="9999-12-31" value={visit.date} onChange={e=>update({date:e.target.value})}/></label></div>
    <div className="bookplan"><Plan base={boundary} current={boundary}/><div><h2>{g.area_m2.toLocaleString('en-IN')} m²</h2><p>{g.perimeter_m} m perimeter</p><p>{points.length} vertices · North up</p><p>{g.centroid.lat.toFixed(6)}, {g.centroid.lon.toFixed(6)}</p></div></div>
    <div className="landrow"><h3>Visit checklist</h3><b>{count} of 5 observed</b></div>
    {checks.map((c,i)=><label className="landrow" key={c}>{c}
      <select className="screenonly" value={visit.checks[i]} onChange={e=>update({checks:visit.checks.map((s,j)=>i===j?e.target.value:s)})}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
      <b className="paperonly">{visit.checks[i]}</b></label>)}
   </div>
   <div className="landbox">
     <h3>Site notes</h3><textarea className="screenonly" aria-label="Site notes" placeholder="Record access, observations and questions for the next visit." maxLength={3000} value={visit.notes} onChange={e=>update({notes:e.target.value})}/>
     <p className="paperonly">{visit.notes||'No notes entered.'}</p>
     <small>ESTIMATED TOTAL</small>
     {quote?<><h2>{quote.total?'₹'+quote.total.toLocaleString('en-IN',{maximumFractionDigits:2}):'No charges entered'}</h2>
     <p>Land ₹{values.rate} per {values.unit} · Fence ₹{values.fence}/m · Gate {values.gate} m · Extras ₹{values.extras}</p></>:<p role="alert">{warning}</p>}
     <p>Based on entered rates and approximate geometry. Visit entries are personal observations.</p>
     <div className="screenonly"><button className="ts-btn light" onClick={()=>setTab('cost')}>Edit costs</button>
     <div className="ts-actions">
       <button className="ts-btn primary" disabled={!!loading||!quote} onClick={save}>{loading?'Saving…':'Save revision'}</button>
       <button className="ts-btn" disabled={!quote} onClick={()=>download('terravo-field.json',readField(file))}>Export field file</button>
       <button className="ts-btn" onClick={()=>window.print()}>Print brief</button>{load}
     </div><p>Save creates a new copy in this browser. A field file contains coordinates, observations and costs. Import replaces only your draft.</p></div>
   </div>
 </article>
}
