import answers from './answers.json' with {type:'json'}
import {calc,solveSteps} from './public/math.mjs'
const rank=c=>c%13||13,key=a=>a.map(rank).sort((a,b)=>a-b).join(',')
function possible(deck){
 if(deck.length<5)return false
 let count=Array(14).fill(0)
 for(let c of deck)count[rank(c)]++
 for(let k in answers){
 let prev=0,n=0,ok=true
 for(let x of k.split(',')){n=x===prev?n+1:1;prev=x;if(count[x]<n){ok=false;break}}
 if(ok)return true
 }
 return false
}
export function room(){return {players:[],phase:'lobby',deck:[],cards:[],chat:[],round:0,sets:1,time:60,show:false}}
export function act(r,q,now){
 let {id,op,arg}=q
 if(!/^[a-f0-9]{32}$/.test(id))throw 'invalid'
 r.players=r.players.filter(p=>now-p.at<120000)
 let ps=r.players,p=ps.find(x=>x.id===id)
 if(!p&&op==='join'){
 if(ps.length>=8)throw 'full'
 let name=String(arg||'').trim().slice(0,16)
 if(!name||ps.some(x=>x.name===name))throw 'name'
 ps.push(p={id,name,at:now,watch:!['lobby','end'].includes(r.phase),score:0,wins:0,games:0,hits:0,total:0,best:0})
 }
 if(!p)throw 'gone'
 if(op==='leave'){ps.splice(ps.indexOf(p),1);return}
 if(now-p.at>4000)p.at=now
 if(!ps.some(x=>!x.watch)){r.phase='lobby';ps.forEach(x=>x.watch=false)}
 if(ps[0].watch)ps.unshift(ps.splice(ps.findIndex(x=>!x.watch),1)[0])
 let active=ps.filter(x=>!x.watch&&now-x.at<12000)
 const all=k=>active.length&&active.every(x=>x[k])
 function deal(){
 for(let x of ps)x.ready=x.skip=false
 r.reason=r.solution=r.winner='';r.cards=[];r.round++;r.until=0
 if(!possible(r.deck)){
 r.phase='end';let playing=ps.filter(x=>!x.watch),max=Math.max(...playing.map(x=>x.score))
 r.winner=playing.filter(x=>x.score===max).map(x=>{x.wins++;return x.name}).join(' & ')
 ps.forEach(x=>x.watch=false);return
 }
 for(let i=0;i<5;i++)r.cards.push(...r.deck.splice(Math.floor(Math.random()*r.deck.length),1))
 r.phase='deal';r.until=now+1500
 }
 function finish(reason){
 r.reason=reason;r.phase='result';r.until=now+(reason==='void'?2400:10000)
 if(reason!=='win'){r.deck.push(...r.cards);r.solution=answers[key(r.cards)]||''}
 }
 if(r.phase==='deal'&&now>=r.until){
 if(!answers[key(r.cards)])finish('void')
 else{r.phase='play';r.start=r.until;r.until=r.time?r.start+r.time*1000:0}
 }
 if(r.phase==='play'&&!answers[key(r.cards)])finish('void')
 if(r.phase==='play'&&r.until&&now>=r.until)finish('time')
 if(op==='chat'&&typeof arg==='string'&&now-(p.last||0)>400){
 p.last=now;r.chat.push([p.name,/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]{1,24000}$/.test(arg)?arg:arg.slice(0,150)]);r.chat=r.chat.slice(-12)
 }
 if(q.round===r.round&&!p.watch){
 if(['lobby','end'].includes(r.phase)){
 if(op==='ready')p.ready=!p.ready
 if(ps[0]===p&&op==='start'&&ps.slice(1).every(x=>x.ready)){
 r.sets=Math.max(1,Math.min(5,arg.sets|0));r.time=Math.max(0,Math.min(3600,arg.time|0));r.show=!!arg.show
 r.deck=Array.from({length:r.sets*52},(_,i)=>i+1)
 ps.forEach(x=>{x.games++;x.score=0});deal()
 }
 }else if(r.phase==='play'&&q.phase==='play'){
 if(op==='skip')p.skip=!p.skip
 if(op==='answer'){
 let solution
 if(Array.isArray(arg)&&arg.length===4&&arg.every(Array.isArray)){
  const result=solveSteps(arg,r.cards)
  if(result?.value===67)solution=result.expr
 }else if(Array.isArray(arg)&&calc(arg,r.cards)===67){
  // Older tabs can still submit, but under the exact same strict rules.
  solution=arg.map(t=>typeof t==='number'?rank(r.cards[t]):t).join(' ')
 }
 if(!solution)throw 'wrong'
 p.score+=5;p.hits++;let ms=now-r.start;p.total+=ms;p.best=Math.min(p.best||Infinity,ms)
 r.winner=p.name;r.solution=solution;finish('win')
 }
 }else if(r.phase==='result'&&op==='ready'&&q.phase==='result')p.ready=true
 }
 if(r.phase==='play'&&all('skip'))finish('skip')
 if(r.phase==='result'&&(now>=r.until||all('ready')))deal()
}
export async function api(req,db){
 try{
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')throw 'invalid'
 let q=await req.json(),code=String(q.code||''),create=!code&&q.op==='join'
 if(create)code=String(Math.floor(Math.random()*900000)+100000)
 if(!/^\d{6}$/.test(code))throw 'gone'
 for(let i=0;i<8;i++){
 let row=await db.get(code),now=Date.now()
 if(create&&row)throw 'full'
 if(!create&&(!row||now-row.at>120000))throw 'gone'
 let r=row?JSON.parse(row.data):room()
 act(r,q,now)
 let data=JSON.stringify(r)
 if(data!==row?.data&&!await db.put(code,row?.v,data,now,!r.players.length))continue
 return Response.json({...r,code,now,deck:r.deck.length,cards:r.phase==='deal'?[]:r.cards,players:r.players.map(({id,...p})=>({...p,me:id===q.id}))},{headers:{'Cache-Control':'no-store'}})
 }
 throw 'busy'
 }catch(e){return Response.json({error:typeof e==='string'?e:'busy'})}
}
