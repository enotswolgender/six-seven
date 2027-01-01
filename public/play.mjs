import {operate,operators,stepPool} from './math.mjs'
const $=s=>document.querySelector(s),main=$('#main'),ls=localStorage,ss=sessionStorage,esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),btn=(x,f,c='small')=>'<button class="'+c+'" data-do="'+f+'">'+x+'</button>'
let en=ls.lang==='en',T=(z,e)=>en?e:z,r,view='',state='',code='',id=ss.token||=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),timer,delay=0,lastSec,seq=0,seen=0,waiting=false
let audio=new Audio('/music.mp3'),ac
audio.loop=true;audio.volume=.19
function fx(f=480,d=.07){
 if(ls.mute==='1'||!ac)return
 let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.45,ac.currentTime+d);g.gain.value=.09;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)
}
function toast(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2400)}
function head(){
 const lang=$('#lang'),sound=$('#sound'),music=$('#music'),soundOn=ls.mute!=='1',musicOn=ls.quiet!=='1'
 lang.textContent=en?'中文':'EN'
 lang.title=en?'切换到中文':'Switch to English'
 lang.setAttribute('aria-label',lang.title)
 sound.textContent=soundOn?'🔊':'🔇';music.textContent=musicOn?'♫ ✓':'♫ ×'
 for(const [b,on,label] of [[sound,soundOn,T('音效','Sound effects')],[music,musicOn,T('背景音乐','Music')]]){
  b.title=label+': '+(on?T('开','On'):T('关','Off'));b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(on))
 }
}
function home(){
 head();let invite=new URLSearchParams(location.search||document.referrer.split('?')[1]||'').get('room')||''
 main.innerHTML='<div class=home>'+$('#hero').innerHTML+'<section class=panel><h1>'+T('开一桌，算 67！','Race to 67!')+'</h1><p class=muted>'+T('五张牌各用一次，先算出 67 的人收牌。','Use all five cards once. Solve first to take them.')+'</p><label>'+T('你的昵称','Nickname')+'</label><input id=nick maxlength=16 placeholder="'+T('叫什么好呢？','Your name')+'">'+btn(T('创建房间','Create room')+'  ↗','create','big green')+'<label>'+T('已有房间号？','Have a room code?')+'</label><div class=line><input id=code inputmode=numeric maxlength=6 placeholder="000000">'+btn(T('加入','Join'),'join','pink')+'</div><details><summary>'+T('怎么玩？','How to play')+'</summary>'+T('每次选择两个数字和一个运算符，把结果放回桌上继续算。每一步都必须是非负整数（允许 0），最终只剩 67 时提交。A 是 1，J、Q、K 是 11、12、13。无解自动洗回，超时或全员跳过会公布答案。剩下的牌凑不出有解的五张时，收牌最多者获胜。','Combine two numbers at a time and reuse the result. Each step must be a nonnegative integer (zero is allowed). Submit when only 67 remains. A=1, J/Q/K=11/12/13. Impossible hands reshuffle. Timeout or unanimous skip reveals a solution. Most cards wins when no playable hand remains.')+'</details><small>01 — 08 '+T('人 · 支持单人练习','PLAYERS · SOLO INCLUDED')+'</small></section></div>'
 $('.tag').textContent=T('五张牌。一个答案。两只手。','5 CARDS. 1 TARGET. 2 HANDS.')
 $('#nick').value=ls.nick||'';$('#code').value=invite
}
async function send(op='',arg){
 let n=++seq,t=Date.now(),c=code
 if(op==='join'){if(waiting)return;waiting=true}
 try{
 let res=await fetch('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,code:c,op,arg,phase:r?.phase,round:r?.round})}),a=await res.json()
 if((n<seen&&!op)||c!==code)return
 if(a.error){
 if(a.error==='updating')return toast(T('正在更新，暂缓开局，请稍后再试','Updating. Please start again shortly.'))
 if(a.error==='wrong'){fx(115,.3);let el=$('.expr');if(el){el.classList.add('bad');setTimeout(()=>el.classList.remove('bad'),420)}return}
 if(a.error==='gone'){code=ss.code='';r=null;home()}
 toast(({name:T('昵称已使用或为空','Check nickname'),gone:T('房间不存在或已过期','Room expired'),full:T('房间已满','Room full')})[a.error]||T('请重试','Try again'));return
 }
 seen=Math.max(seen,n);delay=a.now-(Date.now()+t)/2
 if(op==='leave'){code=ss.code='';r=null;home();return}
 if(!r){code=ss.code=a.code;layout()}
 r=a;render()
 }catch(e){console.error(e);toast(T('连接中断，正在重试','Reconnecting…'))}finally{waiting=false}
}
function layout(){
 view='';state='';head()
 main.innerHTML='<div class=game><div><div class=row><strong style="font-size:22px"># '+code+'</strong>'+btn(T('复制邀请链接','Copy link'),'invite')+btn(T('退出','Leave'),'leave')+'</div><br><section class=panel id=board></section></div><aside class=panel><h2>'+T('玩家','Players')+' <small id=num></small></h2><div id=people></div><details><summary>'+T('本房间统计','Room stats')+'</summary><div id=stats></div></details><div class=chat></div><div class=row>'+['😂','🤯','🫴67🫴','6👀7'].map(x=>btn(x,'emo')).join('')+btn('＋','upload')+'</div><br><div class=line><input id=msg maxlength=150 placeholder="'+T('聊天…','Chat…')+'">'+btn('➤','chat','small green')+'</div><input type=file accept="image/*" hidden id=file></aside></div>'
 $('#file').onchange=async e=>{let file=e.target.files[0];if(!file)return;try{let img=await createImageBitmap(file),can=document.createElement('canvas');can.width=can.height=110;can.getContext('2d').drawImage(img,0,0,110,110);send('chat',can.toDataURL('image/jpeg',.72))}catch{toast('⚠')}e.target.value=''}
}
let steps=[],order=[0,1,2,3,4],selected=[],chosenOp='',undo=[],redo=[],dragging=null
function resetRound(){steps=[];order=[0,1,2,3,4];selected=[];chosenOp='';undo=[];redo=[];dragging=null}
const rank=c=>c%13||13,suit=c=>'♠♥♣♦'[Math.floor((c-1)/13)%4],face=c=>({1:'A',11:'J',12:'Q',13:'K'})[rank(c)]||rank(c),color=c=>'♥♦'.includes(suit(c))?'#e63355':'#17151e'
function art(c){
 let n=rank(c)
 if(n===6||n===7)return '<span style="transform:scaleX('+(n===6?-1:1)+')">🫴</span>'
 if(n<11)return suit(c)
 let hat=n===11?'M6 23Q1 2 31 11L45 21Z':'M7 23L4 6L16 14L25 2L34 14L46 6L42 23Z'
 return '<svg viewBox="0 0 50 72" width="72%" stroke="#18151b" stroke-width="2.2"><path fill="currentColor" d="M2 71L5 54L25 42L45 54L48 71Z"/><path fill="#ffce57" d="M8 28Q-4 64 22 50L40 54Q50 44 41 20Z"/><rect x="11" y="16" width="28" height="34" rx="13" fill="#ffd8ac"/><path fill="#ffd244" d="'+hat+'"/><path d="M17 30v5M32 30v5M21 41h8M10 55l21 16M40 55L18 71"/>'+(n===13?'<path d="M11 36L25 43L39 36L36 50L25 57L13 50Z"/>':'')+'<circle cx="25" cy="16" r="4" fill="#ff5482"/></svg>'
}
function draw(){
 let el=$('.expr'),cards=$('.play-pool');if(!el||!cards)return
 const pool=stepPool(steps,r.cards);if(!pool)return
 order=order.filter(id=>pool.has(id));for(const id of pool.keys())if(!order.includes(id))order.push(id)
 selected=selected.filter(id=>pool.has(id))
 cards.innerHTML=order.map(id=>{
 const item=pool.get(id),sel=selected.indexOf(id),original=id<5,c=original?r.cards[id]:null
 let content=original?'<b>'+face(c)+suit(c)+'</b>'+art(c)+'<i>'+rank(c)+'</i>':'<b class=result-label>'+T('结果','RESULT')+'</b><span class=result-value>'+item.value+'</span><i>'+esc(item.step.join(' '))+'</i>'
 const first=pool.get(selected[0]),preview=r.show&&first&&selected.length===1&&sel<0&&chosenOp?operate(first.value,chosenOp,item.value):undefined
 const badge=r.show&&first&&selected.length===1&&sel<0&&chosenOp?'<span class=preview-badge>'+(preview===undefined?'✕':'= '+preview)+'</span>':''
 return '<button type=button class="card pool-card '+(original?'':'result-card ')+(sel>=0?'chosen':'')+'" data-tile="'+id+'" draggable="true" aria-pressed="'+(sel>=0)+'" aria-label="'+esc((original?T('原牌 ','Card '):T('结果 ','Result '))+item.value)+'" title="'+esc(item.expr)+'" style="color:'+(original?color(c):'#17151e')+'">'+content+(sel>=0?'<span class=pick-order>'+(sel+1)+'</span>':'')+badge+'</button>'
 }).join('')
 const a=pool.get(selected[0]),b=pool.get(selected[1]),last=steps.length?pool.get(4+steps.length):null
 const out=pool.size===1?pool.values().next().value:null
 const preview=a&&b&&chosenOp?operate(a.value,chosenOp,b.value):undefined
 const expression=out?'= '+out.value:(a?a.value:'?')+' '+(chosenOp||'?')+' '+(b?b.value:'?')+(r.show&&preview!==undefined?' = '+preview:'')
 const instruction=out?(out.value===67?T('算出 67 了！提交抢答！','You made 67! Submit now!'):T('最后不是 67，撤销再试。','Not 67. Undo and try again.')):T('选择两个数字和运算符，结果会回到桌面','Choose two numbers and an operator; the result returns to the table')
 el.innerHTML='<div class=calc-line>'+esc(expression)+'</div><div class=step-info>'+esc(instruction)+'</div>'+(last?'<div class=step-history>'+T('上一步：','Last: ')+esc(last.step.join(' '))+' = '+last.value+'</div>':'')+'<div class=step-count>'+steps.length+'/4 '+T('步 · ','steps · ')+pool.size+' '+T('个数','numbers')+'</div>'
 for(const op of document.querySelectorAll('.ops [data-do=op]')){op.classList.toggle('op-active',op.textContent===chosenOp);op.setAttribute('aria-pressed',String(op.textContent===chosenOp));op.disabled=pool.size<2}
 const get=f=>$('[data-do="'+f+'"]')
 get('answer').disabled=!(out&&out.value===67&&steps.length===4)
 get('undo').disabled=!undo.length;get('redo').disabled=!redo.length
 get('clear').disabled=!steps.length&&!selected.length&&!chosenOp&&order.every((id,i)=>id===i)
 let idx=order.indexOf(selected.at(-1));get('left').disabled=idx<=0;get('right').disabled=idx<0||idx===order.length-1
}
function snapshot(){return {steps:steps.map(x=>x.slice()),order:order.slice()}}
function restore(s){steps=s.steps;order=s.order;selected=[];chosenOp='';draw()}
function checkpoint(){undo.push(snapshot());redo=[]}
function maybeCombine(){
 if(selected.length!==2||!chosenOp)return draw()
 const pool=stepPool(steps,r.cards),[left,right]=selected,a=pool.get(left),b=pool.get(right)
 if(!a||!b)return
 const value=operate(a.value,chosenOp,b.value)
 if(value===undefined){
  toast(T('每一步必须是非负整数；不能除以 0。','Each step must be a nonnegative integer; no division by zero.'))
  fx(115,.3);selected=[];chosenOp='';draw();return
 }
 checkpoint()
 const result=5+steps.length,insert=Math.min(order.indexOf(left),order.indexOf(right))
 steps.push([left,chosenOp,right]);order=order.filter(id=>id!==left&&id!==right);order.splice(insert,0,result)
 selected=[];chosenOp='';fx(670,.12);draw()
}
function choose(id){
 if(!$('.play-pool')||!stepPool(steps,r.cards)?.has(id))return
 const i=selected.indexOf(id)
 if(i>=0)selected.splice(i,1)
 else{if(selected.length===2)selected=[];selected.push(id)}
 maybeCombine()
}
function chooseOperator(op){
 if(!$('.play-pool')||!operators.includes(op))return
 chosenOp=chosenOp===op?'':op;maybeCombine()
}
function reposition(id,to){
 const from=order.indexOf(id)
 if(from<0||to<0||to>=order.length||from===to)return
 checkpoint();order.splice(from,1);order.splice(to,0,id);draw()
}
function edit(action){
 if(!$('.play-pool'))return
 if(action==='undo'||action==='redo'){
  const stack=action==='undo'?undo:redo,other=action==='undo'?redo:undo
  if(stack.length){other.push(snapshot());restore(stack.pop())}
 }else if(action==='clear'){
  checkpoint();steps=[];order=[0,1,2,3,4];selected=[];chosenOp='';draw()
 }else if(action==='left'||action==='right'){
  const id=selected.at(-1);reposition(id,order.indexOf(id)+(action==='left'?-1:1))
 }
}
function fly(b,target){
 if(!b||!target)return
 let a=b.getBoundingClientRect(),z=target.getBoundingClientRect(),x=b.cloneNode(true);x.classList.add('fly');x.style.cssText+=';left:'+a.x+'px;top:'+a.y+'px;width:'+a.width+'px;animation:none';document.body.append(x)
 x.animate([{transform:'none'},{transform:'translate('+(z.x+z.width/2-a.x-a.width/2)+'px,'+(z.y-a.y)+'px) scale(.18)',opacity:0}],450).onfinish=()=>x.remove()
}
function celebrate(){
 fx(670,.35)
 if(ls.mute!=='1'&&window.speechSynthesis){let u=new SpeechSynthesisUtterance('Six! Seven!');u.lang='en-US';u.pitch=1.5;speechSynthesis.speak(u)}
 for(let i=0;i<42;i++){let x=document.createElement('i');x.className='conf';x.style.cssText='left:'+Math.random()*96+'%;background:'+['#ff709c','#d1ff43','#fffbea'][i%3]+';animation-delay:'+Math.random()+'s';document.body.append(x);setTimeout(()=>x.remove(),3200)}
}
function render(){
 let ps=r.players,me=ps.find(p=>p.me),host=ps[0]===me,ph=r.phase,lobby=['lobby','end'].includes(ph),board=$('#board')
 $('#num').textContent=ps.length+'/8'
 $('#people').innerHTML=ps.map((p,i)=>'<div class=person><span class=right>'+p.score+' ♠</span>'+(i?'':'♛ ')+esc(p.name)+(p.me?T('（我）',' (me)'):'')+(p.watch?' 👁':p.ready?' ✓':'')+(r.now-p.at>12000?' 💤':'')+'</div>').join('')
 $('#stats').innerHTML=T('胜/局 · 收牌 · 抢答 · 平均/最快秒','Wins/games · cards · hits · avg/best s')+ps.map(p=>'<br>'+esc(p.name)+' '+p.wins+'/'+p.games+' · '+5*p.hits+' · '+p.hits+' · '+(p.hits?(p.total/1000/p.hits).toFixed(2)+'/'+(p.best/1000).toFixed(2):'—')).join('')
 let chat=$('.chat'),html=r.chat.map(([name,s])=>'<div>'+esc(name)+' · '+(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)?'<img src="'+s+'">':esc(s))+'</div>').join('')
 if(chat.dataset.last!==html){chat.innerHTML=html;chat.dataset.last=html;chat.scrollTop=chat.scrollHeight}
 let k=[ph,r.round,host,me.watch].join()
 if(view!==k){
 view=k;lastSec=null
 if(state!==r.round){resetRound();state=r.round}
 if(lobby){
 if(ph==='end')celebrate()
 board.innerHTML='<h1>'+(ph==='end'?'🏆 '+esc(r.winner):T('准备开桌','Ready to play?'))+'</h1>'+(host?'<label>'+T('扑克牌副数','Decks')+'</label><select id=sets>'+[1,2,3,4,5].map(n=>'<option '+(n===r.sets?'selected':'')+'>'+n+'</option>').join('')+'</select><label>'+T('每轮秒数（0 为不限时）','Seconds per round (0 = unlimited)')+'</label><input type=number min=0 max=3600 id=time value="'+r.time+'"><label><input type=checkbox id=show style="width:auto" '+(r.show?'checked':'')+'> '+T('显示运算预览','Show operation preview')+'</label>'+btn(T('开始游戏','Start game'),'start','big green'):btn('','ready','big green'))+'<p style="margin-top:20px" class=muted>'+T('其他玩家全部准备后，房主就能开局。','Everyone except the host must ready up.')+'</p>'
 }else{
 let play=ph==='play'&&!me.watch
 board.innerHTML='<div><span class=right id=clock></span>'+T('第 ','ROUND ')+r.round+T(' 轮','')+' · ♠ '+r.deck+(me.watch?T(' · 观战',' · Watching'):'')+'</div><div class="cards '+(play?'play-pool':'')+'">'+(play?'':ph==='deal'?Array(5).fill('<div class="card back">67</div>').join(''):r.cards.map(c=>'<div class=card style="color:'+color(c)+'"><b>'+face(c)+suit(c)+'</b>'+art(c)+'<i>'+rank(c)+'</i></div>').join(''))+'</div>'
 if(play)board.innerHTML+='<div class=expr aria-live=polite></div><div class="row ops">'+operators.map(x=>btn(x,'op')).join('')+'</div><p class="muted arrange-hint">'+T('可拖动数字改变顺序，手机也可选中数字后用左右箭头移动。','Drag to rearrange; on mobile, select a number and use the arrows.')+'</p><div class=row>'+[[T('↶ 撤销','↶ Undo'),'undo'],[T('↷ 重做','↷ Redo'),'redo'],['←','left'],['→','right'],[T('清空','Reset'),'clear']].map(a=>btn(...a)).join('')+'</div>'+btn(T('提交','Submit')+'  = 67 ↵','answer','big green')+btn('','skip','big')
 if(ph==='result'){
 let win=r.reason==='win'
 board.innerHTML+='<h2 class=ann>'+(win?'🫴 67 🫴 '+esc(r.winner)+' +5':({time:T('时间到','Time up'),skip:T('全员跳过','Skipped'),void:T('无解 · 重新洗牌','No solution · Reshuffling')})[r.reason])+'</h2><div class=ann>'+(r.solution?esc(r.solution)+' = 67':'')+'</div>'+(!me.watch&&r.reason!=='void'?btn('','ready','big green'):'')
 if(win){celebrate();document.querySelectorAll('.card').forEach(b=>fly(b,document.querySelectorAll('.person')[ps.findIndex(p=>p.name===r.winner)]))}
 }
 if(ph==='deal'){for(let i=0;i<6;i++)setTimeout(()=>fx(150+i*30),i*110)}
 if(ph==='play')fx(510);if(r.reason==='void')for(let j=0;j<8;j++)setTimeout(()=>fx(130+30*j),j*75)
 draw()
 }
 }
 let b=f=>$('[data-do="'+f+'"]')
 if(b('start'))b('start').disabled=ps.slice(1).some(p=>!p.ready)
 if(b('ready'))b('ready').textContent=me.ready?T('已准备 ✓','Ready ✓'):T('准备','Ready')
 if(b('skip'))b('skip').textContent=(me.skip?T('撤回跳过','Cancel skip'):T('投票跳过','Vote to skip'))+' · '+ps.filter(p=>p.skip&&!p.watch&&r.now-p.at<12000).length+'/'+ps.filter(p=>!p.watch&&r.now-p.at<12000).length
}
document.onclick=e=>{
 ac??=new AudioContext()
 let b=e.target.closest('button'),f=b?.dataset.do
 if(f==='music')ls.quiet=ls.quiet==='1'?'0':'1'
 if(ls.quiet==='1')audio.pause();else audio.play().catch(()=>{})
 if(f==='sound'){ls.mute=ls.mute==='1'?'0':'1';if(ls.mute==='1')window.speechSynthesis?.cancel()}
 head()
 if(!b||b.disabled)return
 fx()
 if(b.dataset.tile!==undefined){choose(+b.dataset.tile);return}
 if(f==='lang'){en=!en;ls.lang=en?'en':'zh';if(r){let old=state;layout();state=old;render()}else{let nick=$('#nick').value,roomCode=$('#code').value;home();$('#nick').value=nick;$('#code').value=roomCode}}
 if(f==='create'||f==='join'){
 let name=$('#nick').value.trim(),c=$('#code').value.trim()
 if(!name||f==='join'&&!/^\d{6}$/.test(c))return toast(T('请检查昵称或房间号','Check name or room code'))
 ls.nick=name;code=f==='create'?'':c;send('join',name)
 }
 if(f==='invite'){let url=location.origin+'/?room='+code;navigator.clipboard?.writeText(url).then(()=>toast(T('邀请链接已复制','Link copied'))).catch(()=>prompt('URL',url));if(!navigator.clipboard)prompt('URL',url)}
 if(f==='start')send(f,{sets:$('#sets').value,time:$('#time').value,show:$('#show').checked})
 if(['ready','skip','leave'].includes(f))send(f)
 if(f==='answer'&&!b.disabled)send(f,steps.map(x=>x.slice()))
 if(f==='op')chooseOperator(b.textContent)
 if(['undo','redo','clear','left','right'].includes(f))edit(f)
 if(f==='chat'&&$('#msg').value.trim()){send(f,$('#msg').value);$('#msg').value=''}
 if(f==='emo')send('chat',b.textContent)
 if(f==='upload')$('#file').click()
}
document.onkeydown=e=>{
 if($('#reports')?.open)return
 if(e.target.id==='msg'&&e.key==='Enter'){e.preventDefault();$('[data-do=chat]').click();return}
 if(!$('.play-pool')||e.target.matches('input,textarea,select'))return
 const op={'+':'+','-':'−','*':'×','/':'÷'}[e.key]
 if(op){e.preventDefault();chooseOperator(op);return}
 const k={Enter:'answer',Backspace:'undo',ArrowLeft:'left',ArrowRight:'right',Escape:'cancel'}[e.key]
 if(k){e.preventDefault();if(k==='cancel'){selected=[];chosenOp='';draw()}else $('[data-do='+k+']')?.click()}
}
document.ondragstart=e=>{
 const b=e.target.closest('[data-tile]');if(!b)return
 dragging=+b.dataset.tile;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragging))
}
document.ondragover=e=>{if(dragging!==null&&e.target.closest('[data-tile]')){e.preventDefault();e.dataTransfer.dropEffect='move'}}
document.ondrop=e=>{
 const b=e.target.closest('[data-tile]');if(dragging===null||!b)return
 e.preventDefault();const to=order.indexOf(+b.dataset.tile);reposition(dragging,to);dragging=null
}
document.ondragend=()=>{dragging=null}

setInterval(()=>{let c=$('#clock');if(!c||!r)return
 let sec=Math.max(0,Math.ceil((r.until-Date.now()-delay)/1000))
 c.textContent=r.until?'◷ '+sec+'s':'∞'
 if(sec!==lastSec&&r.phase==='play'&&sec<=5&&sec>0)fx(800)
 lastSec=sec
},100)
async function poll(){if(r)await send();setTimeout(poll,r?.phase==='deal'?180:650)}
home()
if(ss.code&&(!$('#code').value||ss.code===$('#code').value)){code=ss.code;send('join',ls.nick)}
poll()

if($('#reports')) import('./reports.mjs').then(({mount})=>mount(()=>({en,phase:r?.phase||'home',cards:r?.cards,steps:r?.phase==='play'?steps.slice():[]})))
