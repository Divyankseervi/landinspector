import assert from 'node:assert/strict'
import {compare,scenarios,measure} from './src/field.js'
const a=[[0,0],[0,.001],[.001,.001],[.001,0]]
const move=d=>a.map(([y,x])=>[y,x+d])
assert.equal(compare(a,a).similarity,100)
assert.equal(compare(a,move(.002)).shared,0)
assert.equal(compare(a,move(.0005)).similarity,33.33)
assert.throws(()=>measure([a[0],a[2],a[1],a[3]]))
assert.equal(scenarios(a).features.length,9)
assert.ok(Math.abs(measure(a).area_m2-12364)<2)
console.log('Six field checks passed')
import {divide,rectangle,units,budget,bearings} from './src/field.js'
const rect=rectangle(60,40,12,79)
assert.equal(measure(rect).area_m2,2400)
assert.equal(bearings(rect)[0][4],90)
for(const axis of [0,1])for(let n=2;n<=8;n++){
 const lots=divide(rect,n,axis).features
 assert.equal(lots.length,n)
 assert.ok(lots.every(l=>Math.abs(l.properties.area_m2-2400/n)<.01))
}
assert.equal(divide([[0,0],[0,.001],[.0002,.001],[.0002,.0002],[.0008,.0002],[.0008,.001],[.001,.001],[.001,0]],2,0).features[1].properties.parts,2)
assert.equal(budget(100,40,{unit:'m²',rate:20,extras:50,gate:2,fence:10}).total,2430)
assert.equal(units.acre/units['ft²'],43560)
assert.throws(()=>rectangle(0,0,1,2))
assert.throws(()=>divide(rect,1,0))
console.log('Plot generation, bearings, division, cost and units passed')
assert.equal(measure(rectangle(60,40,13,79,37)).area_m2,2400)

import {blankVisit,blankCosts,readField,estimate} from './src/notebook.js'
const record={format:'terravo-field-v1',coordinates:rect,visit:blankVisit(),values:blankCosts(),title:'West'}
assert.deepEqual(readField(record),record)
assert.throws(()=>readField({...record,visit:{...record.visit,date:'2026-02-30'}}))
assert.throws(()=>readField({...record,visit:{...record.visit,checks:['Observed']}}))
assert.throws(()=>readField({...record,values:{...record.values,rate:'-1'}}))
assert.throws(()=>readField({...record,coordinates:[[12,79],[13,79]]}))
assert.equal(estimate(measure(rect),{unit:'m²',rate:'10',gate:'3',extras:'500',fence:'100'}).total,44200)
console.log('Notebook validation and estimate passed')

import {inspect,profile,projection,scan} from './src/context.js'
const testSchool={type:'way',id:1,center:{lat:0,lon:.001},tags:{amenity:'school',name:'Field test'}}
const rows=inspect([testSchool,testSchool,{type:'node',id:2,lat:1,lon:1,tags:{amenity:'hospital'}}],0,0,500)
assert.equal(rows.length,1)
assert.equal(rows[0].distance,111)
assert.ok(profile(rows).find(p=>p.use==='Education').matches.includes('Education'))
assert.ok(profile([]).every(p=>p.score===0))
assert.equal(Math.round(projection(100000,0,10,0,5).value),161051)
assert.equal(projection(100,10,0,1,10).net,0)
assert.throws(()=>projection(0,0,5,0,10))
const originalFetch=globalThis.fetch
try{
 globalThis.fetch=async url=>url.includes('/map.json')?{ok:true,json:async()=>({elements:[{type:'node',id:1,lat:0,lon:0},{type:'node',id:2,lat:0,lon:.002},{type:'way',id:3,nodes:[1,2],tags:{amenity:'police'}}]})}:{ok:false}
 const fallback=await scan(0,0,3000)
 assert.equal(fallback.partial,500)
 assert.equal(inspect(fallback.elements,0,0,500)[0].distance,111)
}finally{globalThis.fetch=originalFetch}
console.log('Nearby coverage, fallback, land use and investment scenarios passed')
