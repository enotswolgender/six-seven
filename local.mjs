import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {api} from './engine.mjs'
const store=new Map(),port=Number(process.env.PORT)||6767
import {connect} from './storage.mjs'
import {feedback} from './feedback.mjs'
const reports=[]
if(process.env.RENDER&&!process.env.DATABASE_URL)throw Error('Set DATABASE_URL before deployment')
const db=process.env.DATABASE_URL?await connect(process.env.DATABASE_URL):{
 report(q){if(reports.length>=300)return;return reports.push(q)},
 board(){return []},get:c=>store.get(c),put(c,v,data,at,del){
 if(store.get(c)?.v!==v)return false
 if(del)store.delete(c);else store.set(c,{v:(v||0)+1,data,at})
 return true
}}
setInterval(()=>{for(let [c,row] of store)if(Date.now()-row.at>120000)store.delete(c)},30000).unref()
let lastClean=0
http.createServer(async(req,res)=>{
 try{
 let path=req.url.split('?')[0]
 if(path==='/game'||path==='/reports'){
 if(db.cleanup&&Date.now()-lastClean>300000){lastClean=Date.now();db.cleanup().catch(()=>console.warn('Cleanup delayed'))}
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET'&&path==='/reports'){
 const result=await feedback(new Request('http://localhost/reports'),db)
 res.writeHead(200,{'content-type':'application/json'});return res.end(await result.text())
 }
 if(req.method!=='POST'){res.writeHead(405);return res.end()}
 let data='',len=0
 for await(let chunk of req.setEncoding('utf8')){len+=chunk.length;if(len>30000)throw 0;data+=chunk}
 let result=await (path==="/reports"?feedback:api)(new Request('http://localhost/game',{method:req.method,headers:req.headers,body:data}),db)
 res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(await result.text())
 }
 if(path==='/')path='/table.html'
 if(!['/table.html','/music.mp3','/math.mjs','/play.mjs','/reports.mjs'].includes(path))throw 0
 let contents=await readFile(new URL('./public'+path,import.meta.url))
 res.setHeader('content-type',path.endsWith('mjs')?'text/javascript':path.endsWith('mp3')?'audio/mpeg':'text/html; charset=utf-8');res.end(contents)
 }catch{res.writeHead(req.url.startsWith('/reports')?503:404);res.end()}
}).listen(port,'0.0.0.0',()=>{
 console.log('67 • http://localhost:'+port)
 try{for(let a of Object.values(networkInterfaces()).flat())if(!a.internal&&a.family==='IPv4')console.log('LAN http://'+a.address+':'+port)}catch{console.log("LAN address unavailable")}
})
