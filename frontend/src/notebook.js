import {measure,budget,units} from './field.js'

export const checks=['Boundary markers','Road access','Water connection','Drainage','Power connection']
export const statuses=['Unchecked','Observed','Follow up']
export const blankVisit=()=>({notes:'',date:'',checks:checks.map(()=>statuses[0])})
export const blankCosts=()=>({unit:'ft²',rate:'0',extras:'0',fence:'0',gate:'0'})
export function estimate(g,v){
 const args={unit:v.unit}
 for(const key of ['rate','extras','fence','gate']){
   if(typeof v[key]!=='string'||!v[key].trim())throw Error('Complete all cost fields.')
   args[key]=Number(v[key])
 }
 const result=budget(g.area_m2,g.perimeter_m,args)
 if(!Number.isFinite(result.total))throw Error('Check the cost inputs.')
 return result
}
export function readField(data){
 if(data?.format!=='terravo-field-v1')throw Error('Choose a Terravo field file (.json).')
 const {title,coordinates,visit,values}=data
 if(typeof title!=='string'||!title.trim()||title.length>100)throw Error('Invalid parcel name.')
 if(!Array.isArray(coordinates)||coordinates.some(p=>!Array.isArray(p)||p.length!==2))throw Error('Invalid boundary.')
 const geometry=measure(coordinates)
 if(typeof visit?.notes!=='string'||visit.notes.length>3000||typeof visit.date!=='string'||
    (visit.date&&(!/^\d{4}-\d\d-\d\d$/.test(visit.date)||!Number.isFinite(Date.parse(visit.date))||new Date(visit.date).toISOString().slice(0,10)!==visit.date))||
    !Array.isArray(visit.checks)||visit.checks.length!==checks.length||visit.checks.some(v=>!statuses.includes(v)))
   throw Error('Check the date, notes and inspection entries.')
 if(!Object.hasOwn(units,values?.unit))throw Error('Unknown price unit.')
 estimate(geometry,values)
 const clean=Object.fromEntries(Object.keys(blankCosts()).map(k=>[k,values[k]]))
 return {format:data.format,title:title.trim(),coordinates,values:clean,visit:{date:visit.date,notes:visit.notes,checks:visit.checks}}
}
