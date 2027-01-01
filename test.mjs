import {act,room,api} from './engine.mjs'
import {calc,operate,stepPool,solveSteps} from './public/math.mjs'
import table from './answers.json' with {type:'json'}
import assert from 'node:assert/strict'
for(let [key,expr] of Object.entries(table)){
 let cards=key.split(',').map(Number),pool=cards.slice()
 let tokens=expr.match(/\d+|./g).map(t=>{if(!+t)return t;let i=pool.indexOf(+t);pool[i]=0;return i})
 assert.equal(calc(tokens,cards),67)
}
assert.equal(room().time,67)
for(const seconds of [room().time,60,0]){
 const state=room()
 let clock=50000
 const move=(n,op,arg)=>act(state,{id:String(n).repeat(32),round:state.round,phase:state.phase,op,arg},clock)
 move(1,'join','A');move(2,'join','B');move(2,'ready')
 move(1,'start',{time:String(seconds),sets:1})
 state.cards=[13,5,3,1,14]
 clock+=1600;move(1)
 assert.equal(state.phase,'play')
 assert.equal(state.until,seconds?state.start+seconds*1000:0)
}
let r=room(),now=50000
function go(n,op,arg){act(r,{id:String(n).repeat(32),round:r.round,phase:r.phase,op,arg},now)}
go(1,'join','A');go(2,'join','B');go(2,'ready');go(1,'start',{time:60,sets:1})
go(3,'join','C');assert(r.players[2].watch)
r.cards=[13,5,3,1,14];now+=1600;go(1)
go(1,'skip');assert.equal(r.phase,'play');go(2,'skip');assert.equal(r.reason,'skip');assert.equal(r.deck.length,52)
go(1,'ready');go(2,'ready');r.cards=[13,5,3,1,14];now+=1600;go(1)
const cards=[13,5,3,1,14]
let t=[[0,'×',1],[2,'+',5],[3,'×',4],[6,'−',7]]
assert.equal(solveSteps(t,cards).value,67)
assert.equal(operate(3,'−',3),0)
assert.equal(operate(0,'÷',5),0)
assert.equal(operate(3,'−',5),undefined)
assert.equal(operate(5,'÷',2),undefined)
assert.equal(operate(0,'÷',0),undefined)
assert.equal(operate(12,'÷',3),4)
assert.equal(stepPool([[0,'−',0]],cards),undefined)
assert.equal(stepPool([[0,'×',8]],cards),undefined)
assert.equal(stepPool([[0,'×',1],[0,'+',2]],cards),undefined)
assert.equal(stepPool([[3,'−',4]],cards).get(5).value,0)
assert.equal(solveSteps(t.slice(0,3),cards),undefined)
assert.equal(calc([1,'÷',2,'×',2,'+',0,'×',3,'+',4],cards),undefined)
// Intermediate fractions and negative values may not be made valid by later operations.
assert.equal(calc([0,'−',1,'+',2,'+',3,'+',4],[1,2,13,13,13]),undefined)
assert.equal(calc(['(',0,'−',1,')','×',2,'+',3,'+',4],[1,1,13,13,13]),26)
assert.equal(calc([0,'÷',1,'×',2,'+',3,'+',4],[2,3,3,13,13]),undefined)
assert.equal(calc([0,'×',1,'+',2,'−',3,'×',4],cards),67)

assert.throws(()=>go(1,'answer',[...t.slice(0,-1),[6,'−',6]]))
assert.throws(()=>go(1,'answer',[[1,'÷',2],[0,'×',5],[6,'+',3],[7,'+',4]]))
assert.equal(r.players[0].score,0)
go(1,'answer',t);go(2,'answer',t);assert.equal(r.players[1].score,0)
now+=5000;go(1,'join','A');assert.equal(r.players[0].score,5)
r.deck=[1,14,27,40,2,15];go(1,'ready');go(2,'ready');assert.equal(r.phase,'end');assert.equal(r.winner,'A')
go(1,'leave');assert.equal(r.players[0].name,'B')
r.phase='play';r.cards=[13,5,3,1,14];r.start=now;r.until=now+5000;r.players.forEach(p=>p.skip=false)
let row={v:1,data:JSON.stringify(r),at:Date.now()},db={get:()=>row,put:(c,v,data,at)=>row.v===v&&!!(row={v:v+1,data,at})}
r.players.forEach(p=>p.at=Date.now());r.start=Date.now();r.until=r.start+5000;row.data=JSON.stringify(r)
await Promise.all([2,3].map(n=>api(new Request('http://localhost/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:String(n).repeat(32),code:'123456',round:r.round,phase:'play',op:'answer',arg:t})}),db)))
assert.equal(JSON.parse(row.data).players.reduce((s,p)=>s+p.score,0),5)
const cache=new Map()
function exists(nums){
 if(nums.length===1)return nums[0]===67
 const key=nums.slice().sort((a,b)=>a-b).join(',')
 if(cache.has(key))return cache.get(key)
 for(let i=0;i<nums.length;i++)for(let j=i+1;j<nums.length;j++){
  const a=nums[i],b=nums[j],rest=nums.filter((_,k)=>k!==i&&k!==j)
  const vv=[a+b,Math.abs(a-b),a*b]
  if(b!==0&&a%b===0)vv.push(a/b)
  if(a!==0&&b%a===0)vv.push(b/a)
  for(const v of new Set(vv))if(exists([...rest,v])){cache.set(key,true);return true}
 }
 cache.set(key,false);return false
}
let hands=0
function check(a){
 if(a.length===5){hands++;assert.equal(exists(a),Object.hasOwn(table,a.join(',')),a.join(','));return}
 for(let n=a.at(-1)||1;n<=13;n++)check([...a,n])
}
check([])
console.log('PASS',hands,'five-card rank combinations;',Object.keys(table).length,'legally solvable; strict step and multiplayer checks')
