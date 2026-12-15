import {News,Hazards,LegacyROI} from './Models'
import {useEffect,useState} from 'react'
import {MapContainer,TileLayer,CircleMarker,Popup,Circle,useMapEvents} from 'react-leaflet'
import {groups,types,label,scan,inspect,profile,projection} from '../context'
import './context.css'
export const tools={nearby:'Nearby places',safety:'Safety check',purpose:'Land use',imagery:'NDVI & change',roi:'ROI analysis'}
function Pick({pick}){useMapEvents({click:e=>pick(e.latlng.lat,e.latlng.lng)});return null}
const dirs=(a,b)=>'https://www.google.com/maps/dir/?api=1&origin='+a+'&destination='+b
function Place({x,origin}){return <a target="_blank" rel="noreferrer" href={dirs(origin,[x.lat,x.lon])}>{x.name} · {x.distance} m ↗</a>}
function coords(a,b){
 return [a,b].every(x=>String(x).trim()&&Number.isFinite(+x))&&Math.abs(a)<=90&&Math.abs(b)<=180
}
export function Context({tab,points,centre,setTab,download}){
 const parcel=points.length?[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length):centre
 const memoryKey='terravo.scan.'+JSON.stringify(points)
 const [cache]=useState(()=>{try{return JSON.parse(sessionStorage.getItem(memoryKey))||{}}catch{return {}}})
 const [pos,loc]=useState(cache.pos||parcel.map(x=>x.toFixed(6))),[range,radius]=useState(cache.range||1500),[data,set]=useState(cache.data||{})
 useEffect(()=>{try{sessionStorage.setItem(memoryKey,JSON.stringify({pos,range,data}))}catch{}},[pos,range,data,memoryKey])
 const [busy,wait]=useState(false),[filter,group]=useState('All'),[q,search]=useState('')
 const [weather,forecast]=useState(null),[note,notify]=useState(''),[kind,type]=useState('school')
 const [a,b]=pos,valid=coords(a,b),origin=[+a,+b],key=pos.join(',')+'/'+range
 const rows=data.key===key?data.rows:[],visible=rows.filter(x=>(filter==='All'||groups[filter].includes(x.kind))&&(x.name+' '+label(x.kind)).toLowerCase().includes(q.toLowerCase()))
 const reset=()=>{group('All');search('');notify('')}
 const pick=(x,y)=>{if(!busy){loc([x.toFixed(6),y.toFixed(6)]);reset()}}
 function load(obj,source){
 if(!Array.isArray(obj.elements)||obj.remark)throw Error('Choose a complete Overpass JSON result.')
 const items=inspect(obj.elements,...origin,obj.partial||range)
 if(obj.partial)source='OpenStreetMap fallback · only the nearest '+obj.partial+' m searched' 
 set({key,rows:items,source,partial:obj.partial,date:new Date().toISOString(),limit:!obj.partial&&obj.elements.length>=1200})
 reset()
 if(!items.length)notify('No supported places returned. Coverage is unknown.')
 }
 async function run(){
 wait(true);reset()
 try{load(await scan(...origin,range),'OpenStreetMap / Overpass')}
 catch(e){notify(e.message)}finally{wait(false)}
 }
 async function climate(){
 forecast({key,msg:'Checking weather…'})
 try{
 const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+a+'&longitude='+b+'&current=temperature_2m,relative_humidity_2m,precipitation&daily=precipitation_sum&forecast_days=5&timezone=auto',{signal:AbortSignal.timeout(10000)})
 const {current:c,daily:d}=await r.json()
 if(!r.ok||![c.temperature_2m,c.relative_humidity_2m,c.precipitation,...d.precipitation_sum].every(Number.isFinite))throw Error()
 forecast({key,msg:c.time+' local · '+c.temperature_2m+' °C · humidity '+c.relative_humidity_2m+'% · precipitation '+c.precipitation+' mm · five-day precipitation forecast '+d.precipitation_sum.reduce((s,x)=>s+x,0).toFixed(1)+' mm'})
 }catch{forecast({key,msg:'Weather unavailable. Retry later.'})}
 }
 const emergency=['police','hospital','fire_station','clinic'],coverage=emergency.filter(t=>rows.some(x=>x.kind===t)),plans=profile(rows)
 return <div className="ctx">
 <section><div className="cbar">{['nearby','safety','purpose'].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{tools[k]}</button>)}</div>
 <p>{points.length?'Using the average of your parcel vertices as the starting point.':'Starts at the map centre. Click the map or enter a location.'} Scans send this area to OpenStreetMap services.</p>
 <div className="cbar">{['Latitude','Longitude'].map((l,i)=><label key={l}>{l}<input type="number" step="any" disabled={busy} value={pos[i]} onChange={e=>{loc(pos.map((x,j)=>i===j?e.target.value:x));reset()}}/></label>)}
 <label>Radius<select disabled={busy} value={range} onChange={e=>{radius(+e.target.value);reset()}}>{[500,1000,1500,2000,3000,5000].map(r=><option key={r} value={r}>{r} m</option>)}</select></label>
 <button className="go" disabled={busy||!valid} onClick={run}>{busy?'Scanning…':'Scan nearby'}</button>
 <button disabled={busy} onClick={()=>pick(...parcel)}>Reset point</button>{data.key&&<button disabled={busy} onClick={()=>{set({});reset()}}>Clear results</button>}</div>
 {!valid&&<p role="alert">Enter latitude from −90 to 90 and longitude from −180 to 180.</p>}
 {valid&&<MapContainer key={key} center={origin} zoom={range<=500?15:range<=1500?14:range<=3000?13:12} scrollWheelZoom={false} style={{height:245,marginTop:16,borderRadius:14,zIndex:0}}>
 <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/><Pick pick={pick}/><Circle center={origin} radius={data.key===key&&data.partial||range} pathOptions={{weight:1,interactive:false}}/><CircleMarker center={origin} radius={7} pathOptions={{color:'#183634',fillOpacity:1}}/>
 {visible.map(x=><CircleMarker key={x.id} center={[x.lat,x.lon]} radius={5} pathOptions={{color:emergency.includes(x.kind)?'#cb4916':'#007e64',fillOpacity:1}}><Popup><Place x={x} origin={origin}/></Popup></CircleMarker>)}</MapContainer>}
 <p role="status">{busy&&"Checking map services… "}{data.key===key&&data.partial&&<strong>{data.source}. </strong>}{note||(!rows.length?'Scan to see local evidence. Empty results cannot establish safety or permitted use.':'')}</p>
 {valid&&<details><summary>Offline observations &amp; Overpass JSON</summary>
 <p>Add a place you have checked, or replace the results by importing Overpass JSON with coordinates or centres. Changing the search area starts a new assessment. The most recent scan stays in this tab until cleared.</p>
 <form className="cbar" onSubmit={e=>{e.preventDefault();const f=new FormData(e.target),x=f.get('x'),y=f.get('y'),name=f.get('place').trim()
 if(!coords(x,y)||!name)return notify('Enter a name and valid coordinates.')
 const item=inspect([{type:'field',id:Date.now(),lat:+x,lon:+y,tags:{amenity:kind,name}}],...origin,(data.key===key&&data.partial)||range)[0]
 if(!item)return notify('That point is outside the selected radius.')
 set({key,rows:[...rows,item].sort((x,y)=>x.distance-y.distance),date:new Date().toISOString(),partial:data.key===key?data.partial:null,source:rows.length?data.source.split(' +')[0]+' + field notes':'Field notes',limit:data.key===key&&data.limit});reset();e.target.reset()}}>
 <label>Type<select value={kind} onChange={e=>type(e.target.value)}>{types.map(t=><option value={t} key={t}>{label(t)}</option>)}</select></label>
 <label>Place name<input name="place" required maxLength={100}/></label><label>Place latitude<input name="x" type="number" step="any" required/></label><label>Place longitude<input name="y" type="number" step="any" required/></label><button disabled={busy}>Add observation</button></form>
 <label>Import JSON<input type="file" accept=".json" disabled={busy} onChange={async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';try{if(f.size>12000000)throw Error();load(JSON.parse(await f.text()),'Imported Overpass JSON')}catch{notify('Check file format and size (12 MB maximum).')}}}/></label></details>}
 </section>
 {tab==='safety'&&<section><h2>Emergency access · {rows.length?coverage.length+' / 4 categories found':'awaiting evidence'}</h2>
 <p>Nearest recorded services by straight-line distance. This measures coverage only. Crime risk, response times and site hazards remain unverified.</p>
 <div className="cgrid">{emergency.map(t=>{const x=rows.find(v=>v.kind===t);return <article key={t}><strong>{label(t)}</strong>{x?<Place x={x} origin={origin}/>:'Unknown'}</article>})}</div>
 <h3>Site checks</h3><p>{rows.some(x=>groups.Water.includes(x.kind))?'Water features returned. Inspect seasonal high-water marks. ':''}{rows.some(x=>groups.Industry.includes(x.kind))?'Industrial activity mapped. Check noise and truck routes. ':''}Review lighting after dark, public access, drainage and local incident reports.</p>
 {valid&&<a href={'https://www.google.com/maps/search/police+station/@'+origin+',14z'} target="_blank" rel="noreferrer">Check police locations on Google Maps ↗</a>}<hr style={{margin:"20px 0"}}/><Hazards key={key}/><News key={"news"+key} rows={rows}/></section>}
 {tab==='purpose'&&<section><h2>Uses to investigate</h2>{!!rows.length&&plans[0].score>0&&<p><b>Strongest matches · {plans.filter(p=>p.score===plans[0].score&&p.reach===plans[0].reach).map(p=>p.use).join(', ')}</b></p>}<p>Ranked by the share of supporting categories found. Each category counts once. Ties favour the lower average distance to the closest result in each matched category. Similar surroundings do not establish zoning or site suitability. Confirm permissions locally.</p>
 <div className="cgrid">{plans.map(p=><article key={p.use}><strong>{p.use}</strong><b>{rows.length?p.matches.length+' / '+p.total+' signals':'Awaiting evidence'}</b><p>{p.matches.join(' · ')||'No supporting records'}{p.reach!==null&&<><br/>Mean nearest distance · {p.reach} m</>}</p>{p.check}</article>)}</div></section>}
 {tab==='nearby'&&<section><h2>Places &amp; land cover</h2>{!!rows.length&&<p>Most frequent category · {Object.keys(groups).sort((a,b)=>rows.filter(x=>groups[b].includes(x.kind)).length-rows.filter(x=>groups[a].includes(x.kind)).length)[0]}</p>}<div className="cbar">{['All',...Object.keys(groups)].map(g=><button key={g} aria-pressed={filter===g} onClick={()=>group(g)}>{g} · {rows.filter(x=>g==='All'||groups[g].includes(x.kind)).length}</button>)}</div>
 <label>Filter results<input type="search" value={q} onChange={e=>search(e.target.value)}/></label>
 {rows.length>0&&<p>{visible.length} results · straight-line distance to mapped points or feature centres. Select a place for directions.</p>}
 <div style={{maxHeight:380,overflow:'auto'}}>{visible.map(x=><div className="crow" key={x.id}><Place x={x} origin={origin}/><span>{label(x.kind)}</span></div>)}</div></section>}
 <section>{!!rows.length&&<><p>© OpenStreetMap contributors where applicable · {data.source} · {data.date} · {rows.length} observations. {data.limit?'Result limit reached. Reduce radius for better coverage.':''} Map coverage varies.</p><button onClick={()=>download('terravo-context.json',{...data,origin,requested_radius_m:range,radius_m:data.partial||range,coverage,plans,weather:weather?.key===key?weather.msg:null})}>Export assessment</button></>}
 <button disabled={!valid} onClick={climate}>Check weather</button> <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a><p>{weather?.key===key&&weather.msg}</p></section></div>
}
export function ROI({estimate,download}){
 const [v,update]=useState(['','0','','0','7'])
 let rows=[]
 try{if(v.every(x=>x.trim()))rows=[...new Set([5,10,+v[4]])].sort((a,b)=>a-b).map(y=>projection(...v.slice(0,4).map(Number),y))}catch{}
 return <div className="ctx"><section><h2>Investment scenario</h2><p>Enter your own assumptions. The model compounds price changes annually, adds constant net income and deducts purchase cost and fees. Excludes financing and taxes.</p>
 {!!estimate&&<button onClick={()=>update([String(estimate),'0',...v.slice(2)])}>Use parcel cost as purchase price</button>}
 <div className="cbar">{['Price (INR)','Upfront fees (INR)','Annual change (%)','Annual net income (INR)','Hold (years)'].map((s,i)=><label key={i}>{s}<input type="number" value={v[i]} onChange={e=>update(v.map((x,j)=>j===i?e.target.value:x))}/></label>)}</div>
 {!rows.length?<p>Enter a positive price, nonnegative fees, annual change between −100 and 100 and 1–50 whole years.</p>:<><div className="cgrid">{rows.map(r=><article key={r.years}><strong>{r.years} years</strong><b>{r.roi.toFixed(2)}% total ROI</b><p>Sale ₹{Math.round(r.value).toLocaleString('en-IN')}</p>Net ₹{Math.round(r.net).toLocaleString('en-IN')}</article>)}</div><button onClick={()=>download('scenario.json',{price:+v[0],fees:+v[1],annualChange:+v[2],annualNetIncome:+v[3],rows})}>Export scenario</button></>}<hr style={{margin:"20px 0"}}/><LegacyROI price={v[0]}/></section></div>
}
