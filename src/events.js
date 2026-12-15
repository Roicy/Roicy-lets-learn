function command(id,el){
 const [op,arg]=id.split(':'),n=Number(arg)
 if(op.startsWith('ai'))return Coach.command(op,arg,el)
 if(op.startsWith('voice')){
  if(op==='voiceStart'&&(Recorder.active()||Coach.busy()))return toast('请先完成或取消当前操作')
  Coach.quiet()
  return Voice.command(op,arg)
 }
 if(op.startsWith('record')){
  if(op==='recordStart'&&(Voice.active()||Coach.busy()))return toast('请先完成或取消当前操作')
  Coach.quiet()
  return Recorder.command(op,arg)
 }
 if(op==='hint'&&(Voice.active()||Recorder.active()||Coach.busy()))return toast('请先完成或取消当前操作')
 switch(op){
  case 'close':closeModal();break
  case 'nav':go(arg);break
  case 'search':go('library');$('#query').focus();break
  case 'profile':modal('我的成就',achievements());break
  case 'settings':settings();break
  case 'select':document.querySelectorAll('.checkgrid input').forEach(x=>x.checked=!!n);break
  case 'saveSettings':applySettings();break
  case 'export':backup();break
  case 'import':$('#restore-file').click();break
  case 'restore':
   try{localStorage.setItem(key,JSON.stringify(imported));state=imported;storageIssue=false;go('home');toast('记录已导入')}
   catch{toast('导入失败，请检查浏览器的存储空间')}
   break
  case 'homeTab':homeTab=n;render();break
  case 'deck':go('library',{subject:arg});break
  case 'format':filter.format=arg;currentPage=1;renderList();break
  case 'jumpPage':{
   const input=$('#page-number')
   if(!Number.isInteger(input.valueAsNumber)||!input.checkValidity()){toast('请填写 1 到 '+input.max+' 的页码');input.focus();return}
   currentPage=input.valueAsNumber;renderList();window.scrollTo(0,0);break
  }
  case 'clear':filter=freshFilters();currentPage=1;render();break
  case 'duelist':go('folder');command('folder:due');break
  case 'folder':folder=arg;filter=freshFilters();currentPage=1;render();break
  case 'next':case 'prev':currentPage+=op==='next'?1:-1;renderList();window.scrollTo(0,0);break
  case 'detail':detail(arg);break
  case 'mark':{
    const q=bankById.get(arg)
    if(chosen(q))state.bookmarks=state.bookmarks.filter(i=>i!==arg)
    else state.bookmarks.push(arg)
    save()
    document.querySelectorAll('[data-do="mark:'+arg+'"]').forEach(x=>x.outerHTML=bookmark(q))
    if(page==='folder')render()
    toast(chosen(q)?'已加入我的收藏':'已取消收藏')
    break
  }
  case 'daily':daily();break
  case 'shuffle':startSession(randomize(bank.filter(q=>!homeTab||decks[q.subject][1]===homeTab)).slice(0,10),'随机练习');break
  case 'practice':
  case 'mix':{
   const list=listed()
   const title=page==='folder'?folders[folder][0]:filter.topic||decks[filter.subject]?.[0]||'题库练习'
   startSession(op==='mix'?randomize(list).slice(0,10):Learning.practice(state,list),title)
   break
  }
  case 'one':startSession([bankById.get(arg)],'单题练习');break
  case 'series':{
   const q=bankById.get(arg)
   startSession(seriesFor(q),q.subject==='hot'?bankById.get(q.parent||q.id).title:'同材料练习')
   break
  }
  case 'from':{
   const list=page==='summary'?result.ids.map(id=>bankById.get(id)):page==='stats'?[bankById.get(arg)]:listed()
   const idx=list.findIndex(q=>q.id===arg)
   startSession(idx<0?[bankById.get(arg)]:list.slice(idx,idx+state.target),nameOf(bankById.get(arg)))
   break
  }
  case 'exit':case 'back':back();break
  case 'retry':startSession(result.items.filter(i=>i.value<2).map(i=>bankById.get(i.id)),'重练薄弱题',false,!!result.interview);break
  case 'resume':resume();break
  case 'replace':pending();break
  case 'hint':{
   const step=state.session.step
   step.showHint=!step.showHint;step.hint=true;step.write=$('.work')?.open
   save();render();break
  }
  case 'pick':reveal(n);break
  case 'reveal':reveal();break
  case 'score':score(n);break
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]')
 if(target)command(target.dataset.do,target)
})
$('dialog').addEventListener('click',e=>{
 if(e.target!==$('dialog'))return
 const {left,right,top,bottom}=e.target.getBoundingClientRect()
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)closeModal()
})
$('dialog').addEventListener('close',()=>{
 if(Coach.dialogClosed())return
 if(!$('dialog').open)$('dialog').replaceChildren()
 if(page==='folder')render()
})
document.addEventListener('input',({target:t})=>{
 if(t.id==='query'){filter.search=t.value;currentPage=1;renderList()}
 if(t.id==='followDraft'&&page==='study'){state.session.step.followDraft=t.value;save()}
 if(t.dataset.note){
  if(t.value.trim())state.notes[t.dataset.note]=t.value
  else delete state.notes[t.dataset.note]
  save()
 }
 if(t.id==='draft'){
  state.session.step.draft=t.value
  $('#counter').textContent=t.value.length+' 字 · 草稿仅保留到本题评分'
  save()
 }
})
document.addEventListener('change',({target:t})=>{
 if(t.dataset.field){
  filter[t.dataset.field]=t.value
  if(t.dataset.field==='subject'){filter.topic='';filter.format=''}
  currentPage=1;render()
 }
 if(t.id==='restore-file'){readBackup(t.files[0]);t.value=''}
 if(t.dataset.point!=null&&page==='study'){
  const p=[...document.querySelectorAll('.points input:checked')].map(x=>Number(x.dataset.point))
  state.session.step.points=p
  $('#point-count').textContent='命中 '+p.length+' / '+current().points.length+' 点'
  save()
 }
})
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.repeat)return
 if(e.key==='Enter'&&e.target.id==='page-number'){e.preventDefault();command('jumpPage');return}
 if(e.key==='Enter'&&e.target.matches('.ask')){
  e.preventDefault();e.target.closest('.ask-wrap').querySelector('button').click();return
 }
 if($('dialog').open){
  if(e.target.id==='coach-key'&&e.key==='Enter'){e.preventDefault();command('aiConnect')}
  return
 }
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&['draft','followDraft'].includes(e.target.id)){
  e.preventDefault()
  $('button[data-do^="'+(e.target.id==='draft'?'aiReview:':'aiFollow:')+'"]')?.click()
  return
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();command('search');return}
 if(e.ctrlKey||e.altKey||e.metaKey||page!=='study'||e.target.matches('textarea,input,select'))return
 const step=state.session.step,q=current()
 if(e.key==='Escape'){back();return}
 if(!step.shown&&e.code==='Space'&&!q.choices&&!e.target.matches('button,summary')){e.preventDefault();reveal()}
 else if(!step.shown&&q.choices&&/^[a-d]$/i.test(e.key)){e.preventDefault();reveal('abcd'.indexOf(e.key.toLowerCase()))}
 else if(step.shown&&!q.choices&&/^[1-4]$/.test(e.key)){e.preventDefault();score(Number(e.key)-1)}
 else if(step.shown&&q.choices&&e.key==='Enter'&&!e.target.matches('button,summary')){e.preventDefault();score(2)}
})
let dueCount=bank.filter(isDue).length
function refreshClock(){
 const n=bank.filter(isDue).length
 if(!document.hidden&&!$('dialog').open&&(lastDay!==day()||dueCount!==n)&&page!=='study'){
   lastDay=day();dueCount=n
   if(!document.activeElement.matches('input, textarea'))render()
 }
}
setInterval(refreshClock,20000)
document.addEventListener('visibilitychange',refreshClock)
window.addEventListener('storage',e=>{
 if(e.key===key&&e.newValue){
   try{state=safeState(JSON.parse(e.newValue));if(page==='study'&&!state.session)page='home';render()}catch{}
 }
})
render()
if(!Vault.native&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 const link=document.createElement('link')
 link.rel='manifest'
 link.href='./manifest.webmanifest'
 document.head.appendChild(link)
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('未能缓存离线版本'))
}
