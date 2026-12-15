import {useState} from 'react'
import {Link} from 'react-router-dom'
import {scenarios} from './field'
import {Plan,example} from './components/SetbackLab'
import './atlas.css'
const demo=scenarios(example)
export default function Atlas(){
 const [i,select]=useState(2)
 const row=demo.features[i], p=row.properties
 return <main className="atlas">
   <header><b>TERRAVO</b><span>LAND PLANNING &nbsp; / &nbsp; TERRAVO 5</span><Link to="/parcel-workspace?view=cases">Saved cases ↗</Link></header>
   <section>
    <div><small>LANDINSPECTOR &nbsp; / &nbsp; PARCEL STUDY</small>
      <h1>Plan your land.<br/><em>Test every plot.</em></h1>
      <p>Find nearby schools, police and hospitals. Compare possible land uses, measure a boundary and plan costs.</p>
      <Link className="enter" to="/parcel-workspace">Open workspace &nbsp; →</Link>
      <Link className="atlaslab" to="/parcel-workspace?view=lab">Try setback lab ↗</Link>
      <div className="quick"><Link to="/surroundings">Nearby places</Link><Link to="/safety-quick">Safety check</Link><Link to="/parcel-workspace?view=purpose">Land use</Link><Link to="/verify-land">Verify land</Link></div>
    </div>
    <article><small>FICTIONAL SAMPLE &nbsp; / &nbsp; {demo.source_area_m2.toLocaleString()} m²</small>
      <Plan base={demo.features[0]} current={row}/>
      <div aria-live="polite"><strong>{p.remaining_m2.toLocaleString()} m²</strong> &nbsp; · &nbsp; {p.pieces} {p.pieces===1?'piece':'pieces'} &nbsp; · &nbsp; {p.retained_pct}% retained</div>
      <div className="insets">{demo.features.slice(0,6).map((f,j)=><button key={j} aria-pressed={i===j} onClick={()=>select(j)}>{f.properties.offset_m} m</button>)}</div>
      <p>Choose an inset. The green area shows what remains.</p>
    </article>
   </section>
   <footer>{[['explore','Map & measure'],['lots','Divide land'],['cost','Cost & fencing'],['convert','Area converter'],['survey','Survey CSV'],['cases','Compare cases']].map(([id,label],i)=><Link key={id} to={'/parcel-workspace?view='+id}>0{i+1} &nbsp; {label} ↗</Link>)}</footer><div className="quick"><Link to="/roi-analysis">ROI analysis</Link><Link to="/parcel-workspace?view=imagery">NDVI &amp; change</Link><Link to="/land-verification">Soil &amp; vegetation</Link><Link to="/original">Original Terravo</Link></div>
 </main>
}