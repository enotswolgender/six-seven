const types=['logic','ui','connection','audio','other']
export function cleanReport(q){
 if(!types.includes(q?.category)||typeof q.detail!=='string')return
 const detail=q.detail.trim()
 if(detail.length<4||detail.length>800)return
 const context={version:'0.3'}
 if(q.include===true){
  context.device=['touch','pointer'].includes(q.device)?q.device:'unknown'
  context.phase=['home','lobby','deal','play','result','end'].includes(q.phase)?q.phase:'unknown'
  if(Array.isArray(q.cards)&&q.cards.length===5&&q.cards.every(c=>Number.isInteger(c)&&c>=1&&c<=260))context.cards=q.cards
  if(Array.isArray(q.steps))context.steps=q.steps.slice(0,4).filter(s=>Array.isArray(s)&&s.length===3&&['+','−','×','÷'].includes(s[1])&&[s[0],s[2]].every(n=>Number.isInteger(n)&&n>=0&&n<=8))
 }
 return {category:q.category,detail,context}
}
export async function feedback(req,db){
 if(req.method==='GET')return Response.json(await db.board())
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return new Response(null,{status:400})
 const q=cleanReport(await req.json())
 if(!q)return new Response(null,{status:400})
 const id=await db.report(q)
 return id?Response.json({id}):new Response(null,{status:429})
}
