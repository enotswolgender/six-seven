import assert from 'node:assert/strict'
import {cleanReport,feedback} from './feedback.mjs'
const payload={category:'ui',detail:'example text',id:'private',chat:['secret'],cards:[1,2,3,4,5],steps:[[0,'+',1],['secret','+',2]]}
assert.deepEqual(cleanReport(payload).context,{version:'0.3'})
const safe=cleanReport({...payload,include:true})
assert.equal(safe.context.steps.length,1)
assert(!JSON.stringify(safe).includes('secret'))
assert(!cleanReport({...payload,category:'fake'}))
assert(!cleanReport({...payload,detail:' '.repeat(80)}))
assert(!cleanReport({...payload,detail:'x'.repeat(801)}))
const req=new Request('http://localhost/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
assert.equal((await feedback(req,{report:()=>undefined})).status,429)
console.log('PASS: report privacy and limits')
