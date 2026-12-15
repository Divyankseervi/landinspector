import Reader from 'jsts/org/locationtech/jts/io/GeoJSONReader.js'
import Writer from 'jsts/org/locationtech/jts/io/GeoJSONWriter.js'
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js'
import Valid from 'jsts/org/locationtech/jts/operation/valid/IsValidOp.js'
import Overlay from 'jsts/org/locationtech/jts/operation/overlay/OverlayOp.js'

const rad=Math.PI/180, R=6371008.8, round=n=>Math.round(n*100)/100
const mean=(points,i)=>points.reduce((t,p)=>t+p[i],0)/points.length
function metres([a,b],[c,d]){
  const h=Math.sin((a-c)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((b-d)*rad/2)**2
  return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))
}
function plane(points,origin=points){
  if(points.length<3||points.length>100||points.some(([a,b])=>!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>85||Math.abs(b)>180))
    throw Error('Use 3–100 points within 85° latitude and 180° longitude.')
  const lat=mean(origin,0),lon=mean(origin,1),dy=R*rad,dx=dy*Math.cos(lat*rad)
  const xy=points.map(([a,b])=>[(b-lon)*dx,(a-lat)*dy])
  const span=i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]))
  if(span(0)>1||span(1)>1||new Set(points.map(String)).size!==points.length)
    throw Error('Use distinct points within a one-degree span.')
  const shape=new Reader().read({type:'Polygon',coordinates:[[...xy,xy[0]]]})
  if(!new Valid(shape).isValid())throw Error('Boundary edges cross. Undo or move a point.')
  const area=shape.getArea()
  if(area<1||area>150000000)throw Error('Use an area between 1 m² and 150 km².')
  return {lat,lon,area,shape,width:span(1)*dx,height:span(0)*dy,reverse:([x,y])=>[lon+x/dx,lat+y/dy]}
}

export function compare(a,b){
  const origin=[...a,...b]
  const first=plane(a,origin),second=plane(b,origin)
  const common=Overlay.intersection(first.shape,second.shape).getArea()
  const union=first.area+second.area-common
  return {shared:round(common),unique:round(union-common),similarity:round(100*common/union)}
}

export function scenarios(points){
  const {area,shape,reverse}=plane(points)
  const features=[0,3,5,8,10,15,20,30,50].map(offset_m=>{
    const g=offset_m?BufferOp.bufferOp(shape,-offset_m,16):shape
    const remaining=g.getArea()
    const value=new Writer().write(g)
    const polys=g.isEmpty()?[]:value.type==='Polygon'?[value.coordinates]:value.coordinates
    return {type:'Feature',properties:{offset_m,remaining_m2:round(remaining),removed_m2:round(area-remaining),
      retained_pct:round(remaining/area*100),pieces:polys.length},
      geometry:polys.length?{type:'MultiPolygon',coordinates:polys.map(p=>p.map(line=>line.map(reverse)))}:null}
  })
  return {type:'FeatureCollection',source_area_m2:round(area),method:'Uniform inward offsets in a local metre plane',features}
}

export function measure(points){
  const {area,width,height,lat,lon}=plane(points)
  const edges=points.map((p,i)=>metres(p,points[(i+1)%points.length]))
  const perimeter=edges.reduce((a,b)=>a+b,0)
  const ring=[...points,points[0]].map(([a,b])=>[b,a])
  return {area_m2:round(area),area_acres:area/4046.8564224,area_hectares:area/10000,
    boundary_points:points.length,centroid:{lat,lon},perimeter_m:round(perimeter),
    geojson:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}},
    shape_metrics:{east_west_m:round(width),north_south_m:round(height),compactness:round(4*Math.PI*area/perimeter**2),
      bounding_box_fill_pct:round(100*area/(width*height)),edge_lengths_m:edges.map(round)}}
}

async function analyse({coordinates,include_osm,radius_m}){
  const geometry=measure(coordinates),{lat,lon}=geometry.centroid
  const report={geometry,created_at:new Date().toISOString(),facilities:[],facility_count:null,
    radius_m:include_osm?radius_m:null,external_data_status:'not_requested',method:'Local equirectangular area, haversine edge lengths. Approximate only.'}
  if(include_osm)try{
    const query='[out:json][timeout:10];nwr(around:'+radius_m+','+lat+','+lon+')["amenity"~"^(school|college|hospital|clinic|pharmacy|bank|police|fuel)$"];out center 150;'
    const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(14000)})
    if(!response.ok)throw Error()
    const data=await response.json()
    if(data.remark||!Array.isArray(data.elements))throw Error()
    report.facilities=data.elements.map(e=>{
      const c=e.center||e
      return {id:e.type+'/'+e.id,name:e.tags.name||'Unnamed',category:e.tags.amenity,distance_m:round(metres([lat,lon],[c.lat,c.lon]))}
    }).filter(e=>e.distance_m<=radius_m).sort((a,b)=>a.distance_m-b.distance_m)
    report.facility_count=report.facilities.length
    report.external_data_status='available'
    report.source='OpenStreetMap contributors via Overpass, up to 150 results'
  }catch{report.external_data_status='unavailable';report.external_data_warning='Overpass unavailable. Geometry is still valid.'}
  return report
}
const key='terravo.cases.v1'
export async function localCall(path,{method='GET',body}={}){
  if(path==='/setbacks')return scenarios(body.coordinates)
  if(path==='/analyze')return analyse(body)
  const get=()=>JSON.parse(localStorage.getItem(key)||'[]')
  if(method==='POST'){
    const report=await analyse(body)
    const item={id:crypto.randomUUID(),title:body.title,visit:body.visit,values:body.values,coordinates:body.coordinates,created_at:report.created_at,area_m2:report.geometry.area_m2,report}
    localStorage.setItem(key,JSON.stringify([item,...get()]))
    return item
  }
  if(path==='/cases')return get()
  const id=path.split('/').pop()
  if(method==='DELETE'){localStorage.setItem(key,JSON.stringify(get().filter(c=>c.id!==id)));return}
  return get().find(c=>c.id===id)
}
export const units={'m²':1,'ft²':0.09290304,'yd²':0.83612736,acre:4046.8564224,hectare:10000,cent:40.468564224,ground:222.967296,guntha:101.17141056}
export function rectangle(width,depth,lat,lon,bearing=0){
  if(![width,depth,lat,lon,bearing].every(Number.isFinite)||width<=0||depth<=0)throw Error('Enter positive dimensions and a centre.')
  const angle=bearing*rad
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
    const x=a*width/2,y=b*depth/2
    return [lat+(y*Math.cos(angle)-x*Math.sin(angle))/(R*rad),
      lon+(x*Math.cos(angle)+y*Math.sin(angle))/(R*rad*Math.cos(lat*rad))]
  })
  plane(ring)
  return ring
}

// Cut at cumulative area targets. A concave boundary can yield a multipart strip.
export function divide(points,count,axis){
  if(!Number.isInteger(count)||count<2||count>8||![0,1].includes(axis))throw Error('Choose two to eight lots and a direction.')
  const {shape,area,reverse}=plane(points)
  if(area/count<1)throw Error('Each lot must cover at least 1 m².')
  const coords=shape.getCoordinates().map(c=>axis===0?c.x:c.y)
  const min=Math.min(...coords)-1,max=Math.max(...coords)+1
  function clip(a,b){
    const corners=[[a,-200000],[b,-200000],[b,200000],[a,200000],[a,-200000]]
    const mask=new Reader().read({type:'Polygon',coordinates:[axis?corners.map(([x,y])=>[y,x]):corners]})
    return Overlay.intersection(shape,mask)
  }
  const cuts=[min]
  for(let i=1;i<count;i++){
    let a=min,b=max
    for(let j=0;j<36;j++){
      const x=(a+b)/2
      if(clip(min,x).getArea()<area*i/count)a=x
      else b=x
    }
    cuts.push((a+b)/2)
  }
  cuts.push(max)
  const features=cuts.slice(1).map((end,i)=>{
    const piece=clip(cuts[i],end)
    const polygons=[]
    function collect(g){
      if(g.getGeometryType()==='Polygon')polygons.push(new Writer().write(g).coordinates.map(r=>r.map(reverse)))
      else if(g.getGeometryType()==='MultiPolygon'||g.getGeometryType()==='GeometryCollection')
        for(let k=0;k<g.getNumGeometries();k++)collect(g.getGeometryN(k))
    }
    collect(piece)
    if(!polygons.length||Math.abs(piece.getArea()-area/count)>.02)throw Error('Try the other direction or simplify this outline.')
    return {type:'Feature',properties:{lot:i+1,area_m2:round(piece.getArea()),parts:polygons.length},
      geometry:{type:'MultiPolygon',coordinates:polygons}}
  })
  return {type:'FeatureCollection',features}
}
export function budget(area,perimeter,{rate,unit,extras,fence,gate}){
  if(![area,perimeter,rate,extras,fence,gate].every(n=>Number.isFinite(n)&&n>=0)||!Object.hasOwn(units,unit))throw Error('Enter non-negative costs and measurements.')
  if(gate>perimeter)throw Error('The gate opening exceeds the perimeter.')
  const plot=area/units[unit]*rate, length=perimeter-gate
  return {plot,extras,length,fencing:length*fence,total:plot+extras+length*fence}
}
export function bearings(points){
  return points.map(([a,b],i)=>{
    const [c,d]=points[(i+1)%points.length]
    const y=Math.sin((d-b)*rad)*Math.cos(c*rad)
    const x=Math.cos(a*rad)*Math.sin(c*rad)-Math.sin(a*rad)*Math.cos(c*rad)*Math.cos((d-b)*rad)
    return [i+1,a,b,round(metres([a,b],[c,d])),round((Math.atan2(y,x)/rad+360)%360)%360]
  })
}
