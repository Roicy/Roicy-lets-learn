const Voice=(()=>{
 const phone=typeof Phone!=='undefined'&&Phone
 const privacy=phone?'系统语音服务可能联网。文字可修改，不会自动发给 AI。':'浏览器可能联网识别语音。知栈不保存录音，也不会自动把文字发给 AI。'
 const fallback=phone?'可用手机键盘听写、备用语音转写或手动输入。':'可直接打字、用手机键盘听写，或在 Windows 按 Win+H。'
 const reasons={
  'not-allowed':'未获麦克风权限，请在浏览器的网站权限中允许使用麦克风。',
  'service-not-allowed':'浏览器未允许使用语音识别服务。',
  'audio-capture':'无法使用麦克风，请检查设备和系统权限。',
  'no-speech':'没有听到语音，请靠近麦克风再试。',
  'network':'语音识别服务连接失败，请检查网络。',
  'aborted':'浏览器中断了听写。',
  'language-not-supported':'当前识别服务不支持中文。'
 }
 let current=null
 const recognition=()=>phone?phone.Recognition:window.SpeechRecognition||window.webkitSpeechRecognition
 function unsupported(){
  if(window.isSecureContext===false)return '语音输入需要 HTTPS 或本机安全环境。'
  if(!recognition())return phone?'未找到系统语音识别服务。':'当前浏览器不支持网页语音输入。'
  return ''
 }
 function controls(id,busy=false,disabled=false){
  if(!busy)return act('voiceStart:'+id,ico('Mic',16)+'语音输入','voice-start','',disabled)
  return act('voiceStop:'+id,ico('Square',14)+'停止听写','voice-stop')+
   act('voiceCancel:'+id,ico('X',16)+'取消本轮','voice-cancel','取消本轮听写，恢复原有文字')
 }
 function markup(id){
  const error=unsupported()
  return `<div class="voice-bar" id="voice-${esc(id)}">
   <span class="voice-actions">${controls(id,false,!!error)}</span>
   <span class="voice-message" role="status" aria-live="polite" aria-atomic="true">${error?error+fallback:privacy}</span>
  </div>`
 }
 function message(s,text,warning=false){
  s.bar.dataset.state=warning?'warning':s===current?'active':'idle'
  s.bar.querySelector('.voice-message').textContent=text
 }
 function buttons(s){
  const actions=s.bar.querySelector('.voice-actions')
  const focused=actions.contains(document.activeElement)
  actions.innerHTML=controls(s.id,s===current,!!unsupported())
  if(focused)actions.querySelector('button').focus({preventScroll:true})
 }
 function write(s,text){
  if(s.field.value===text)return
  s.field.value=text
  s.field.scrollTop=s.field.scrollHeight
  s.field.dispatchEvent(new Event('input',{bubbles:true}))
 }
 // A render may already be moving to another question. Never dispatch input on teardown.
 function release(s,text,warning=false){
  if(s!==current)return
  current=null
  clearTimeout(s.timer)
  if(s.rec){
   // Retire the session first. Some implementations emit onend inside abort().
   try{s.rec.abort()}catch{}
  }
  s.field.readOnly=false
  buttons(s)
  message(s,text,warning)
 }
 function stop(){
  if(current)release(current,'听写已停止，可继续编辑。')
 }
 function fail(s,reason){
  release(s,(reasons[reason]||'语音识别暂时不可用。')+fallback,true)
 }
 function results(s,event){
  if(s!==current)return
  if(!s.field.isConnected)return stop()
  // Each event describes the entire recognition session. Interim segments may be replaced.
  let transcript=''
  for(let i=0;i<event.results.length;i++)transcript+=event.results[i][0].transcript
  if(!transcript&&s.stopping)return
  const value=s.original+transcript
  const limit=s.field.maxLength
  const full=limit>=0&&value.length>=limit
  const next=full?value.slice(0,limit).replace(/[\uD800-\uDBFF]$/,''):value
  write(s,next)
  if(full)release(s,'已到字数上限，听写已停止。请检查末尾文字。',true)
 }
 function begin(id){
  const field=document.getElementById(id),bar=document.getElementById('voice-'+id)
  if(!field||!bar||field.disabled||field.readOnly||document.hidden)return
  stop()
  const s={id,bar,field,original:field.value}
  const error=unsupported()
  if(error)return message(s,error+fallback,true)
  if(field.maxLength>=0&&field.value.length>=field.maxLength)return message(s,'已到字数上限，删减文字后再试。',true)
  current=s
  field.readOnly=true
  buttons(s)
  message(s,'正在请求麦克风权限，请留意浏览器提示。')
  try{
   const Speech=recognition()
   const rec=s.rec=new Speech()
   rec.lang='zh-CN'
   rec.continuous=true
   rec.interimResults=true
   rec.onstart=()=>{
    if(current!==s||s.stopping)return
    clearTimeout(s.timer)
    message(s,'正在听写，文字会追加到末尾。识别中的内容可能变化。')
   }
   rec.onresult=e=>results(s,e)
   rec.onerror=e=>fail(s,e.error)
   rec.onnomatch=()=>fail(s,'no-speech')
   rec.onend=()=>{
    if(field.value===s.original)fail(s,'no-speech')
    else stopIfCurrent(s)
   }
   s.timer=setTimeout(()=>release(s,'麦克风启动超时。'+fallback,true),30000)
   rec.start()
  }catch(e){
   fail(s,['NotAllowedError','SecurityError'].includes(e?.name)?'not-allowed':null)
  }
 }
 function stopIfCurrent(s){
  if(s===current)stop()
 }
 function command(op,id){
  if(op==='voiceStart')return begin(id)
  const s=current
  if(!s||s.id!==id)return
  if(op==='voiceCancel'){
   release(s,'已取消本轮听写，原有文字已保留。')
   write(s,s.original)
  }else if(op==='voiceStop'&&!s.stopping){
   // A user stop can still receive a final corrected phrase before onend.
   s.stopping=true
   clearTimeout(s.timer)
   message(s,'正在确认最后一句…')
   s.timer=setTimeout(()=>stopIfCurrent(s),1500)
   try{s.rec.stop()}catch{stopIfCurrent(s)}
  }
 }
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 document.addEventListener('toggle',e=>{
  if(current&&!e.target.open&&e.target.contains(current.field))stop()
 },true)
 return {markup,command,stop,active:()=>!!current}
})()
