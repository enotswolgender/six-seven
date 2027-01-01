export const rank=c=>c%13||13
export const operators=['+','−','×','÷']
// The rule applies at every binary operation, not just the final total.
export function operate(a,op,b){
 if(!Number.isSafeInteger(a)||a<0||!Number.isSafeInteger(b)||b<0)return
 let v
 switch(op){
 case '+':v=a+b;break
 case '−':v=a-b;break
 case '×':v=a*b;break
 case '÷':if(b===0||a%b!==0)return;v=a/b;break
 default:return
 }
 if(Number.isSafeInteger(v)&&v>=0)return v
}
export function stepPool(steps,cards,full=false){
 if(!Array.isArray(steps)||steps.length>4||!Array.isArray(cards)||cards.length!==5)return
 const pool=new Map(cards.map((c,id)=>[id,{id,value:rank(c),expr:String(rank(c))}]))
 for(let i=0;i<steps.length;i++){
  const s=steps[i]
  if(!Array.isArray(s)||s.length!==3)return
  const [left,op,right]=s
  if(!Number.isInteger(left)||!Number.isInteger(right)||left===right||!pool.has(left)||!pool.has(right))return
  const a=pool.get(left),b=pool.get(right),value=operate(a.value,op,b.value)
  if(value===undefined)return
  pool.delete(left);pool.delete(right)
  pool.set(5+i,{id:5+i,value,expr:'('+a.expr+op+b.expr+')',step:[a.value,op,b.value]})
 }
 if(full&&(steps.length!==4||pool.size!==1))return
 return pool
}
export function solveSteps(steps,cards){
 const pool=stepPool(steps,cards,true)
 return pool?.values().next().value
}
// Strict expression parser retained for precomputed answers and old clients.
// Every sub-expression is evaluated under the same nonnegative-integer rule.
export function calc(tokens,cards,full=true){
 if(!Array.isArray(tokens)||tokens.length>64||!Array.isArray(cards)||cards.length!==5)return
 let i=0,used=new Set()
 function expr(min=0){
 let t=tokens[i++],a
 if(t==='('){a=expr();if(tokens[i++]!==')')throw 0}
 else{if(!Number.isInteger(t)||t<0||t>=cards.length||used.has(t))throw 0;used.add(t);a=rank(cards[t])}
 while(true){
 let op=tokens[i],p=['+','−'].includes(op)?1:['×','÷'].includes(op)?2:0
 if(p<=min)break
 i++;a=operate(a,op,expr(p));if(a===undefined)throw 0
 }
 return a
 }
 try{let a=expr();if(i===tokens.length&&(!full||used.size===5))return a}catch{}
}
