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
   <header><b>TERRAVO</b><span>FIELD ATLAS &nbsp; / &nbsp; 01</span><Link to="/parcel-workspace?view=cases">Saved cases ↗</Link></header>
   <section>
    <div><small>LANDINSPECTOR &nbsp; / &nbsp; PARCEL STUDY</small>
      <h1>How much land<br/><em>stays connected?</em></h1>
      <p>Draw a boundary or bring your own GeoJSON. Measure each edge, test an inset and compare two versions of a plot.</p>
      <Link className="enter" to="/parcel-workspace">Open workspace &nbsp; →</Link>
      <Link className="atlaslab" to="/parcel-workspace?view=lab">Try setback lab ↗</Link>
    </div>
    <article><small>FICTIONAL SAMPLE &nbsp; / &nbsp; {demo.source_area_m2.toLocaleString()} m²</small>
      <Plan base={demo.features[0]} current={row}/>
      <div aria-live="polite"><strong>{p.remaining_m2.toLocaleString()} m²</strong> &nbsp; · &nbsp; {p.pieces} {p.pieces===1?'piece':'pieces'} &nbsp; · &nbsp; {p.retained_pct}% retained</div>
      <div className="insets">{demo.features.slice(0,6).map((f,j)=><button key={j} aria-pressed={i===j} onClick={()=>select(j)}>{f.properties.offset_m} m</button>)}</div>
      <p>Choose an inset. The green area shows what remains.</p>
    </article>
   </section>
   <footer>{['Map a parcel','Test an inset','Compare boundaries','Export evidence'].map((s,i)=><Link key={s} to={'/parcel-workspace?view='+['explore','lab','cases','method'][i]}>0{i+1} &nbsp; {s} ↗</Link>)}</footer>
 </main>
}
