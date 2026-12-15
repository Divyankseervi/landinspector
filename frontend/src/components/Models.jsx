import {useState} from 'react'

export function News({rows}){
 const [place,edit]=useState(''),[result,set]=useState(null),[pending,wait]=useState(false)
 async function run(e){
 e.preventDefault()
 wait(true);set(null)
 try{
 const params=new URLSearchParams({query:'(crime OR robbery OR assault OR theft) "'+place.trim()+'" sourcecountry:IN',mode:'ArtList',format:'json',maxrecords:75,timespan:'3m',sort:'datedesc'})
 const res=await fetch('https://api.gdeltproject.org/api/v2/doc/doc?'+params,{signal:AbortSignal.timeout(12000)})
 const data=await res.json()
 if(!res.ok||!Array.isArray(data.articles))throw Error()
 set([...new Map(data.articles.filter(x=>x.title&&/^https?:[/][/]/i.test(x.url)).map(x=>[x.title.toLowerCase(),x])).values()])
 }catch{set(false)}finally{wait(false)}
 }
 const n=t=>rows.filter(r=>r.kind===t).length
 const p=n('police'),h=n('hospital'),c=result?.length
 const index=Math.max(10,Math.min(100,85-Math.min(60,c*3)+Math.min(15,4*p)+Math.min(10,2*h)-(p?0:c>3?15:5)-(h||(!p&&!c)?0:5)))
 return <><h3>Local incident reporting</h3><p>Search GDELT for the last three months of Indian coverage by city. Up to 75 headlines, deduplicated by title. Reporting volume is different from the number of incidents.</p>
 <form className="cbar" onSubmit={run}><label>City in India<input required minLength={3} value={place} disabled={pending} onChange={e=>{edit(e.target.value);set(null)}}/></label><button disabled={pending||place.trim().length<3}>{pending?'Searching…':'Search reports'}</button>
 {place.trim()&&<a href={'https://news.google.com/search?q='+encodeURIComponent(place.trim()+' crime when:90d')} target="_blank" rel="noreferrer">Search Google News ↗</a>}</form>
 {result===false&&<p>News source unavailable. No score calculated.</p>}
 {result&&<><p>{c} distinct headlines returned for {place}.</p>
 {!!rows.length&&c>0&&<details><summary>Original safety model · experimental</summary><p>{index}/100 in the first-version formula using {p} police stations, {h} hospitals and {c} headlines. The formula starts at 85 and adjusts for counts. It has no calibration against real incident rates and cannot establish personal safety.</p></details>}
 {result.map(x=><div className="crow" key={x.title}><a href={x.url} target="_blank" rel="noreferrer">{x.title} ↗</a></div>)}</>}
 </>
}

export function Hazards(){
 const items=['Flood history','Seasonal water shortage / drought','Soil stability','Road access','Title and zoning']
 const [answers,set]=useState(items.map(()=>'Unknown'))
 const flags=items.filter((x,i)=>answers[i]==='Concern')
 return <details><summary>Flood, drought &amp; site risk review</summary><p>Record what you could verify for this point. These checks reset when you leave Safety.</p>
 <div className="cbar">{items.map((x,i)=><label key={x}>{x}<select value={answers[i]} onChange={e=>set(answers.map((v,j)=>i===j?e.target.value:v))}><option>Unknown</option><option>Concern</option><option>Checked</option></select></label>)}</div>
 <p>Evidence completeness · {answers.filter(x=>x!=='Unknown').length*20}% · {flags.length?'Follow up on '+flags.join(', '):'No concerns recorded yet.'}</p></details>
}

export function LegacyROI({price}){
 const [v,set]=useState(['','','stable',false,false])
 const [infra,green,change,pressure,roads]=v,ndvi=+green,improve=change==='improving'
 const u=infra>=40&&ndvi<.5&&improve?25:infra>=30?15:5
 const l=infra>=40?20:infra>=25?10:5
 const a=improve&&ndvi<.5?25:change==='stable'?10:-10
 const m=pressure?25:roads&&improve?20:5
 const live=ndvi>.7?20:ndvi>=.5?10:ndvi<.3?-10:0
 const score=Math.max(0,Math.min(100,u*.25+l*.2+a*.2+m*.2+live*.1-(infra<30?.5:0)))
 function update(i,x){set(v.map((r,j)=>i===j?x:r))}
 return <details><summary>Compare the original growth model</summary><p>Explore the first version’s weights with your own infrastructure score, vegetation index and development assumptions. The multipliers are illustrative and have no market calibration.</p>
 <div className="cbar">{['Infrastructure (0–100)','NDVI (−1 to 1)'].map((x,i)=><label key={x}>{x}<input type="number" value={v[i]} onChange={e=>update(i,e.target.value)}/></label>)}<label>Site change<select value={change} onChange={e=>update(2,e.target.value)}><option>stable</option><option>improving</option><option>declining</option></select></label>
 {['Development pressure','High connectivity'].map((x,i)=><label key={x}>{x}<input type="checkbox" checked={v[3+i]} onChange={e=>update(3+i,e.target.checked)}/></label>)}</div>
 {infra&&green&&+infra>=0&&+infra<=100&&Math.abs(ndvi)<=1?<p>Momentum {m} · growth score {score.toFixed(2)} · 5 years {(score*.7).toFixed(2)}% · 10 years {(score*1.6).toFixed(2)}% {+price>0?'· 5-year value ₹'+Math.round(price*(1+score*.007)).toLocaleString('en-IN'):''}</p>:<p>Enter both values within the ranges shown.</p>}</details>
}
