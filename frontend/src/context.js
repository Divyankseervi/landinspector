export const groups={
 Education:['school','college','university','kindergarten','library'],
 Emergency:['police','fire_station','hospital','clinic','ambulance_station'],
 Healthcare:['pharmacy','doctors','dentist'],
 Travel:['bus_station','bus_stop','station','fuel','parking','taxi','halt'],
 Commerce:['bank','atm','marketplace','shop','restaurant','cafe','hotel','commercial','retail'],
 Community:['park','playground','place_of_worship','post_office','residential','community_centre'],
 Industry:['industrial','warehouse','factory','landfill','construction'],
 Agriculture:['farmland','farmyard','orchard','meadow','vineyard','plant_nursery'],
 Water:['water','wetland','reservoir','riverbank']
}
export const types=Object.values(groups).flat()
export const label=t=>t.replaceAll('_',' ')
export function inspect(elements,lat,lon,radius){
 const seen=new Set(),result=[]
 for(const e of elements){
  const t=e.tags||{},p=e.center||e
  const kind=[t.amenity,t.landuse,t.natural,t.highway,t.railway,t.leisure,t.tourism,t.building,t.shop&&'shop'].find(v=>types.includes(v))
  if(!kind||![p.lat,p.lon].every(Number.isFinite)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)continue
  const r=Math.PI/180
  const d=12742000*Math.asin(Math.sqrt(Math.sin((lat-p.lat)*r/2)**2+Math.cos(lat*r)*Math.cos(p.lat*r)*Math.sin((lon-p.lon)*r/2)**2))
  const id=e.type+'/'+e.id
  if(d>radius||seen.has(id))continue
  seen.add(id)
  result.push({kind,lat:p.lat,lon:p.lon,id,name:String(t.name||t['name:en']||'Unnamed '+label(kind)),distance:Math.round(d)})
 }
 return result.sort((a,b)=>a.distance-b.distance)
}
export async function scan(lat,lon,radius){
 const query='[out:json][timeout:16];('+['amenity','landuse','natural','highway','railway','leisure','tourism','building','shop'].map((k,i)=>{
 const vals=[groups.Education.concat(groups.Emergency,groups.Healthcare,groups.Travel,groups.Commerce,groups.Community),groups.Industry.concat(groups.Agriculture,groups.Water,['residential','commercial','retail']),groups.Water,['bus_stop'],['station','halt'],['park','playground'],['hotel'],['warehouse','industrial','factory']][i]
 return 'nwr(around:'+radius+','+lat+','+lon+')['+k+(vals?'~"^('+vals.join('|')+')$"':'')+'];'
 }).join('')+');out center 1200;'
 for(const host of ['overpass-api.de','overpass.kumi.systems']){
  try{
   const res=await fetch('https://'+host+'/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(10000)})
   if(!res.ok)continue
   const data=await res.json()
   if(Array.isArray(data.elements)&&!data.remark)return data
  }catch{}
 }
 try{
  const r=Math.min(radius,500),dx=r/(111000*Math.cos(lat*Math.PI/180)),dy=r/110000
  if(dx>.02||Math.abs(lon)+dx>180||Math.abs(lat)+dy>90)throw Error()
  const res=await fetch('https://api.openstreetmap.org/api/0.6/map.json?bbox='+[lon-dx,lat-dy,lon+dx,lat+dy].map(x=>x.toFixed(6)).join(','),{signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error()
  const {elements}=await res.json()
  const nodes=new Map(elements.filter(x=>x.type==='node').map(x=>[x.id,x]))
  for(const e of elements){
   if(!e.tags||!e.nodes?.length)continue
   const pts=e.nodes.map(id=>nodes.get(id)).filter(Boolean)
   if(pts.length)e.center={lat:pts.reduce((s,v)=>s+v.lat,0)/pts.length,lon:pts.reduce((s,v)=>s+v.lon,0)/pts.length}
  }
  return {elements:elements.filter(x=>x.tags),partial:r}
 }catch{}
 throw Error('Map service unavailable. Try a smaller radius, load Overpass JSON or add observations below.')
}
const plans=[
 ['Residential',['Education','Healthcare','Community','Travel'],'Look for a continuous footpath and check drainage after rain.'],
 ['Commercial / retail',['Commerce','Travel','Community'],'Count passing customers during two trading periods.'],
 ['Agricultural',['Agriculture','Water'],'Test soil and confirm irrigation rights and seasonal supply.'],
 ['Industrial / warehouse',['Industry','Travel'],'Measure truck access and check separation from homes.'],
 ['Education',['Education','Community','Travel'],'Check pedestrian crossings, noise and drop-off space.'],
 ['Healthcare',['Healthcare','Emergency','Travel'],'Check ambulance access, power backup and waste handling.'],
 ['Mixed use',['Community','Commerce','Travel','Education'],'Check permitted uses and separate loading from pedestrian access.'],
 ['Logistics',['Travel','Industry','Commerce'],'Verify truck turning space and route restrictions.']
]
export function profile(rows){
 const count=g=>rows.filter(x=>groups[g].includes(x.kind)).length
 return plans.map(([use,signals,check])=>{
 const matches=signals.filter(count)
 const nearest=matches.map(g=>Math.min(...rows.filter(x=>groups[g].includes(x.kind)).map(x=>x.distance)))
 const reach=nearest.length?Math.round(nearest.reduce((s,d)=>s+d,0)/nearest.length):null
 return {use,matches,check,total:signals.length,reach,score:matches.length/signals.length}
 }).sort((a,b)=>b.score-a.score||a.reach-b.reach||b.matches.length-a.matches.length)
}
export function projection(cost,fees,rate,income,years){
 if(![cost,fees,rate,income,years].every(Number.isFinite)||cost<=0||fees<0||rate < -100||rate>100||!Number.isInteger(years)||years<1||years>50)throw Error('Check your scenario.')
 const value=cost*(1+rate/100)**years,net=value+income*years-cost-fees
 return {years,value,net,roi:100*net/(cost+fees)}
}
