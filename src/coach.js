// Keep the active credential separate from the study state, DOM and exports.
const Coach=(()=>{
 let token='',bridge=false,setupRequest=null,request=null,speaking=null,clock=null,clockStep=null,returnTo=null
 let keepKey=true,saved=false,unreadable=false,pending='',generation=0
 const local=location.protocol==='http:'&&location.hostname==='127.0.0.1'
 const ready=()=>!!token||bridge
 const status=()=>ready()?'已连接 · '+(bridge?'本机服务':saved?'本机已保存':'仅本次'):'未连接'
 const provider='DeepSeek Flash'
 const aiIcon=()=>ico('Sparkles',17)
 const textBlock=(heading,body)=>`<div class="coach-text"><b>${heading}</b><p>${esc(body)}</p></div>`
 function cancel(){
  if(!request)return
  request.ctrl.abort()
  request.restore()
  request=null
 }
 function quiet(){
  if(speaking){
   const previous=speaking
   speaking=null
   if(Phone)Phone.quiet()
   else window.speechSynthesis?.cancel()
   previous.finish()
  }
 }
 function stopClock(){
  if(!clockStep)return
  clockStep.seconds=Math.min(86400,Math.max(0,Math.floor((Date.now()-clock)/1000)))
  clockStep=null
 }
 function cleanup(){
  stopClock()
  cancel()
  quiet()
  Voice.stop()
  Recorder.stop()
 }
 function tick(){
  const el=$('#talk-time')
  if(!el||page!=='study'||document.hidden||state.session.step.shown)return
  const step=state.session.step
  if(step!==clockStep){
   clockStep=step
   clock=Date.now()-(step.seconds||0)*1000
  }
  const n=Math.max(0,Math.floor((Date.now()-clock)/1000))
  el.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
 }
 setInterval(tick,1000)
 window.addEventListener('pagehide',()=>{
  cleanup()
  closeSetup()
  generation++
  token='';bridge=false;saved=false;unreadable=false;pending=''
 })
 window.addEventListener('pageshow',event=>{if(event.persisted)restoreKey()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopClock();quiet()}else tick()
 })
 async function throughServer(mode,data,signal){
  const isAudio=mode==='transcribe'
  const timeout=new AbortController()
  const timer=setTimeout(()=>timeout.abort(),60000)
  const abort=()=>timeout.abort()
  signal.addEventListener('abort',abort,{once:true})
  try{
   const response=await fetch('/api/coach',{
    method:'POST',headers:{'Content-Type':isAudio?'audio/wav':'application/json','X-Zhizhan':'1'},
    body:isAudio?data.blob:JSON.stringify({mode,id:data.card?.id,draft:data.draft,ask:data.ask,selection:data.selection,followDraft:data.followDraft,followQuestion:data.followQuestion}),
    cache:'no-store',redirect:'error',credentials:'omit',signal:timeout.signal
   })
   if(response.status===404)throw DeepSeek.fail('NO_KEY')
   const result=await response.json()
   if(!response.ok)throw DeepSeek.fail(result.code)
   return result
  }catch(err){
   if(signal.aborted)throw DeepSeek.fail('CANCEL')
   if(timeout.signal.aborted)throw DeepSeek.fail('TIMEOUT')
   throw DeepSeek.fail(err?.code)
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
 }
 function call(mode,data,signal){
  return bridge?throughServer(mode,data,signal):DeepSeek.run(token,mode,data,signal)
 }
 async function transcribe(blob,signal){
  const result=await call('transcribe',{blob},signal)
  if(typeof result.text!=='string'||!result.text.trim())throw DeepSeek.fail('AUDIO')
  return result.text
 }
 function closeSetup(){
  setupRequest?.abort()
  setupRequest=null
  if($('#coach-key'))$('#coach-key').value=''
 }
 const unavailable='无法读取设备上的 Key。可取消勾选，仅本次连接。若曾保存过 Key，可尝试删除本机记录。'
 function notice(text,ok=false){
  const msg=$('dialog.setup[open] .setup-msg')
  if(!msg)return
  msg.classList.toggle('ok',ok)
  msg.textContent=text
 }
 async function restoreKey(){
  const turn=++generation
  pending='正在读取本机记录…'
  updateStatus()
  try{
   const value=await Vault.read()
   if(turn!==generation)return
   token=value;saved=!!value;unreadable=false
   if(saved)keepKey=true
  }catch{
   if(turn===generation)unreadable=true
  }finally{
   if(turn===generation){
    pending=''
    updateStatus()
    notice(unreadable?unavailable:'')
   }
  }
 }
 // After validation, publish the new connection only when storage commits.
 // A closed settings dialog must not revive a cancelled validation request.
 async function commit(action,value,done){
  const turn=++generation
  pending=action==='write'?'正在加密保存…':'正在删除本机记录…'
  updateStatus()
  notice(pending)
  try{
   if(action==='write')await Vault.write(value)
   else await Vault.clear()
  }catch{
   if(turn!==generation)return
   pending=''
   updateStatus()
   const text=action==='write'?'加密保存失败，连接未更改。请检查本机存储，或取消勾选后仅本次使用。':'本机记录删除失败，连接未更改。请检查存储权限后重试。'
   if($('dialog.setup[open]'))notice(text)
   else toast(text)
   return
  }
  if(turn!==generation)return
  saved=action==='write';unreadable=false;pending=''
  done()
  updateStatus()
 }
 function changeRemember(event){
  if(pending||setupRequest){updateStatus();return}
  const checked=event.target.checked
  if(!checked&&saved){
   commit('clear','',()=>{
    keepKey=false
    notice('本机保存的 Key 已删除，当前连接仅本次有效。',true)
   })
  }else if(checked&&token&&!saved){
   commit('write',token,()=>{
    keepKey=true
    notice('当前已验证的 Key 已加密保存在此设备。',true)
   })
  }else{
   keepKey=checked
   notice(unreadable?unavailable:'')
  }
 }
 function forget(){
  if(pending||setupRequest)return
  const remove=saved||(unreadable&&!ready())
  const finish=()=>{
   token='';bridge=false;cancel()
   if($('#coach-key'))$('#coach-key').value=''
   updateStatus()
   notice(remove?'已断开连接并删除本机记录。':unreadable?'已断开本次连接，无法确认本机是否存在旧记录。':'已断开连接。',!unreadable)
  }
  if(remove)commit('clear','',finish)
  else finish()
 }
 function dialogClosed(){
  closeSetup()
  if(request?.box.closest('dialog')||request&&!request.box.isConnected)cancel()
  const dialog=$('dialog')
  if(returnTo&&!dialog.open){
   const previous=returnTo
   returnTo=null
   if(previous.page===page){
    dialog.className=previous.className
    dialog.replaceChildren(...previous.nodes)
    updateStatus()
    dialog.showModal()
    dialog.scrollTop=previous.scroll
    return true
   }
  }
 }
 function settings(){
  closeSetup()
  quiet();Voice.stop();Recorder.stop()
  const dialog=$('dialog')
  // Keep the actual controls, including unsaved study preferences and typed questions.
  if(dialog.open&&!dialog.classList.contains('setup')){
   returnTo={page,className:dialog.className,nodes:[...dialog.children],scroll:dialog.scrollTop}
  }
  modal('AI 助教设置',`<div class="provider row">${ico('Bot',26)}<div class="grow"><strong>${provider}</strong><small>api.deepseek.com</small></div><span class="state-pill ${ready()?'online':''}">${status()}</span></div>
   <label for="coach-key" class="keylabel">DeepSeek API Key</label>
   <input type="password" placeholder="粘贴你的 API Key" id="coach-key" maxlength="206" autocomplete="off" autocorrect="off" spellcheck="false">
   <label class="key-memory"><input type="checkbox" id="coach-remember" ${keepKey?'checked':''} autocomplete="off" aria-describedby="key-hint">在此设备记住 Key</label>
   <p id="key-hint" class="muted">验证时只查询模型列表。勾选后，验证通过的 Key 会加密保存在${Vault.native?'此应用':'当前浏览器'}，重开自动恢复。取消勾选会删除已保存的 Key，仅本次使用。Key 不写入学习记录或备份。</p>
   <div class="row key-actions">${act('aiConnect',ico('KeyRound',16)+'验证并连接','primary')}${act('aiForget','断开连接','outline')}
   <a class="link" href="https://platform.deepseek.com/api_keys" rel="noreferrer" target="_blank">获取 Key ${ico('ExternalLink',13)}</a></div>
   <div class="setup-msg" role="status"></div>
   ${local?`<details class="rules"><summary>使用本机环境变量</summary><p>使用 DEEPSEEK_API_KEY 环境变量启动 npm run start:ai 后，可直接连接，无需在浏览器输入密钥。本机服务仅本次使用，重开会恢复之前保存的 Key。断开不会删除环境变量。</p>${act('aiBridge','连接本机服务','outline')}</details>`:''}
   <div class="coach-privacy">${ico('LockKeyhole',17)}<div>只有主动提交才会将本题资料、相关回答或问题发往 DeepSeek。备用转写单独确认后上传录音。服务可能计费，避免在回答中包含隐私。AI 建议仅供参考。</div></div>
   <div class="row end">${act('close',returnTo?.className==='viewer'?'返回原题':'完成','outline')}</div>`,'setup')
  $('#coach-remember').onchange=changeRemember
  updateStatus()
  notice(pending||(unreadable?unavailable:''))
 }
 async function connect(useServer){
  if(setupRequest||pending)return
  const field=$('dialog.setup[open] #coach-key')
  if(!field)return
  const candidate=useServer?'':field.value.trim()
  if(!useServer&&!DeepSeek.validKey(candidate)){
    notice('请输入完整的 DeepSeek API Key，通常以 sk- 开头。')
    field.focus();return
  }
  const ctrl=setupRequest=new AbortController()
  notice('正在验证模型权限…')
  updateStatus()
  try{
   const answer=await(useServer?throughServer('test',{},ctrl.signal):DeepSeek.run(candidate,'test',{},ctrl.signal))
   if(!answer?.connected)throw DeepSeek.fail('FORMAT')
   if(setupRequest!==ctrl||field!==$('dialog.setup[open] #coach-key'))return
   setupRequest=null
   const finish=()=>{
    cancel()
    token=candidate;bridge=useServer
    field.value=''
    updateStatus()
    const result=useServer?'已连接本机服务。':saved?'连接成功，Key 已加密保存在此设备。':'连接成功，仅本次使用，刷新后需重新输入。'
    notice(result+(unreadable?' 无法确认本机是否存在旧记录。':''),true)
   }
   if(!useServer&&keepKey)await commit('write',candidate,finish)
   else finish()
  }catch(error){
   if(setupRequest!==ctrl)return
   notice(useServer&&error.code==='NO_KEY'?'未发现可用的本机 AI 服务，请检查环境变量和启动方式。':DeepSeek.fail(error.code).message)
  }finally{
   if(setupRequest===ctrl){setupRequest=null;updateStatus()}
  }
 }
 function updateStatus(){
  document.querySelectorAll('[data-ai-state]').forEach(el=>{el.textContent=ready()?'已连接':'连接 AI';el.classList.toggle('online',ready())})
  const dialog=$('dialog.setup[open]')
  if(!dialog)return
  const pill=dialog.querySelector('.provider .state-pill')
  pill.textContent=status()
  pill.classList.toggle('online',ready())
  dialog.querySelectorAll('[data-do^="ai"],input').forEach(el=>el.disabled=!!(pending||setupRequest))
  $('#coach-key').placeholder=ready()?'输入新 Key，验证后替换':'粘贴你的 API Key'
  if(!pending)$('#coach-remember').checked=keepKey
  const remove=dialog.querySelector('[data-do="aiForget"]')
  remove.hidden=!ready()&&!unreadable
  remove.textContent=saved?'断开并删除':ready()?'断开连接':'删除本机记录'
 }
 restoreKey()
 const setupLink=()=>act('aiSetup',aiIcon()+'AI 助教设置 <span class="state-pill '+(ready()?'online':'')+'" data-ai-state>'+(ready()?'已连接':'连接 AI')+'</span>','ai-settings')
 function setupInterview(){
  modal('模拟面试',`<div class="interview-intro"><img src="${cat}" alt=""><div><strong>先试着把答案讲给我听</strong><p>每题可朗读、计时和语音作答。提交给 AI 后可再答一轮追问，也能直接对照题解自评。</p></div></div>
   <label class="row between field">面试范围<select id="interview-deck"><option value="">计算机综合</option>${subjects.filter(k=>groups[k].some(q=>!q.choices)).map(k=>`<option value="${k}" ${homeTab===2&&k==='hot'?'selected':''}>${decks[k][0]}</option>`).join('')}</select></label>
   <label class="row between field">每组题量<select id="interview-count">${[1,3,5,10].map(n=>`<option value="${n}" ${n===3?'selected':''}>${n} 道题</option>`).join('')}</select></label>
   <p class="muted">随机抽取简答题，题量不够时使用该科全部简答题。计时仅供参考，不会自动交卷。</p>
   ${ready()?'<p class="ok">已连接 DeepSeek，提交评估可能产生费用。</p>':'<p class="muted">无需 Key 也可以开始。进入题目后可随时连接 AI。</p>'}
   <div class="row end">${act('close','取消','outline')}${act('aiBegin',ico('Mic',16)+'开始面试','primary')}</div>`)
 }
 function beginInterview(){
  const subject=$('#interview-deck').value
  const list=bank.filter(q=>!q.choices&&(subject?q.subject===subject:decks[q.subject][1]===1))
  const count=Number($('#interview-count').value)
  startSession(randomize(list).slice(0,count),'模拟面试',false,true)
 }
 function speak(button,follow){
  const old=speaking
  quiet()
  if(old?.button===button)return
  if(Recorder.active()||Voice.active()){toast('请先结束语音输入');return}
  const raw=follow?state.session.step.review?.question:current().q
  if(Phone){
   const original=button.innerHTML
   const item=speaking={button,finish:()=>button.innerHTML=original}
   button.innerHTML=ico('Square',15)+'停止朗读'
   Phone.speak(raw,ok=>{
    if(speaking!==item)return
    speaking=null;item.finish()
    if(!ok)toast('请先在系统设置中安装本地中文语音包')
   })
   return
  }
  const synth=window.speechSynthesis
  const voice=synth?.getVoices().find(v=>/^zh[-_](CN|Hans)/i.test(v.lang)&&v.localService)
  if(!voice||!window.SpeechSynthesisUtterance){toast('未找到本机中文语音，请检查系统语音包');return}
  const speech=new SpeechSynthesisUtterance(raw)
  speech.lang=voice.lang;speech.voice=voice;speech.rate=.97
  const original=button.innerHTML
  const item=speaking={button,finish:()=>button.innerHTML=original}
  button.innerHTML=ico('Square',15)+'停止朗读'
  speech.onend=()=>{if(speaking===item){speaking=null;item.finish()}}
  speech.onerror=()=>{if(speaking===item){speech.onend();toast('本机朗读暂不可用')}}
  try{synth.speak(speech)}catch{speech.onerror()}
 }
 window.speechSynthesis?.getVoices()
 function listen(follow=false){
  return act(follow?'aiReadFollow':'aiRead',ico('Volume2',16)+(follow?'听追问':'听题'),'plain-read')
 }
 const inputs=id=>Voice.markup(id)+Recorder.markup(id)
 function buttons(q,step){
  return `<div class="coach-submit"><div class="row">${act('reveal',ico('Eye',17)+'查看答案','outline') }
    ${act('aiReview:'+q.id,aiIcon()+'提交 AI 评估','primary')}</div>
    <div class="send-hint">提交后，DeepSeek 会收到本题和你的回答，可能计费。${act('aiSetup',`<span data-ai-state>${ready()?'已连接':'连接 AI'}</span>`,'link')}</div>
    <div class="ai-progress" role="status"></div></div>`
 }
 function evaluation(data,follow=false){
  const caption=follow?'追答点评':'面试点评'
  return `<section class="evaluation"><div class="row between"><h3>${aiIcon()} ${caption}</h3><span class="ai-grade">参考分 <strong>${esc(data.score)}</strong> / 100</span></div>
    ${textBlock('答对了',data.strength)}${textBlock('还缺什么',data.gap)}${textBlock('下次试试',data.advice)}
    <details class="model-sample"><summary>查看示范回答</summary><p>${esc(data.sample)}</p></details>
    <div class="row between"><small>AI 建议不影响经验或复习评分</small>${act('aiNote:'+(follow?'follow':'review'),ico('NotebookPen',15)+'记入笔记','link')}</div></section>`
 }
 function assessments(q,step){
  if(!step.review){
   if(!step.draft?.trim()||q.choices)return ''
   return `<div class="coach-submit late-submit">${act('aiReview:'+q.id,aiIcon()+'评估刚才的回答','outline')}<small>将原题和你的翻面前回答发给 DeepSeek，可能计费。</small><div class="ai-progress" role="status"></div></div>`
  }
  return `<div id="review-panel">${evaluation(step.review)}
  <div class="follow"><div class="row between"><strong>面试追问</strong>${listen(true)}</div><p>${esc(step.review.question)}</p>
  ${step.follow?'<p class="previous">'+esc(step.followDraft)+'</p>'+evaluation(step.follow,true):
   `<textarea id="followDraft" maxlength="4000" rows="3" aria-label="面试追答" placeholder="针对追问再回答一次，也可以跳过">${esc(step.followDraft)}</textarea>
   ${inputs('followDraft')}
   <div class="row end">${act('aiFollow:'+q.id,aiIcon()+'提交追答','outline')}</div>
   <small>将本题、之前的回答、追问和追答发送至 DeepSeek</small><div class="ai-progress" role="status"></div>`}
   </div></div>`
 }
 function explain(q){
  return `<section class="explain-ai">
    <div class="ask-wrap">${act('aiExplain:'+q.id,aiIcon()+'AI 讲解','ask-action')}
    <input aria-label="向 AI 提问" maxlength="800" placeholder="也可以具体问，例如「能用例子解释吗？」" type="text" class="ask">
    ${iconButton('aiExplain:'+q.id,'Send','提交问题')}</div>
    <small>仅向 DeepSeek 提交本题、所选选项和问题，可能计费。</small>
    <div class="ai-progress" role="status"></div><div class="extra-help"></div>
   </section>`
 }
 function explanation(data,id){
  return `<div class="evaluation explain-result">${textBlock('一句话理解',data.summary)}${textBlock('为什么',data.detail)}
   ${textBlock('举个例子',data.example)}${textBlock('记忆提示',data.tip)}
   <div class="row between"><small>AI 生成，请结合题解核对</small>${act('aiClip:'+id,ico('NotebookPen',15)+'记入笔记','link')}</div></div>`
 }
 function remember(id,text,button){
  const old=state.notes[id]||''
  const next=[old,text].filter(Boolean).join('\n\n')
  if(next.length>2500){button.textContent='笔记剩余空间不足';return}
  if(!old.includes(text)){
   state.notes[id]=next
   const area=document.querySelector('[data-note="'+id+'"]')
   if(area)area.value=next
   save()
  }
  button.disabled=true;button.textContent='已记入笔记'
 }
 function guard(){
  if(Voice.active()||Recorder.active()){
   toast('请先停止听写，确认转写文字后再提交。')
   return false
  }
  if(request){toast('上一条请求还在处理中');return false}
  return true
 }
 async function submit(mode,id,button){
  if(!guard())return
  const isExplain=mode==='explain'
  const panel=button.closest(isExplain?'.explain-ai':mode==='follow'?'.follow':'.coach-submit')
  const box=panel.querySelector('.ai-progress')
  const field=isExplain?panel.querySelector('.ask'):$(mode==='follow'?'#followDraft':'#draft')
  const step=page==='study'?state.session.step:null
  const input={card:bankById.get(id)}
  const value=(field?.value??step?.draft??'').trim()
  if(!isExplain&&!value){
    if($('.work'))$('.work').open=true
    field.focus()
    box.textContent='先说出或写下你的回答，再提交评估。'
    return
  }
  if(!ready()){settings();return}
  if(isExplain){
    input.ask=value
    if(step?.pick!=null)input.selection=input.card.choices[step.pick]
  }else{
    input.draft=step.draft
    if(mode==='follow'){input.followDraft=value;input.followQuestion=step.review.question}
  }
  quiet()
  const controls=[...panel.querySelectorAll('button:not(:disabled)')]
  const ctrl=new AbortController()
  const restore=()=>{
    box.replaceChildren()
    controls.forEach(b=>b.disabled=false)
    if(field)field.disabled=false
  }
  request={box,ctrl,restore}
  controls.forEach(b=>b.disabled=true)
  if(field)field.disabled=true
  box.innerHTML=`<div class="row between waiting">${ico('LoaderCircle',17)}<span class="grow">${isExplain?'正在整理讲解…':'正在对照采分要点…'}</span>${act('aiCancel','取消','link')}</div>`
  try{
    const out=await call(mode,input,ctrl.signal)
    if(request?.ctrl!==ctrl||!box.isConnected)return
    restore();request=null
    if(isExplain){
      panel.querySelector('.extra-help').innerHTML=explanation(out,id)
      panel.querySelector('.extra-help').scrollIntoView({block:'nearest'})
      return
    }
    if(page!=='study'||step!==state.session.step||current().id!==id)return
    step[mode]=out
    step.shown=true
    stopClock();save();render()
    $(mode==='review'?'#review-panel':'.follow .evaluation').scrollIntoView({block:'start'})
  }catch(e){
    if(request?.ctrl!==ctrl||!box.isConnected)return
    request=null;restore()
    box.innerHTML=`<div class="coach-error">${esc(DeepSeek.fail(e.code).message)} ${act('aiSetup','检查连接','link')}</div>`
  }finally{if(request?.ctrl===ctrl)cancel()}
 }
 function summary(s){
  const scored=s.items.filter(i=>Number.isInteger(i.ai))
  if(!scored.length)return ''
  const average=Math.round(scored.reduce((sum,i)=>sum+i.ai,0)/scored.length)
  return `<div class="recap"><b>AI 初答均分 ${average} / 100</b><small>已评估 ${scored.length} 题，完成 ${scored.filter(x=>x.follow!=null).length} 次追答</small>
  ${scored.map(i=>`<details><summary>${esc(bankById.get(i.id).title)}　${i.ai} 分${i.follow==null?'':' · 追答 '+i.follow+' 分'}</summary><p>${esc(i.advice)}</p></details>`).join('')}</div>`
 }
 function command(op,arg,el){
  if(op==='aiSetup')settings()
  if(op==='aiConnect'||op==='aiBridge')connect(op==='aiBridge')
  if(op==='aiForget')forget()
  if(op==='aiInterview')setupInterview()
  if(op==='aiBegin')beginInterview()
  if(op==='aiRead'||op==='aiReadFollow')speak(el,op==='aiReadFollow')
  if(op==='aiCancel')cancel()
  if(op==='aiExplain')submit('explain',arg,el)
  if(op==='aiReview')submit('review',arg,el)
  if(op==='aiFollow')submit('follow',arg,el)
  if(op==='aiNote'){
   const data=state.session.step[arg]
   const label=arg==='review'?'初答':'追答'
   remember(current().id,`AI ${label}建议（${data.score} 分）\n${data.gap}\n${data.advice}\n示范回答\n${data.sample}`,el)
  }
  if(op==='aiClip')remember(arg,'AI 讲解\n'+[...el.closest('.evaluation').querySelectorAll('p')].map(p=>p.textContent).join('\n'),el)
 }
 return {ready,command,settings,setupLink,listen,inputs,buttons,assessments,explain,summary,quiet,tick,stopClock,cleanup,dialogClosed,transcribe,busy:()=>!!request}
})()
