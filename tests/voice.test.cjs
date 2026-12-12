// Isolated UI and recognition doubles only. No real microphone, network or user data.
const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {readFileSync}=require('node:fs')
const source=readFileSync(require.resolve('../src/voice.js'),'utf8')

function setup({api='SpeechRecognition',secure=true,startError}={}){
 const window=new EventTarget(),document=new EventTarget()
 window.isSecureContext=secure
 const calls=[],writes=[],fields={},bars={},elements={},timers=new Map()
 let serial=0
 const setTimeout=(fn,delay)=>{timers.set(++serial,{fn,delay});return serial}
 const clearTimeout=id=>timers.delete(id)
 function tick(delay){
  for(const [id,t] of timers)if(t.delay<=delay){timers.delete(id);t.fn()}
 }
 document.getElementById=id=>elements[id]
 document.hidden=false
 for(const id of ['draft','followDraft']){
  const field=elements[id]=fields[id]=Object.assign(new EventTarget(),{
   id,value:'原文',maxLength:10000,isConnected:true,readOnly:false
  })
  field.addEventListener('input',e=>writes.push([id,field.value,e.bubbles]))
  const actions={contains:()=>false},message={}
  bars[id]=elements['voice-'+id]={
   actions,message,dataset:{},querySelector:selector=>selector==='.voice-actions'?actions:message
  }
 }
 if(api)window[api]=class FakeRecognition{
  constructor(){calls.push(this)}
  start(){
   if(startError)throw startError
   this.started=true
  }
  stop(){this.stopping=true}
  abort(){this.aborted=true;this.onend?.()}
  emit(final,interim=''){
   const result=(transcript,isFinal)=>Object.assign([{transcript}],{isFinal})
   const results=final.map(text=>result(text,true))
   if(interim)results.push(result(interim,false))
   this.onresult({results,resultIndex:Math.max(results.length-1,0)})
  }
 }
 const voice=vm.runInNewContext(source+'\nVoice',{
  window,document,Event,setTimeout,clearTimeout,ico:()=>'',esc:String,
  act:(id,label,cls,title,disabled)=>`<button data-do="${id}" ${disabled?'disabled':''}>${label}</button>`
 })
 const start=(id='draft')=>{voice.command('voiceStart',id);return calls.at(-1)}
 const msg=(id='draft')=>bars[id].message.textContent
 return {voice,calls,writes,fields,bars,window,document,start,tick,msg}
}

test('permission is opt-in, with disclosure before starting and a mobile or typing fallback',()=>{
 for(const opts of [{},{api:null},{secure:false}]){
  const {voice,calls,start}=setup(opts)
  const html=voice.markup('draft')
  assert.match(html,/voiceStart:draft/)
  assert.equal(calls.length,0)
  if(opts.api===null||opts.secure===false){
   assert.match(html,/disabled/)
   assert.match(html,/打字.*手机.*Win\+H/)
   start()
   assert.equal(calls.length,0)
  }else{
   assert.match(html,/联网识别.*不保存录音.*不会自动.*AI/)
  }
 }
})

test('continuous Mandarin uses revised interim results, accepts a late final, then unlocks editing',()=>{
 const {voice,calls,writes,fields,start,msg,bars}=setup({api:'webkitSpeechRecognition'})
 const rec=start()
 assert.equal(rec.started,true)
 assert.equal(rec.lang,'zh-CN')
 assert.equal(rec.continuous,true)
 assert.equal(rec.interimResults,true)
 assert.equal(voice.active(),true)
 assert.equal(fields.draft.readOnly,true)
 assert.match(bars.draft.actions.innerHTML,/voiceStop:draft.*voiceCancel:draft/)
 start()
 assert.equal(calls.length,1)
 rec.onstart()
 assert.match(msg(),/正在听写/)
 rec.emit([],'进城')
 rec.emit(['进程'],'切换')
 rec.emit(['进程'],'切换')
 assert.deepEqual(writes,[['draft','原文进城',true],['draft','原文进程切换',true]])
 voice.command('voiceStop','draft')
 assert.equal(rec.stopping,true)
 rec.emit(['进程','切换。'])
 rec.onend()
 assert.equal(fields.draft.value,'原文进程切换。')
 assert.equal(fields.draft.readOnly,false)
 assert.equal(voice.active(),false)
 fields.draft.value='编辑过的草稿'
 rec.emit(['迟到的文字'])
 assert.equal(fields.draft.value,'编辑过的草稿')
})

test('cancel rolls back only this round via input, even during finalization',()=>{
 const {voice,start,writes,fields}=setup()
 const r=start('followDraft')
 r.onstart()
 r.emit(['本次追问'])
 voice.command('voiceCancel','draft')
 assert.equal(voice.active(),true)
 voice.command('voiceStop','followDraft')
 voice.command('voiceCancel','followDraft')
 assert.equal(r.aborted,true)
 assert.equal(fields.followDraft.readOnly,false)
 assert.deepEqual(writes,[['followDraft','原文本次追问',true],['followDraft','原文',true]])
 r.emit(['错误转写'])
 assert.equal(fields.followDraft.value,'原文')
})

test('switching fields or leaving the page retains the latest text and discards stale callbacks',()=>{
 const {voice,start,fields,writes,document,window}=setup()
 const r=start()
 r.emit([],'上次')
 const follow=start('followDraft')
 assert.equal(r.aborted,true)
 r.onerror({error:'network'})
 r.onend()
 r.emit(['串题'])
 assert.equal(voice.active(),true)
 follow.emit(['追问'])
 voice.stop()
 voice.stop()
 follow.emit(['串题'])
 assert.deepEqual(writes,[['draft','原文上次',true],['followDraft','原文追问',true]])
 assert.equal(fields.followDraft.readOnly,false)
 start()
 document.hidden=true
 document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(voice.active(),false)
 document.hidden=false
 start()
 window.dispatchEvent(new Event('pagehide'))
 assert.equal(voice.active(),false)
})

test('denied permission, network, missing device and silence have actionable fallbacks',()=>{
 for(const code of ['not-allowed','service-not-allowed','no-speech','audio-capture','network','aborted','unexpected']){
  const {voice,start,fields,msg}=setup()
  const rec=start()
  rec.onerror({error:code})
  rec.onend()
  assert.equal(voice.active(),false)
  assert.equal(fields.draft.readOnly,false)
  assert.match(msg(),/打字.*Win\+H/)
  if(code==='not-allowed')assert.match(msg(),/权限/)
 }
 const {start,msg,voice}=setup({startError:{name:'NotAllowedError'}})
 start()
 assert.equal(voice.active(),false)
 assert.match(msg(),/麦克风权限/)
})

test('bounded waits for a hanging recognizer, and no automatic restart on mobile end',()=>{
 const {start,tick,msg,voice,fields,calls}=setup()
 start()
 tick(30000)
 assert.equal(voice.active(),false)
 assert.match(msg(),/超时/)
 const r=start()
 r.onstart()
 tick(30000)
 assert.equal(voice.active(),true)
 r.emit([],'保留')
 voice.command('voiceStop','draft')
 tick(1500)
 assert.equal(voice.active(),false)
 assert.equal(fields.draft.value,'原文保留')
 const next=start()
 next.emit(['继续'])
 next.onend()
 assert.equal(voice.active(),false)
 assert.equal(calls.length,3)
 assert.equal(fields.draft.value,'原文保留继续')
})

test('text limit cannot split a surrogate pair and never overwrites an already-full draft',()=>{
 const {fields,start,voice,msg,calls}=setup()
 fields.draft.maxLength=4
 start().emit(['字😀尾'])
 assert.equal(fields.draft.value,'原文字')
 assert.equal(voice.active(),false)
 assert.match(msg(),/上限/)
 fields.draft.value='已经满了'
 start()
 assert.equal(calls.length,1)
 assert.equal(fields.draft.value,'已经满了')
})
