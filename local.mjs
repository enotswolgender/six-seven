import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {api} from './engine.mjs'
const store=new Map(),port=Number(process.env.PORT)||6767
const db={get:c=>store.get(c),put(c,v,data,at,del){
 if(store.get(c)?.v!==v)return false
 if(del)store.delete(c);else store.set(c,{v:(v||0)+1,data,at})
 return true
}}
setInterval(()=>{for(let [c,row] of store)if(Date.now()-row.at>120000)store.delete(c)},30000).unref()
http.createServer(async(req,res)=>{
 try{
 let path=req.url.split('?')[0]
 if(path==='/game'){
 let data='',len=0
 for await(let chunk of req.setEncoding('utf8')){len+=chunk.length;if(len>30000)throw 0;data+=chunk}
 let result=await api(new Request('http://localhost/game',{method:req.method,headers:req.headers,body:data}),db)
 res.writeHead(200,Object.fromEntries(result.headers));return res.end(await result.text())
 }
 if(path==='/')path='/table.html'
 if(!['/table.html','/music.mp3','/math.mjs','/play.mjs'].includes(path))throw 0
 let contents=await readFile(new URL('./public'+path,import.meta.url))
 res.setHeader('content-type',path.endsWith('mjs')?'text/javascript':path.endsWith('mp3')?'audio/mpeg':'text/html; charset=utf-8');res.end(contents)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'0.0.0.0',()=>{
 console.log('67 • http://localhost:'+port)
 for(let a of Object.values(networkInterfaces()).flat())if(!a.internal&&a.family==='IPv4')console.log('LAN http://'+a.address+':'+port)
})
