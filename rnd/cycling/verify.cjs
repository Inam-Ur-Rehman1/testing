const assert=require('node:assert/strict')
process.argv[2]=108
const {scene}=require('./film.cjs')
const {shots}=require('./plan.json')
let cursor=0, peak=0
for(const [start,end,name] of shots){
 assert.equal(start,cursor,name)
 assert.ok(end>start)
 const roles=new Set()
 for(;cursor<end;cursor++){
   const cast=scene(cursor/60)
   assert.ok(cast.length>0 && cast.length<=2,name)
   peak=Math.max(peak,cast.length)
   cast.forEach(role=>roles.add(role))
 }
 console.log(start,end-1,name,[...roles].join('/'))
}
assert.equal(cursor,2500)
assert.equal(peak,2)
