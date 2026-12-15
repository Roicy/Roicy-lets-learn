const {day,jump,interval,progress,plan,grade}=Learning
const $=s=>document.querySelector(s)
const esc=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
function ico(name,size=18){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
function act(id,content,cls='',title='',disabled=false){
 return `<button type="button" data-do="${esc(id)}" class="${cls}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''} ${disabled?'disabled':''}>${content}</button>`
}
const iconButton=(id,icon,title,cls='')=>act(id,ico(icon,20),'icon '+cls,title)
const meter=(n,max=100)=>`<div class="meter"><i style="width:${Math.min(100,100*n/(max||1))}%"></i></div>`
const bankById=new Map(bank.map(c=>[c.id,c]))
const groups=Object.fromEntries(subjects.map(s=>[s,bank.filter(c=>c.subject===s)]))
const key='roicy.learn.v1'
const defaults=()=>({version:1,target:20,subjects:[...subjects],cards:{},days:{},bookmarks:[],notes:{},session:null})
let state=defaults(),storageIssue=false
try{state=JSON.parse(localStorage.getItem(key))||state}catch{storageIssue=true}
let page='home',homeTab=0,folder='weak',filter=freshFilters(),result=null,origin='home',currentPage=1,timer,lastDay=day(),backScroll=0
function freshFilters(){return {search:'',subject:'',topic:'',status:'',level:'',format:''}}
const labels=['忘了','模糊','记得','熟练']
const navs=[['home','House','今日学习'],['library','LibraryBig','题库'],['folder','BookMarked','复习本'],['stats','ChartColumn','学习统计']]
const nameOf=q=>decks[q.subject][0]
const isDue=q=>state.cards[q.id]?.due<=Date.now()
const isNew=q=>!state.cards[q.id]
const isMaster=q=>state.cards[q.id]?.score>=2&&state.cards[q.id].gap>=7
const chosen=q=>state.bookmarks.includes(q.id)
function toast(msg){
 const box=$('#toast')
 box.textContent=msg;box.hidden=false;clearTimeout(timer)
 timer=setTimeout(()=>box.hidden=true,2400)
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storageIssue=false}
 catch{storageIssue=true;toast('存储空间不足，请立即导出学习记录')}
}
function stamp(ts){
 const d=new Date(ts)
 return (d.getMonth()+1)+'月'+d.getDate()+'日 '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')
}
function topbar(){
 return `<div class="wrap bar">${act('nav:home',logo+'知栈','brand','知栈首页')}
 <nav>${navs.map(([id,icon,title])=>act('nav:'+id,ico(icon,19)+title,(page===id?'active':''))).join('')}</nav>
 <div class="actions">${act('search',ico('Search',17)+'<span>搜索题目</span><kbd>Ctrl K</kbd>','searchbar','搜索题目')}
 ${iconButton('settings','Settings','设置与备份')}
 ${act('profile','<img src="'+cat+'" alt="">','avatar','我的成就')}</div></div>`
}
function weekday(ms=Date.now()){return '日一二三四五六'[new Date(ms).getDay()]}
function footprint(){
 const {xp,streak,level}=progress(state),now=new Date()
 let start=jump(+now,-((now.getDay()+6)%7))
 return `<aside class="footprint surface">
 <div class="row between"><h2>学习足迹</h2>${act('nav:stats',ico('Flame',17)+'连续 '+streak+' 天','streak')}</div>
 <div class="week">${Array.from({length:7},(_,i)=>{
   const ms=jump(start,i),date=day(ms),n=state.days[date]?.ids.length||0
   return `<div class="${date===day()?'today':''} ${n?'checked':''}" title="${date} · ${n} 题"><small>${weekday(ms)}</small><b>${n?ico('Check',17):new Date(ms).getDate()}</b></div>`
 }).join('')}</div>
 ${act('profile',`<span class="levelIcon">${ico('Trophy',21)}</span><div class="grow"><div class="row between"><strong>Lv.${level}　${rank(level)}</strong><small>${xp%100} / 100 XP</small></div>${meter(xp%100)}</div>`,'level')}
 </aside>`
}
function rank(l){return l<3?'初学者':l<6?'探索者':l<11?'挑战者':l<20?'进阶学者':'记忆达人'}
function home(){
 const now=new Date(),{today}=progress(state),{due,newCount,queue,goalLeft}=plan(state,bank)
 const resume=state.session,quotaMet=!goalLeft
 const task=resume?'继续学习':quotaMet?'再练一组':queue.length?'开始学习':'自由练习'
 return `<section class="overview">
 <div class="hero">
 <div class="heroInfo">
 <div class="date">${ico('CalendarDays',16)}${now.getMonth()+1} 月 ${now.getDate()} 日　星期${weekday()}</div>
 <div class="row heroTitle"><h1>${quotaMet?'今日目标已达成':'今日计划'}</h1>${act('settings',ico('PencilLine',14)+'调整计划','editPlan')}</div>
 <div class="heroStats"><span>已学 <b>${today}</b> / ${state.target} 题</span><i></i><span>待复习 <b>${due.length}</b> 题</span></div>
 <div class="row start">${act('daily',ico('Play',18)+(resume?.interview?'继续面试':task),'primary play')}
 <small>${resume?'本组剩 '+(resume.ids.length-resume.index)+' 题':!quotaMet&&queue.length?'新学 '+newCount+' 题，复习 '+(queue.length-newCount)+' 题':''}</small></div>
 </div></div>
 ${footprint()}</section>
 <div class="row between sectionTitle"><div class="row"><h2>专项题库</h2><small>共 ${bank.length} 题</small></div>
 <div class="row quick">${act('aiInterview',ico('Mic',16)+'模拟面试','interview-entry')}${act('shuffle',ico('Shuffle',16)+'随机练习','simple')}${act('nav:library','全部题目'+ico('ChevronRight',15),'simple link')}</div></div>
 <div class="tabs">${sections.map((s,i)=>act('homeTab:'+i,s,homeTab===i?'selected':'')).join('')}</div>
 <section class="decks">${subjects.filter(id=>!homeTab||decks[id][1]===homeTab).map(deck).join('')}</section>`
}
function deck(id){
 const [name,,color]=decks[id],cards=groups[id],seen=cards.filter(q=>!isNew(q)).length,n=cards.length,count=cards.filter(isDue).length
 return act('deck:'+id,`<div class="row">${motif(id)}<div class="grow"><h3>${name}</h3><small>${n} 道题<span class="dot"></span>${new Set(cards.map(q=>q.topic)).size} 个专题</small></div>${count?'<span class="due">'+count+' 待复习</span>':''}${ico('ChevronRight',19)}</div>
 <div class="row deckMeter" style="--accent:${color}">${meter(seen,n)}<span>${seen} / ${n}</span></div>`,'deck surface')
}
function render(reset=false){
 Coach.cleanup()
 if(reset) window.scrollTo(0,0)
 document.body.dataset.page=page
 document.querySelector('header').innerHTML=topbar()
 const content=({home,library,folder:library,stats,study,summary})[page]()
 $('main').innerHTML=(storageIssue?'<p class="warning">本机存储不可用，离开前请在设置里导出记录。</p>':'')+content
 document.title=(navs.find(n=>n[0]===page)?.[2]|| (page==='study'?'专注练习':'本组小结'))+' · 知栈'
 if(['library','folder'].includes(page))renderList()
 if(page==='study')Coach.tick()
}
function go(where,params={}){
 closeModal()
 page=where
 filter=Object.assign(freshFilters(),params);currentPage=1
 if(page==='home')homeTab=0
 if(page==='folder')folder='weak'
 render(true)
}
function back(){
 page=origin;render(true)
 window.scrollTo(0,backScroll)
}
function modal(title,html,cls=''){
 Voice.stop();Recorder.stop();Coach.quiet()
 const box=$('dialog')
 box.className=cls
 box.innerHTML=`<div class="row between modalTitle"><h2 id="modal-title">${title}</h2>${iconButton('close','X','关闭')}</div>${html}`
 if(!box.open)box.showModal()
 box.scrollTop=0
}
function closeModal(){if($('dialog').open)$('dialog').close()}
function questionStatus(q){
 if(isNew(q))return '未学习'
 if(isDue(q))return '待复习'
 if(isMaster(q))return '已掌握'
 return state.cards[q.id].weak?'需巩固':'学习中'
}
function levelName(q){return (q.subject==='hot'?['简单','中等','困难']:['基础','进阶','挑战'])[q.level-1]}
function bookmark(q){
 return iconButton('mark:'+q.id,'Star',chosen(q)?'取消收藏':'收藏题目',chosen(q)?'starred':'')
}
function titleFor(q){return (q.subject==='hot'?'#'+(q.parent||q.id).slice(4)+'　':'')+esc(q.title)}
function formatOf(q,sub){
 if(sub==='hot')return q.kind||'原题'
 return q.choices?'单选':q.points?'材料写作':q.subject==='hot'?'算法':'问答'
}
function seriesFor(q){
 if(q.subject==='hot')return groups.hot.filter(t=>(t.parent||t.id)===(q.parent||q.id))
 return q.caseId?groups[q.subject].filter(t=>t.caseId===q.caseId):[]
}
const searchIndex=new Map()
function includesTerm(q,term){
 if(!term)return true
 if(/^#\d+$/.test(term))return q.subject==='hot'&&(q.parent||q.id).slice(4)===term.slice(1)
 if(!searchIndex.has(q.id))searchIndex.set(q.id,[q.title,q.q,q.answer,q.explain,q.topic,nameOf(q),q.id,q.parent,q.subject,q.code,...(q.choices||[])].join(' ').toLowerCase())
 return searchIndex.get(q.id).includes(term)||(state.notes[q.id]||'').toLowerCase().includes(term)
}
function filtersMenu(field,label,options){
 return `<select data-field="${field}" aria-label="${label}"><option value="">${label}</option>${options.map(([id,title])=>`<option value="${esc(id)}" ${id===filter[field]?'selected':''}>${esc(title)}</option>`).join('')}</select>`
}
const folders={
 weak:['需巩固',q=>state.cards[q.id]?.weak],
 mistakes:['错题本',q=>state.cards[q.id]?.difficult],
 due:['到期复习',isDue],
 saved:['我的收藏',chosen],
 notes:['个人笔记',q=>!!state.notes[q.id]?.trim()],
 seen:['已学题目',q=>!isNew(q)]
}
function pool(){return page==='library'?bank:bank.filter(folders[folder][1])}
function library(){
 const isLib=page==='library',sub=filter.subject
 const source=pool().filter(q=>!sub||q.subject===sub)
 const topics=new Map()
 for(const q of source)topics.set(q.topic,(topics.get(q.topic)||0)+1)
 const formats=sub==='hot'?['原题','推演','代码填空','变式','复杂度']:['问答','单选','算法','材料写作']
 const types=formats.filter(f=>filter.format===f||source.some(q=>formatOf(q,sub)===f))
 const heading=isLib?(sub?decks[sub][0]:'全部题库'):'复习本'
 const levels=sub==='hot'?['简单','中等','困难']:['基础','进阶','挑战']
 return `<div class="pageheading row between"><div class="row">${isLib&&sub?iconButton('nav:home','ChevronLeft','返回首页'):''}<h1>${heading}</h1><small id="total"></small></div>
 <div class="row">${act('mix',ico('Shuffle',17)+'随机练习','outline')}${act('practice',ico('Play',16)+'开始练习','primary')}</div></div>
 ${isLib?'':`<div class="tabs folderTabs">${Object.keys(folders).map(k=>act('folder:'+k,folders[k][0]+' '+bank.filter(folders[k][1]).length,k===folder?'selected':'')).join('')}</div>
 <p class="muted">${{weak:'包含记忆模糊和忘记的题目，评为记得或熟练后移出。',mistakes:'选错或自评忘了的题会收进这里，记住后自动移出。',due:'按复习时间排序，到点即可练习。',saved:'点击星标，随时把喜欢的题目收进来。',notes:'你的笔记仅保存在本机，可在设置中备份。',seen:'最近练过的题目排在前面。'}[folder]}</p>`}
 <section class="surface table">
 ${types.length>1||filter.format?`<div class="formatbar${sub==='hot'?' hot-modes':''}" role="group" aria-label="按题型筛选">${['',...types].map(f=>`<button type="button" data-do="format:${f}" aria-pressed="${filter.format===f}">${f||'全部题型'} <span></span></button>`).join('')}</div>`:''}
 <div class="filters">
 <label class="find">${ico('Search',17)}<input type="search" placeholder="${sub==='hot'?'搜索题名或力扣题号，如 #1':'搜索题目、知识点或笔记'}" id="query" aria-label="搜索题目" value="${esc(filter.search)}"></label>
 ${filtersMenu('subject','全部科目',subjects.map(s=>[s,decks[s][0]]))}
 ${filtersMenu('topic','全部专题',Array.from(topics,([s,n])=>[s,s+' ('+n+')']))}
 ${filtersMenu('level','全部难度',levels.map((s,i)=>[String(i+1),s]))}
 ${isLib?filtersMenu('status','学习状态',['未学习','待复习','需巩固','学习中','已掌握'].map(s=>[s,s])):''}
 ${iconButton('clear','RotateCw','清空筛选条件')}
 </div><div id="results"></div></section>`
}
function listed(ignoreFormat=false){
 const term=filter.search.trim().toLowerCase()
 let list=pool().filter(q=>(!filter.subject||q.subject===filter.subject)&&(!filter.topic||q.topic===filter.topic)&&(!filter.level||q.level===+filter.level)&&(!filter.status||questionStatus(q)===filter.status)&&(ignoreFormat||!filter.format||formatOf(q,filter.subject)===filter.format)&&includesTerm(q,term))
 if(page==='folder')list.sort((a,b)=>folder==='due'?state.cards[a.id].due-state.cards[b.id].due:(state.cards[b.id]?.last||0)-(state.cards[a.id]?.last||0))
 return list
}
function renderList(){
 const base=listed(true),counts=new Map()
 for(const q of base){const f=formatOf(q,filter.subject);counts.set(f,1+(counts.get(f)||0))}
 for(const button of document.querySelectorAll('.formatbar button')){
  const f=button.dataset.do.slice(7)
  button.querySelector('span').textContent=f?counts.get(f)||0:base.length
  button.setAttribute('aria-pressed',String(filter.format===f))
 }
 const list=filter.format?base.filter(q=>formatOf(q,filter.subject)===filter.format):base,count=list.length,per=15,pages=Math.ceil(count/per)
 currentPage=Math.max(1,Math.min(pages,currentPage))
 const start=(currentPage-1)*per
 $('#total').textContent=count+' 题'
 for(const id of ['practice','mix'])$('[data-do="'+id+'"]').disabled=!count
 $('#results').innerHTML=count?`<div class="thead qrow"><span>题目</span><span>科目 / 专题</span><span>难度</span><span>学习状态</span><span>收藏</span></div>
 ${list.slice(start,start+per).map(q=>`<div class="entry">
 <button class="qrow" data-do="detail:${q.id}"><span class="qname"><strong>${titleFor(q)}</strong><small>${esc(page==='folder'&&folder==='notes'?state.notes[q.id]:q.q)}</small></span>
 <span class="topic">${nameOf(q)}<small>${esc(q.topic)}</small></span><span><i class="difficulty d${q.level}">${levelName(q)}</i></span>
 <span class="status ${isDue(q)?'link':''}">${questionStatus(q)}</span></button>${bookmark(q)}</div>`).join('')}
 <div class="pager row">${act('prev',ico('ChevronLeft'),'icon','上一页',currentPage===1)}<label><input id="page-number" aria-label="页码" type="number" inputmode="numeric" min="1" max="${pages}" value="${currentPage}"> / ${pages} 页</label>${act('jumpPage','跳转','link')}${act('next',ico('ChevronRight'),'icon','下一页',currentPage===pages)}</div>`:
 `<div class="empty">${ico('FolderOpen',40)}<h3>${page==='folder'&&!pool().length?'这里还没有题目':'没有匹配的题目'}</h3>${act(page==='library'?'clear':'nav:library',page==='library'?'清空筛选条件':'浏览全部题库','link')}</div>`
}
