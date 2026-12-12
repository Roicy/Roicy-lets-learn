const Recorder=(()=>{
 const rate=16000,seconds=110
 const fallback='也可直接打字或使用系统听写。'
 const offlineAudio=()=>window.OfflineAudioContext||window.webkitOfflineAudioContext
 let current=null

 function unavailable(){
  if(window.isSecureContext===false)return '录音需要 HTTPS 或本机安全环境。'
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!offlineAudio())return '当前浏览器不支持录音转写。'
  return ''
 }
 function controls(id,phase){
  const button=(op,text,icon,cls='')=>act('record'+op+':'+id,ico(icon,15)+text,'record-button '+cls)
  if(!phase)return button('Start','开始录音','Mic')
  let actions=''
  if(phase==='recording')actions=button('Stop','停止录音','Square','record-stop')
  if(phase==='ready')actions=button('Upload','上传转写','Check','record-upload')
  const label=phase==='uploading'?'中止转写':phase==='requesting'?'取消':'丢弃录音'
  return actions+button('Discard',label,'X','record-discard')
 }
 function markup(id){
  const error=unavailable()
  return `<details id="record-${esc(id)}" class="record-panel">
   <summary>备用语音转写</summary>
   <div class="record-notice">每次最多 ${seconds} 秒。点击上传转写才会把录音发给 DeepSeek，可能计费。收起会丢弃本地录音。</div>
   <div class="record-row">
    <span class="record-actions">${error?'':controls(id)}</span>
    <span class="record-time" aria-hidden="true"></span>
    <span class="record-state" role="status" aria-live="polite">${error?error+fallback:''}</span>
   </div>
  </details>`
 }
 function stage(s,phase,text,warning=false){
  s.phase=phase
  const actions=s.panel.querySelector('.record-actions')
  const focused=actions.contains(document.activeElement)
  actions.innerHTML=controls(s.id,phase)
  if(focused)actions.querySelector('button').focus({preventScroll:true})
  s.panel.dataset.phase=warning?'warning':phase
  s.panel.querySelector('.record-state').textContent=text
  if(phase!=='recording')s.panel.querySelector('.record-time').textContent=''
 }

 // The offline decoder resamples the whole recording to the context's sample rate.
 // WAV header and PCM samples both require little-endian byte order.
 function wav(audio){
  const frames=Math.min(audio.length,rate*seconds)
  if(!frames||!audio.numberOfChannels||audio.sampleRate!==rate)throw new Error('Invalid audio buffer')
  const channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i))
  const bytes=frames*2,buf=new ArrayBuffer(44+bytes),view=new DataView(buf)
  function ascii(offset,str){
   for(let i=0;i<str.length;i++)view.setUint8(offset+i,str.charCodeAt(i))
  }
  ascii(0,'RIFF')
  view.setUint32(4,36+bytes,true)
  ascii(8,'WAVEfmt ')
  view.setUint32(16,16,true)
  view.setUint16(20,1,true)
  view.setUint16(22,1,true)
  view.setUint32(24,rate,true)
  view.setUint32(28,rate*2,true)
  view.setUint16(32,2,true)
  view.setUint16(34,16,true)
  ascii(36,'data')
  view.setUint32(40,bytes,true)
  for(let i=0;i<frames;i++){
   let sum=0
   for(const channel of channels)sum+=channel[i]
   const x=Math.max(-1,Math.min(1,sum/channels.length))
   view.setInt16(44+i*2,Math.round(x*(x<0?32768:32767)),true)
  }
  return new Blob([buf],{type:'audio/wav'})
 }
 function releaseTracks(stream){
  stream?.getTracks().forEach(track=>track.stop())
 }
 function releaseMic(s){
  clearInterval(s.tick)
  clearTimeout(s.timer)
  releaseTracks(s.stream)
  s.stream=null
 }
 function finish(s,text,warning=false){
  if(s!==current)return
  current=null
  s.controller?.abort()
  if(s.rec){
   s.rec.ondataavailable=s.rec.onstop=s.rec.onerror=null
   try{if(s.rec.state!=='inactive')s.rec.stop()}catch{}
  }
  releaseMic(s)
  s.rec=s.audio=null
  s.parts=[]
  stage(s,'',text,warning)
 }
 function stop(){
  if(current)finish(current,current.phase==='uploading'?'已中止等待，已发出的请求可能计费。':'已取消，本轮录音不会上传。')
 }
 function live(s){
  if(current!==s)return false
  if(document.hidden||!s.panel.open||!s.field.isConnected||!s.panel.isConnected||s.panel.closest('details:not([open])')){
   stop()
   return false
  }
  return true
 }
 function processing(s){
  releaseMic(s)
  stage(s,'processing','正在本地处理录音…')
  s.timer=setTimeout(()=>finish(s,'录音处理超时，请重新录音。'+fallback,true),20000)
 }
 async function convert(s){
  if(!live(s))return
  if(s.phase==='recording')processing(s)
  const source=new Blob(s.parts,{type:s.rec.mimeType})
  s.parts=[]
  s.rec=null
  if(!source.size)return finish(s,'没有录到声音，请重新录音。',true)
  try{
   const data=await source.arrayBuffer()
   if(!live(s))return
   const Offline=offlineAudio()
   const decoded=await new Offline(1,1,rate).decodeAudioData(data)
   if(!live(s))return
   clearTimeout(s.timer)
   s.audio=wav(decoded)
   const duration=Math.ceil((s.audio.size-44)/(2*rate))
   stage(s,'ready','已录制约 '+duration+' 秒，尚未上传。')
  }catch{
   finish(s,'无法处理这段录音，请换浏览器重试。'+fallback,true)
  }
 }
 function endRecording(s){
  if(!live(s)||s.phase!=='recording')return
  // Do not wait for decode or network activity to release microphone access.
  try{
   if(s.rec.state!=='inactive')s.rec.stop()
   if(s===current&&s.phase==='recording')processing(s)
  }catch{finish(s,'录音中断，请重试。'+fallback,true)}
 }
 async function start(id){
  if(current?.id===id)return
  stop()
  if(!Coach.ready())return Coach.settings()
  const field=document.getElementById(id),panel=document.getElementById('record-'+id)
  if(!field||!panel?.open||field.disabled||field.readOnly||document.hidden)return
  const s={id,field,panel,parts:[]}
  current=s
  const error=unavailable()
  if(error)return finish(s,error+fallback,true)
  if(field.maxLength>=0&&field.value.length>=field.maxLength)return finish(s,'已到字数上限，请先删减文字。',true)
  stage(s,'requesting','请允许浏览器使用麦克风。')
  s.timer=setTimeout(()=>finish(s,'麦克风启动超时。'+fallback,true),30000)
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(!live(s)){releaseTracks(stream);return}
   clearTimeout(s.timer)
   s.stream=stream
   const rec=s.rec=new window.MediaRecorder(stream)
   rec.ondataavailable=e=>{if(s===current&&e.data?.size)s.parts.push(e.data)}
   rec.onerror=()=>finish(s,'设备录音失败，请检查麦克风。'+fallback,true)
   rec.onstop=()=>convert(s)
   rec.start()
   const started=Date.now()
   stage(s,'recording','录音中，请说话。')
   function tick(){
    if(!live(s)||s.phase!=='recording')return
    const elapsed=Math.max(0,Math.min(seconds,Math.floor((Date.now()-started)/1000)))
    panel.querySelector('.record-time').textContent=elapsed+' / '+seconds+' 秒'
   }
   s.tick=setInterval(tick,1000)
   s.timer=setTimeout(()=>endRecording(s),seconds*1000)
   tick()
  }catch(e){
   const denied=['NotAllowedError','SecurityError'].includes(e?.name)
   finish(s,(denied?'未获得麦克风权限，请检查浏览器和系统权限。':'无法启动录音，请检查麦克风。')+fallback,true)
  }
 }
 async function upload(s){
  if(!live(s)||s.phase!=='ready')return
  const field=s.field
  if(field.maxLength>=0&&field.value.length>=field.maxLength)return stage(s,'ready','已到字数上限，删减后再上传。',true)
  stage(s,'uploading','已提交转写，请稍候…')
  s.controller=new AbortController()
  let text
  try{
   text=(await Coach.transcribe(s.audio,s.controller.signal)).trim()
  }catch(e){
   if(!live(s))return
   s.controller=null
   stage(s,'ready',(e?.message||'转写失败。')+' 再次上传可能重新计费。',true)
   return
  }
  if(!live(s))return
  s.controller=null
  if(!text)return finish(s,'未识别到文字，请重新录音。'+fallback,true)
  // Preserve any edits the user made while the request was in flight.
  const value=field.value+text
  const clipped=field.maxLength>=0&&value.length>field.maxLength
  field.value=clipped?value.slice(0,field.maxLength).replace(/[\uD800-\uDBFF]$/,''):value
  field.scrollTop=field.scrollHeight
  finish(s,clipped?'已达字数上限，末尾内容未能全部写入。':'已追加转写文字，可继续编辑。',clipped)
  field.dispatchEvent(new Event('input',{bubbles:true}))
 }
 function command(op,id){
  if(op==='recordStart')return start(id)
  if(!current||current.id!==id)return
  if(op==='recordDiscard')return stop()
  if(op==='recordStop')return endRecording(current)
  if(op==='recordUpload')return upload(current)
 }
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 document.addEventListener('toggle',e=>{
  if(current&&!e.target.open&&e.target.contains(current.panel))stop()
 },true)
 return {markup,command,stop,active:()=>!!current}
})()
