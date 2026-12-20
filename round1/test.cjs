const assert=require('node:assert/strict'),plan=require('./app.js')
let tests=0
for(let a=20;a<=100;a++)for(let b=0;b<=100;b+=2)for(let c=0;c<=60;c++)for(let m of ['normal','late','newroute']){
 let p=plan(a,b,c,m)
 assert(p.ready>=0&&p.ready<=c&&p.low<=p.gap&&p.gap<=p.high)
 assert.equal(p.gap,Math.max(0,a-b-p.ready))
 if(m!=='normal')assert.equal(p.ready,0)
 tests++
}
const p=plan(80,44,36,'normal')
assert.deepEqual([p.ready,p.low,p.gap,p.high],[18,12,18,24])
assert.equal(plan(80,44,36,'late').gap,36)
assert(plan(80,44,36,'newroute').unknown)
console.log(tests,'input combinations passed and 3 reference scenarios verified')
