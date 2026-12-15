import {useState,useMemo} from 'react'
import {measure,rectangle,divide,budget,units,bearings} from '../field'
import './LandTools.css'
const fmt=(n,d=2)=>n.toLocaleString('en-IN',{maximumFractionDigits:d})
const money=v=>'₹'+fmt(v)
const palette=['#5dd4ad','#ffc579','#79bafa','#e099aa','#bca0ef','#f7e496','#a8da83','#9adde1']
function Field({label,value,set,step='any',min=0}){
 return <label>{label}<input type="number" min={min} required step={step} value={value} onChange={e=>set(e.target.value)}/></label>
}
function Dropdown({label,value,set,items}){
 return <label>{label}<select value={value} onChange={e=>set(e.target.value)}>{items.map(t=><option key={t}>{t}</option>)}</select></label>
}
export function Builder({apply,centre}){
 const [w,W]=useState('60'),[h,H]=useState('40'),[angle,A]=useState('0'),[unit,U]=useState('metres'),[err,E]=useState('')
 return <form className="landbox" onSubmit={e=>{
    e.preventDefault()
    try{const k=unit==='feet'?.3048:1;apply(rectangle(w*k,h*k,...centre,+angle));E('')}catch(ex){E(ex.message)}
 }}>
  <h3>Build a rectangular plot</h3><p>Centred on the map at {centre.map(c=>c.toFixed(5)).join(', ')}. Pan to reposition. Rotation is clockwise from an east–west width.</p>
  <div className="landgrid"><Field label="Width" min=".01" value={w} set={W}/><Field label="Depth" min=".01" value={h} set={H}/>
  <Dropdown label="Dimensions" items={['metres','feet']} value={unit} set={U}/><Field label="Rotation °" min={-360} value={angle} set={A}/></div>
  <button className="ts-btn primary">Create plot</button>{err&&<p role="alert">{err}</p>}
 </form>
}

function Drawing({lots}){
 const polygons=lots.features.map(f=>f.geometry.coordinates)
 const data=polygons.flat(3),lat=Math.max(...data.map(p=>p[1])),lon=Math.min(...data.map(p=>p[0]))
 const factor=Math.cos(lat*Math.PI/180)
 const span=Math.max((Math.max(...data.map(p=>p[0]))-lon)*factor,lat-Math.min(...data.map(p=>p[1])))
 const project=([x,y])=>[10+(x-lon)*factor*280/span,10+(lat-y)*280/span]
 return <svg className="lots" viewBox="0 0 300 300" role="img" aria-label="Lots drawn to scale with north at the top">
 {polygons.map((poly,i)=><path key={i} d={poly.flatMap(rings=>rings.map(line=>'M'+line.map(project).join(' L')+'Z')).join(' ')} fill={palette[i]} fillRule="evenodd" stroke="#123a32" strokeWidth="1.2"/>)}
 </svg>
}
function Lots({points,download}){
 const [count,C]=useState('2'),[axis,A]=useState('West to east')
 const result=useMemo(()=>{try{return divide(points,+count,axis==='West to east'?0:1)}catch(e){return {error:e.message}}},[points,count,axis])
 return <div className="landpair">
 <article className="landbox plotview"><small>N ↑ &nbsp; / &nbsp; EQUAL AREA PLAN</small>{result.error?<p role="alert">{result.error}</p>:<Drawing lots={result}/>}</article>
 <article className="landbox"><h3>Divide by area</h3><p>Each cut follows a straight line. Switch direction to see how a narrow connection affects the lots.</p>
 <div className="landgrid"><Dropdown label="Lots" items={[2,3,4,5,6,7,8]} value={count} set={C}/><Dropdown label="Order" items={['West to east','South to north']} value={axis} set={A}/></div>
 {result.features?.map(({properties:f},i)=><div key={i} className="landrow"><span><i style={{background:palette[i]}}/> Lot {i+1}</span><b>{fmt(f.area_m2)} m² · {f.parts} {f.parts===1?'piece':'pieces'}</b></div>)}
 {result.features?.some(f=>f.properties.parts>1)&&<p role="status">One or more lots are disconnected. Try the other direction.</p>}
 <p>Concept layout only. Road access and local subdivision rules are outside this calculation.</p>
 <button className="ts-btn primary" disabled={!result.features} onClick={()=>download('terravo-lots.geojson',result,'application/geo+json')}>Export all lots</button></article></div>
}

function Costs({g,download,values,setValues}){
 const settings=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,k==='unit'?v:v===''?NaN:Number(v)]))
 const set=k=>v=>setValues({...values,[k]:v})
 let totals,error
 try{totals=budget(g.area_m2,g.perimeter_m,settings)}catch(e){error=e.message}
 return <div className="landpair"><article className="landbox"><h3>Plot and fencing costs</h3><p>Enter your own quotes. Prices start at zero. Rates exclude any charges you haven’t entered.</p>
 <div className="landgrid"><Dropdown label="Price unit" value={values.unit} items={Object.keys(units)} set={set('unit')}/>
 {[['rate','Land ₹ per '+values.unit],['fence','Fence ₹ per metre'],['gate','Gate opening (m)'],['extras','Other charges ₹']].map(([key,label])=><Field key={key} label={label} value={values[key]} set={set(key)}/>)}</div>
 <p>Fencing length uses the measured perimeter minus all gate openings. A price unit change keeps the entered rate and changes its basis.</p></article>
 <article className="landbox">{error?<p role="alert">{error}</p>:<>
 <small>YOUR ESTIMATE</small><h2 aria-live="polite">{money(totals.total)}</h2>
 {[[fmt(g.area_m2/units[values.unit],5)+' '+values.unit,money(totals.plot)],['Fence · '+fmt(totals.length)+' m',money(totals.fencing)],['Other charges',money(totals.extras)],['Total per square foot',money(totals.total*units['ft²']/g.area_m2)]].map(([k,v])=><div className="landrow" key={k}>{k}<b>{v}</b></div>)}
 <button className="ts-btn primary" onClick={()=>download('terravo-costs.json',{boundary:g.geojson,inputs:settings,currency:'INR',totals})}>Download estimate</button></>}</article></div>
}
function Convert({g}){
 const [area,S]=useState(String(g?.area_m2??1)),[unit,U]=useState(g?'m²':'acre')
 return <article className="landbox"><h3>Area converter</h3><div className="landgrid">
 <Field label="Area" value={area} set={S}/><Dropdown label="From" value={unit} set={U} items={Object.keys(units)}/></div>
 {area!==''&&area>=0?<div className="landgrid">{Object.entries(units).map(([key,n])=><div key={key} className="landrow">{key}<b>{fmt(+area*units[unit]/n,7)}</b></div>)}</div>:<p role="alert">Enter a non-negative area.</p>}
 <p>Conversions use 2,400 ft² per ground, 40 gunthas per acre and 100 cents per acre.</p>
 {g&&<button className="ts-btn" onClick={()=>{S(String(g.area_m2));U('m²')}}>Use parcel area</button>}</article>
}
function Survey({points,download}){
 const rows=bearings(points)
 const csv=['Vertex,Latitude,Longitude,Length_m,Initial_bearing_deg',...rows.map(r=>r.join(','))].join('\r\n')
 return <article className="landbox"><h3>Survey traverse</h3><p>Each row runs to the next point. The final row returns to the first. Initial bearings run clockwise from true north.</p>
 <div className="ts-scroll"><table><thead><tr>{['Vertex','Latitude','Longitude','Length','Bearing'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {rows.map(([i,y,x,m,a])=><tr key={i}><td>{i}</td><td>{y.toFixed(7)}</td><td>{x.toFixed(7)}</td><td>{m} m</td><td>{a}°</td></tr>)}</tbody></table></div>
 <button className="ts-btn primary" onClick={()=>download('terravo-traverse.csv',csv,'text/csv')}>Download CSV</button></article>
}
export function LandTools({tab,points,download,edit,apply,values,setValues,title}){
 let g,error
 if(points.length)try{g=measure(points)}catch(e){error=e.message}
 if(tab==='convert')return <Convert g={g}/>
 if(!g)return <article className="landbox"><h3>{error||'Choose a parcel first'}</h3><p>Draw on the map, import a boundary or enter dimensions below. The starting centre is in Vellore and can be changed on the map.</p>
 <button className="ts-btn" onClick={edit}>Open map</button>
 <Builder apply={apply} centre={[12.9692,79.1559]}/></article>
 return <><div className="landbar"><b>{title} · {fmt(g.area_m2)} m² · {fmt(g.perimeter_m)} m perimeter</b><button className="ts-btn" onClick={edit}>Edit boundary</button></div>
 {tab==='lots'?<Lots points={points} download={download}/>:tab==='cost'?<Costs {...{g,download,values,setValues}}/>:<Survey {...{points,download}}/>}</>
}
