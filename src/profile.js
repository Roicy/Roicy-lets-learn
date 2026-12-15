const totalFor=field=>Object.values(state.days).reduce((n,d)=>n+d[field],0)
function achievements(){
 const {streak,level,xp}=progress(state)
 const badges=[
  ['Sprout','初次启程',!!xp,'完成第 1 题'],
  ['Target','今日达标',Object.values(state.days).some(d=>d.ids.length>=state.target),'单日达到当前目标'],
  ['Flame','坚持不懈',Object.keys(state.days).some(d=>[1,2,3,4,5,6].every(i=>state.days[day(jump(+new Date(d+'T12:00:00'),-i))])),'连续学习 7 天'],
  ['LibraryBig','博学多识',subjects.every(k=>groups[k].some(q=>!isNew(q))),'学过所有科目'],
  ['CodeXml','百题斩',groups.hot.every(q=>q.parent||!isNew(q)),'学完 Hot 100 的 100 道原题'],
  ['Crown','融会贯通',bank.filter(isMaster).length>=100,'掌握 100 道题']
 ]
 return `<div class="profile row"><img src="${cat}" alt=""><div class="grow"><h3>Lv.${level}　${rank(level)}</h3><small>${xp} XP　连续学习 ${streak} 天</small>${meter(xp%100)}</div></div>
 <div class="badges">${badges.map(([i,n,ok,txt])=>`<div class="badge ${ok?'got':''}">${ico(i,27)}<b>${n}</b><small>${txt}</small></div>`).join('')}</div>
 <details class="rules"><summary>查看计分与复习规则</summary>${rules()}</details>`
}
function rules(){
 return `<p>每题每天首次评分按忘了、模糊、记得、熟练分别获得 3、5、8、10 XP。每 100 XP 升一级。重复练习仍会记录表现。</p>
 <p>第一次评分后，四档分别在 10 分钟、1 天、3 天、7 天后复习。后续模糊、记得、熟练分别按上次间隔的 1.2、2.3、3.5 倍调整，最长 180 天。提前重练时，记得或熟练会保留原复习时间。忘了会回到 10 分钟。</p>
 <p>单选答错记为忘了，使用提示后答对记为模糊，直接答对记为记得。问答和申论由自己对照评分。记得或熟练且间隔至少 7 天，计入已掌握。</p>`
}
function stats(){
 const {xp,streak}=progress(state)
 const attempts=totalFor('attempts'),days=Array.from({length:7},(_,i)=>day(jump(Date.now(),i-6)))
 const peak=Math.max(state.target,...days.map(d=>state.days[d]?.ids.length||0))
 const next=bank.filter(q=>state.cards[q.id]).sort((a,b)=>state.cards[a.id].due-state.cards[b.id].due)
 return `<div class="row between pageheading"><h1>学习统计</h1>${act('profile',ico('Trophy',17)+'我的成就','outline')}</div>
 <div class="statsGrid">
 <div class="surface numbers">${[['累计学过',next.length,'题'],['已掌握',bank.filter(isMaster).length,'题'],['连续学习',streak,'天'],['累计经验',xp,'XP']].map(([k,v,u])=>`<div><small>${k}</small><strong>${v} <small>${u}</small></strong></div>`).join('')}</div>
 <div class="surface chart"><h3>近 7 天学习量</h3><div class="bars">${days.map(d=>{
  const value=state.days[d]?.ids.length||0
  return `<div><b>${value}</b><i style="height:${value/peak*106+3}px"></i><small>${d.slice(5).replace('-','/')}</small></div>`
 }).join('')}</div></div>
 <div class="surface performance"><h3>复习表现</h3>
 <div class="row between">单选答对率<b>${attempts?Math.round(totalFor('right')/attempts*100)+'%':'暂无答题'}</b></div>
 <div class="row between">单选答对 / 作答<b>${totalFor('right')} / ${attempts}</b></div>
 <div class="row between">问答自评记得或熟练<b>${bank.filter(q=>!q.choices&&state.cards[q.id]?.score>=2).length} 题</b></div>
 <div class="row between">${act('duelist','到期复习'+ico('ChevronRight',15),'link')}<b>${next.filter(isDue).length} 题</b></div></div>
 <div class="surface coverage"><h3>各科进度</h3>
 <div class="coverageList">${subjects.map(k=>{
   const cards=groups[k],seen=cards.filter(q=>!isNew(q)).length
   return act('deck:'+k,`<span>${decks[k][0]}</span>${meter(seen,cards.length)}<small>${seen} / ${cards.length}</small>`,'row')
 }).join('')}</div></div>
 <div class="surface upcoming"><h3>下次复习</h3>${next.length?next.slice(0,8).map(q=>act('detail:'+q.id,`<span>${esc(q.title)}</span><small>${isDue(q)?'已到期':stamp(state.cards[q.id].due)}</small>`,'row between')).join(''):'<p class="muted">完成第一次练习后，这里会按时间列出接下来要复习的题目。</p>'+act('daily','开始学习','primary')}</div></div>`
}
function settings(){
 modal('学习设置',`${Coach.setupLink()}<div class="row between field"><strong>每日目标</strong><div class="row"><input type="number" id="target" aria-label="每日目标" min="1" max="100" value="${state.target}"> 题</div></div>
 <div class="row between field"><strong>每日计划科目</strong><div class="row">${act('select:1','全选','link')}${act('select:0','清空','link')}</div></div>
 <div class="checkgrid">${subjects.map(k=>`<label><input type="checkbox" value="${k}" ${state.subjects.includes(k)?'checked':''}>${decks[k][0]}</label>`).join('')}</div>
 <p class="muted">优先复习到期题，再轮换各科新题。所有科目的练习都计入当日目标，同题每天只计一次。变更对下一组生效。</p>
 <details class="rules"><summary>记忆与评分规则</summary>${rules()}</details>
 <h3>数据备份</h3><p class="muted">备份包含进度、笔记、未完成的作答文字和点评，不含录音或 API Key。更换设备或移动离线文件前请先备份。</p>
 <div class="row">${act('export',ico('Download',16)+'导出记录','outline')}${act('import',ico('Upload',16)+'导入记录','outline')}</div>
 <p id="validation" role="alert"></p>
 <div class="row end">${act('close','取消','outline')}${act('saveSettings','保存设置','primary')}</div>`)
}
function applySettings(){
 const target=Number($('#target').value),checked=[...document.querySelectorAll('.checkgrid input:checked')].map(x=>x.value)
 if(!Number.isInteger(target)||target<1||target>100){$('#validation').textContent='每日目标应为 1 至 100 之间的整数';return}
 if(!checked.length){$('#validation').textContent='请至少选择一个科目';return}
 state.target=target;state.subjects=checked;save();closeModal();render();toast('已保存学习计划')
}
function backup(){
 if(window.ZhizhanApp?.exportBackup){
  window.ZhizhanApp.exportBackup(JSON.stringify(state))
  return
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}))
 a.download='知栈-学习记录-'+day()+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function safeState(data){
 const check=x=>{if(!x)throw Error('invalid')}
 const ids=a=>Array.isArray(a)&&a.every(i=>bankById.has(i))
 const count=x=>Number.isSafeInteger(x)&&x>=0&&x<1e9
 check(data?.version===1&&Number.isInteger(data.target)&&data.target>0&&data.target<=100)
 check(Array.isArray(data.subjects)&&data.subjects.length&&data.subjects.every(s=>subjects.includes(s)))
 check(ids(data.bookmarks)&&ids(Object.keys(data.notes))&&ids(Object.keys(data.cards)))
 check([data.cards,data.days,data.notes].every(o=>typeof o==='object'&&!Array.isArray(o)))
 for(const t of Object.values(data.notes))check(typeof t==='string'&&t.length<=2500)
 for(const c of Object.values(data.cards))check([c.score,c.seen,c.gap,c.misses].every(count)&&c.score<=3&&[c.due,c.last].every(Number.isFinite))
 for(const [date,d] of Object.entries(data.days))check(/^\d{4}-\d\d-\d\d$/.test(date)&&ids(d.ids)&&[d.xp,d.answers,d.good,d.attempts,d.right].every(count))
 const s=data.session
 if(s!==null){
   check(ids(s.ids)&&count(s.index)&&s.index<s.ids.length&&typeof s.title==='string'&&count(s.xp)&&s.step&&typeof s.step==='object')
   check(!s.step.points||Array.isArray(s.step.points)&&s.step.points.every(count))
   check(!s.step.draft||typeof s.step.draft==='string')
   check(!s.step.followDraft||typeof s.step.followDraft==='string')
   check(s.step.seconds==null||count(s.step.seconds))
   for(const [k,v] of [['review',s.step.review],['follow',s.step.follow]]){
    if(v!=null)check(s.step.shown&&s.step.review&&Number.isInteger(v.score)&&v.score>=0&&v.score<=100&&
     ['strength','gap','advice','sample','question'].every(f=>typeof v[f]==='string'&&v[f].length<2000)&&
     (k==='follow'||v.question.trim()))
   }
   check(Array.isArray(s.items)&&s.items.length===s.index&&s.items.every(i=>bankById.has(i.id)&&data.cards[i.id]&&count(i.value)&&i.value<=3))
 }
 return data
}
let imported
async function readBackup(file){
 if(!file)return
 try{
   if(file.size>8e6)throw Error('large')
   imported=safeState(JSON.parse(await file.text()))
   modal('导入学习记录',`<p>备份中有 ${Object.keys(imported.cards).length} 道已学题目和 ${Object.keys(imported.notes).length} 条笔记。导入将替换当前记录，建议先导出当前记录。</p>
   <div class="row end">${act('export','备份当前记录','outline')}${act('restore','确认替换','primary')}</div>`)
 }catch{if($('#validation'))$('#validation').textContent='文件无效，请选择知栈导出的 JSON 备份。'}
}
