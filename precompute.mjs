import fs from 'node:fs'
import {operate} from './public/math.mjs'
const cache=new Map(),answers={}
function solve(a){
 const key=a.join(',')
 if(cache.has(key))return cache.get(key)
 const out=new Map(),full=a.length===5
 if(!full)cache.set(key,out)
 if(a.length===1){out.set(a[0],String(a[0]));return out}
 for(let i=1;i<1<<(a.length-1);i++){
  const l=solve(a.filter((_,j)=>i>>j&1)),r=solve(a.filter((_,j)=>!(i>>j&1)))
  for(const [n,s] of l)for(const [m,t] of r){
   for(const [x,op,y,xs,ys] of [[n,'+',m,s,t],[n,'−',m,s,t],[m,'−',n,t,s],[n,'×',m,s,t],[n,'÷',m,s,t],[m,'÷',n,t,s]]){
    const v=operate(x,op,y)
    if(v===undefined)continue
    if(full){if(v===67){answers[key]='('+xs+op+ys+')';return out}}
    else if(!out.has(v))out.set(v,'('+xs+op+ys+')')
   }
  }
 }
 return out
}
function gen(a){if(a.length===5)return solve(a);for(let n=a.at(-1)||1;n<=13;n++)gen([...a,n])}
gen([]);fs.writeFileSync('answers.json',JSON.stringify(answers));console.log(Object.keys(answers).length)
