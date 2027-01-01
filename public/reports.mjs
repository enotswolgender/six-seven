const dlg=document.querySelector('#reports'),open=document.querySelector('#bugs')
const titles={logic:['游戏规则','Rules'],ui:['界面','Interface'],connection:['联机','Connection'],audio:['声音','Audio'],other:['其他','Other']}
const labels={reviewed:['已确认','Confirmed'],working:['修复中','In progress'],testing:['测试中','Testing'],fixed:['已修复','Fixed'],decision:['待讨论','Under review'],closed:['已关闭','Closed']}
export function mount(get){
 let draft=''
 open.onclick=async()=>{
  const {en,phase,cards,steps}=get(),t=(a,b)=>en?b:a
  dlg.innerHTML='<form><button type=button class="small right">✕</button><small>67 / α 0.3</small><h2>'+t('汇报问题','Report a bug')+'</h2><select aria-label="'+t('分类','Type')+'">'+Object.entries(titles).map(([k,v])=>'<option value="'+k+'">'+t(...v)+'</option>').join('')+'</select><textarea maxlength=800 minlength=4 required rows=4></textarea><label><input type=checkbox> '+t('附上牌面、计算步骤、设备类型和对局阶段','Include cards, steps, input type and game phase')+'</label><p class=muted>'+t('原文仅供维护者及自动助手排查，公开前另写脱敏摘要。请勿填写个人信息。游戏计时继续。','Original text is private to maintainers and automated review. Only reviewed summaries are public. Omit personal data. The game clock continues.')+'</p><button type=submit class="green big">'+t('提交反馈','Send report')+'</button><p role=status></p></form><hr><h2>'+t('公开问题','Reviewed reports')+'</h2><section></section>'
  const form=dlg.querySelector('form'),field=form.querySelector('textarea'),out=form.querySelector('p[role]'),board=dlg.querySelector('section')
  form.querySelector('button').onclick=()=>dlg.close()
  field.placeholder=t('刚才做了什么？发生了什么？','What did you do and what happened?')
  field.value=draft;field.oninput=()=>draft=field.value
  form.onsubmit=async e=>{
   e.preventDefault()
   const b=form.querySelector('[type=submit]');b.disabled=true
   const data={category:form.querySelector('select').value,detail:field.value}
   if(form.querySelector('input').checked)Object.assign(data,{include:true,phase,cards,steps,device:navigator.maxTouchPoints?'touch':'pointer'})
   try{
    const res=await fetch('/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    if(!res.ok)throw res.status
    const {id}=await res.json()
    out.textContent=t('已收到，等待审核','Received for review')+' #'+id
    draft=field.value='';form.reset()
   }catch(status){out.textContent=status===429?t('今日反馈已满','Daily capacity reached'):status===400?t('请至少填写四个字','Enter at least four characters'):t('提交失败，请重试','Please retry')}
   finally{b.disabled=false}
  }
  dlg.showModal()
  board.textContent=t('加载中…','Loading…')
  try{
   const res=await fetch('/reports');if(!res.ok)throw 0
   const list=await res.json()
   board.textContent=list.length?'':t('暂无审核通过的问题','No reviewed reports yet')
   for(const item of list){
    const line=document.createElement('p')
    line.textContent='#'+item.id+' · '+t(...labels[item.status])+' · '+item.public_summary
    board.append(line)
   }
  }catch{board.textContent=t('暂时无法加载','Unavailable')}
 }
}
