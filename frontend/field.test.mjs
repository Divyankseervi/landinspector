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
