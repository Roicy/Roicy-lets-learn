// All audio is synthetic. The fake coach records calls in memory and never sends requests.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {readFileSync}=require('node:fs')
const source=readFileSync(require.resolve('../src/record.js'),'utf8')
const nextTask=()=>new Promise(resolve=>setImmediate(resolve))
function audio(channels=[[-1.1,0.5,1.2,1],[-1.1,0.5,1.2,-1]]){
 return {length:channels[0].length,sampleRate:16000,numberOfChannels:channels.length,getChannelData:i=>channels[i]}
}
function setup(options={}){
 const window=new EventTarget(),document=new EventTarget()
 const fields={},panels={},elements={},timers=new Map(),writes=[]
 const mic=[],requests=[],instances=[],decoders=[],settings=[]
 let serial=0
 function startTimer(fn,delay){
  timers.set(++serial,{fn,delay})
  return serial
 }
 const clear=id=>timers.delete(id)
 function tick(delay){
  for(const [id,t] of timers)if(t.delay===delay){clear(id);t.fn()}
 }
 for(const id of ['draft','followDraft']){
  const field=elements[id]=fields[id]=Object.assign(new EventTarget(),{
   id,value:'原文',maxLength:10000,isConnected:true
  })
  field.addEventListener('input',e=>writes.push([id,field.value,e.bubbles]))
  const parts={'.record-actions':{contains:()=>false},'.record-state':{},'.record-time':{}}
  panels[id]=elements['record-'+id]={
   open:true,isConnected:true,dataset:{},closest:()=>null,querySelector:key=>parts[key]
  }
 }
 document.getElementById=id=>elements[id]
 document.hidden=false
 const navigator={mediaDevices:{
  getUserMedia(opts){
   const track={stopped:0,stop(){this.stopped++}}
   const stream={getTracks:()=>[track]}
   mic.push({opts,track,stream})
   return options.getStream?options.getStream(stream):Promise.resolve(stream)
  }
 }}
 window.MediaRecorder=class FakeMediaRecorder{
  constructor(stream){
   if(options.creationFails)throw Error('No codec')
   this.stream=stream
   this.mimeType='audio/example'
   this.state='inactive'
   instances.push(this)
  }
  start(){this.state='recording'}
  stop(){
   this.state='inactive'
   queueMicrotask(()=>{
    this.ondataavailable?.({data:new Blob([Uint8Array.of(5,4)])})
    this.ondataavailable?.({data:new Blob([Uint8Array.of(3,2)])})
    this.onstop?.()
   })
  }
 }
 window.OfflineAudioContext=class FakeOfflineAudioContext{
  constructor(channels,frames,rate){decoders.push({channels,frames,rate})}
  async decodeAudioData(data){
   decoders.at(-1).data=[...new Uint8Array(data)]
   return options.decode?options.decode():audio()
  }
 }
 const Coach={
  ready:()=>options.ready!==false,
  settings(){settings.push(true)},
  transcribe(blob,signal){
   requests.push({blob,signal})
   return options.transcribe?options.transcribe():Promise.resolve('  转写结果  ')
  }
 }
 const recorder=vm.runInNewContext(source+'\nRecorder',{
  window,document,navigator,Coach,Blob,Event,AbortController,
  setTimeout:startTimer,clearTimeout:clear,setInterval:startTimer,clearInterval:clear,
  ico:()=>'',esc:String,act:(id,text)=>`<button data-do="${id}">${text}</button>`
 })
 const command=(action,id='draft')=>recorder.command('record'+action,id)
 const status=(id='draft')=>panels[id].querySelector('.record-state').textContent
 const actions=(id='draft')=>panels[id].querySelector('.record-actions').innerHTML
 async function ready(id='draft'){
  await command('Start',id)
  command('Stop',id)
  await nextTask()
 }
 return {recorder,panels,fields,document,window,mic,instances,decoders,requests,settings,writes,tick,command,status,actions,ready}
}

test('collapsed disclosure, missing setup and unsupported browsers never request a microphone',async()=>{
 const app=setup({ready:false})
 const html=app.recorder.markup('draft')
 assert.match(html,/备用语音转写/)
 assert.doesNotMatch(html,/<details[^>]* open/)
 assert.match(html,/点击上传转写才会把录音发给 DeepSeek，可能计费/)
 assert.match(html,/recordStart:draft/)
 assert.doesNotMatch(html,/recordUpload/)
 assert.equal(app.mic.length,0)
 await app.command('Start')
 assert.equal(app.settings.length,1)
 assert.equal(app.mic.length,0)
 const other=setup()
 delete other.window.MediaRecorder
 assert.match(other.recorder.markup('draft'),/不支持.*打字/)
 await other.command('Start')
 assert.equal(other.mic.length,0)
})

test('stopping releases microphone immediately, upload is manual and WAV header and samples are correct',async()=>{
 const a=setup()
 await a.command('Start')
 assert.equal(a.mic.length,1)
 assert.equal(a.mic[0].opts.audio,true)
 assert.equal(a.mic[0].opts.video,false)
 assert.equal(a.recorder.active(),true)
 assert.match(a.actions(),/recordStop:draft/)
 await a.command('Upload')
 assert.equal(a.requests.length,0)
 a.command('Stop')
 assert.equal(a.mic[0].track.stopped,1)
 await nextTask()
 assert.deepEqual(a.decoders,[{channels:1,frames:1,rate:16000,data:[5,4,3,2]}])
 assert.equal(a.requests.length,0)
 assert.equal(a.recorder.active(),true)
 assert.match(a.actions(),/recordUpload:draft.*recordDiscard:draft/)
 assert.match(a.status(),/尚未上传/)
 await a.command('Upload')
 assert.equal(a.requests.length,1)
 const {blob,signal}=a.requests[0]
 assert.equal(blob.type,'audio/wav')
 assert.equal(signal.aborted,false)
 const b=Buffer.from(await blob.arrayBuffer())
 assert.equal(b.length,44+2*4)
 assert.equal(b.toString('ascii',0,4),'RIFF')
 assert.equal(b.readUInt32LE(4),b.length-8)
 assert.equal(b.toString('ascii',8,16),'WAVEfmt ')
 assert.equal(b.readUInt32LE(16),16)
 assert.equal(b.readUInt16LE(20),1)
 assert.equal(b.readUInt16LE(22),1)
 assert.equal(b.readUInt32LE(24),16000)
 assert.equal(b.readUInt32LE(28),32000)
 assert.equal(b.readUInt16LE(32),2)
 assert.equal(b.readUInt16LE(34),16)
 assert.equal(b.toString('ascii',36,40),'data')
 assert.equal(b.readUInt32LE(40),8)
 assert.deepEqual([0,1,2,3].map(i=>b.readInt16LE(44+i*2)),[-32768,16384,32767,0])
 assert.deepEqual(a.writes,[['draft','原文转写结果',true]])
 assert.equal(a.recorder.active(),false)
})

test('110 second timer and hard sample cap apply independently, neither triggers upload',async()=>{
 const a=setup({decode:()=>audio([new Float32Array(16000*112)])})
 await a.command('Start')
 a.tick(110000)
 await nextTask()
 assert.equal(a.mic[0].track.stopped,1)
 assert.equal(a.requests.length,0)
 assert.match(a.status(),/110 秒/)
 await a.command('Upload')
 assert.equal(a.requests[0].blob.size,44+16000*110*2)
})

test('discarding while recording or after local processing sends nothing and preserves the draft',async()=>{
 const a=setup()
 await a.command('Start')
 a.command('Discard')
 await nextTask()
 assert.equal(a.mic[0].track.stopped,1)
 assert.equal(a.decoders.length,0)
 await a.ready()
 a.command('Discard')
 await a.command('Upload')
 assert.equal(a.requests.length,0)
 assert.deepEqual(a.writes,[])
 assert.equal(a.fields.draft.value,'原文')
 assert.equal(a.recorder.active(),false)
})

test('late permission and late decode after navigation are ignored and tracks are stopped',async()=>{
 let allow,decode
 const a=setup({getStream:stream=>new Promise(resolve=>{allow=()=>resolve(stream)})})
 const pending=a.command('Start')
 assert.equal(a.recorder.active(),true)
 a.recorder.stop()
 allow()
 await pending
 assert.equal(a.instances.length,0)
 assert.equal(a.mic[0].track.stopped,1)
 const b=setup({decode:()=>new Promise(resolve=>{decode=resolve})})
 await b.ready()
 b.document.hidden=true
 b.document.dispatchEvent(new Event('visibilitychange'))
 decode(audio())
 await nextTask()
 assert.equal(b.recorder.active(),false)
 assert.equal(b.requests.length,0)
 assert.doesNotMatch(b.actions(),/recordUpload/)
})

test('duplicate clicks cannot upload twice and closing, navigation or hiding aborts an in-flight upload',async()=>{
 for(const close of [
  a=>a.command('Discard'),a=>a.recorder.stop(),
  a=>a.window.dispatchEvent(new Event('pagehide')),
  a=>{a.document.hidden=true;a.document.dispatchEvent(new Event('visibilitychange'))},
  a=>{
   a.panels.draft.open=false
   a.document.open=false
   a.document.contains=target=>target===a.panels.draft
   a.document.dispatchEvent(new Event('toggle'))
  }
 ]){
  let send
  const a=setup({transcribe:()=>new Promise(resolve=>{send=resolve})})
  await a.ready()
  const upload=a.command('Upload')
  await a.command('Upload')
  assert.equal(a.recorder.active(),true)
  assert.equal(a.requests.length,1)
  close(a)
  assert.equal(a.requests[0].signal.aborted,true)
  send('上一题')
  await upload
  assert.deepEqual(a.writes,[])
  assert.equal(a.recorder.active(),false)
 }
})

test('upload retry needs another click, appends to current follow-up value and respects maxlength',async()=>{
 let retry=false,complete
 const a=setup({transcribe:()=>retry?new Promise(resolve=>{complete=resolve}):Promise.reject(Error('服务繁忙。'))})
 await a.ready('followDraft')
 await a.command('Upload','followDraft')
 assert.match(a.status('followDraft'),/服务繁忙.*计费/)
 assert.equal(a.requests.length,1)
 retry=true
 const pending=a.command('Upload','followDraft')
 a.fields.followDraft.value='已改'
 a.fields.followDraft.maxLength=4
 complete('好😀')
 await pending
 assert.deepEqual(a.writes,[['followDraft','已改好',true]])
 assert.equal(a.fields.draft.value,'原文')
 assert.match(a.status('followDraft'),/上限/)
})

test('permission, setup, decode and device errors clean up without uploads',async()=>{
 for(const opts of [
  {getStream:()=>Promise.reject({name:'NotAllowedError'})},
  {creationFails:true},
  {decode:()=>Promise.reject(Error('bad audio'))},
  {deviceError:true}
 ]){
  const a=setup(opts)
  if(opts.deviceError){
   await a.command('Start')
   a.instances[0].onerror()
  }else await a.ready()
  assert.equal(a.recorder.active(),false)
  assert.match(a.status(),/打字/)
  if(!opts.getStream)assert.equal(a.mic[0].track.stopped,1)
  assert.equal(a.requests.length,0)
 }
})
