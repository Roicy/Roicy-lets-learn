// No user profile, real microphone or external network is used.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {randomUUID}=require('node:crypto')
const {resolve}=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createServer}=require('../tools/serve.cjs')
const fake='sk-'+randomUUID()
const review={score:76,strength:'准确区分了资源归属与执行单位。',gap:'没有提及地址空间与线程私有的栈。',advice:'从隔离、共享和调度三个角度展开。',sample:'进程是资源隔离单位，同一进程中的线程共享地址空间。',question:'同一进程的两个线程会共享栈吗？为什么？'}
const explain={summary:'先看资源归属，再看谁在执行。',detail:'两个进程有不同的地址空间。',example:'用同一间办公室里的两个员工来理解。',tip:'<img src=x onerror=alert(1)>只作文本'}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:920}})
 const errors=[],payloads=[],requests=[]
 let nextFailure=false,delay=false,asr=0
 page.setDefaultTimeout(5500)
 page.on('pageerror',e=>errors.push(e.message))
 const el=sel=>page.locator(sel)
 const btn=op=>el('[data-do="'+op+'"]:visible').last()
 const click=op=>btn(op).click()
 const visible=sel=>el(sel).waitFor({state:'visible'})
 const snap=async name=>{if(process.env.SCREENSHOTS)await page.screenshot({path:'tests/'+name+'.png',fullPage:true})}
 const width=async w=>{
  await page.setViewportSize({width:w,height:850})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),'viewport '+w)
 }
 await page.addInitScript(()=>{
  window.SpeechRecognition=class{
   start(){window.testRec=this;this.onstart()}
   abort(){}
   stop(){this.onend()}
  }
  // A synthetic tone exercises the native MediaRecorder and OfflineAudioContext.
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
   const ctx=new AudioContext(),osc=ctx.createOscillator(),dst=ctx.createMediaStreamDestination()
   await ctx.resume();osc.connect(dst);osc.start()
   window.testStream=dst.stream
   return dst.stream
  }}})
  Object.defineProperty(window,'speechSynthesis',{value:{
   getVoices:()=>[{lang:'zh-CN',localService:true}],
   speak:v=>{window.spoken=v.text},cancel:()=>window.spoken=''
  }})
  window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
 })
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.protocol==='file:')return route.continue()
  if(url.origin!=='https://api.deepseek.com'){errors.push('Unexpected origin '+url.origin);return route.abort()}
  requests.push(url.pathname)
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST, GET'}
  const reply=(body,status=200)=>route.fulfill({headers,status,json:body})
  if(req.method()==='OPTIONS')return route.fulfill({headers,status:204})
  if(req.headers().authorization!=='Bearer '+fake)return reply({error:'not accepted'},401)
  if(url.pathname==='/models')return reply({data:[{id:'deepseek-flash'}]})
  if(url.pathname==='/v1/tools/asr'){
   const buf=req.postDataBuffer()
   assert.ok(buf.includes('RIFF')&&buf.includes('WAVE'))
   asr++
   return reply({text:'本地合成语音转写'})
  }
  const body=req.postDataJSON()
  const data=JSON.parse(body.messages[1].content)
  payloads.push(data)
  if(nextFailure){nextFailure=false;return reply({error:fake},429)}
  if(delay)await new Promise(r=>setTimeout(r,800))
  const out=data.followDraft?{...review,score:90,question:''}:data.draft?review:explain
  return reply({choices:[{message:{content:JSON.stringify(out)}}]})
 })
 await page.goto(pathToFileURL(resolve('index.html')).href)
 await click('settings');await el('#target').fill('8');await click('aiSetup')
 await visible('#coach-remember:enabled')
 assert.ok(await el('#coach-remember').isChecked())
 await el('#coach-remember').uncheck()
 await click('aiConnect')
 assert.match(await el('.setup-msg').innerText(),/完整/)
 assert.equal(requests.length,0)
 await width(350)
 await el('#coach-key').fill(fake)
 await click('aiConnect');await visible('.setup-msg.ok')
 assert.equal(await el('.provider .state-pill').innerText(),'已连接 · 仅本次')
 assert.equal(await el('#coach-key').inputValue(),'')
 await click('close')
 await visible('#target')
 assert.equal(await el('#target').inputValue(),'8')
 await click('close')
 await width(1280);await click('aiInterview')
 await el('#interview-deck').selectOption('os')
 await el('#interview-count').selectOption('1')
 await page.evaluate(()=>{Math.random=()=>.9999})
 await click('aiBegin')
 await visible('#talk-time')
 await click('aiRead')
 assert.match(await page.evaluate(()=>window.spoken),/进程/)
 await click('voiceStart:draft')
 assert.equal(await page.evaluate(()=>window.spoken),'')
 const say=text=>page.evaluate(t=>window.testRec.onresult({results:[[{transcript:t}]]}),text)
 await say('进程是资源');await say('进程是资源隔离的单位，线程执行。')
 await click('voiceStop:draft')
 assert.equal(await el('#draft').inputValue(),'进程是资源隔离的单位，线程执行。')
 assert.equal(payloads.length,0)
 await el('#draft').fill('进程是资源隔离的单位，线程是调度的单位。')
 for(const w of [320,390,820,1280])await width(w)
 await snap('interview')
 nextFailure=true
 await click('aiReview:os-1')
 await visible('.coach-error')
 assert.match(await el('.coach-error').innerText(),/频繁/)
 assert.ok(!(await el('body').innerText()).includes(fake))
 assert.ok(await el('#draft').isEditable())
 await el('#draft').press('Control+Enter')
 await visible('#review-panel')
 assert.equal(payloads[1].draft,'进程是资源隔离的单位，线程是调度的单位。')
 assert.equal(await el('.ai-grade strong').innerText(),'76')
 await click('aiNote:review')
 await width(390);await snap('follow-mobile')
 await click('voiceStart:followDraft');await say('各有自己的栈')
 await click('voiceStop:followDraft')
 await click('aiFollow:os-1');await visible('.follow .evaluation')
 assert.equal(payloads[2].followQuestion,review.question)
 assert.equal(payloads[2].followDraft,'各有自己的栈')
 await el('.reference>summary').click()
 await el('.ask').fill('举个例子');await el('.ask').press('Enter')
 await visible('.explain-result')
 assert.equal(payloads[3].ask,'举个例子')
 assert.ok(!payloads[3].draft&&!payloads[3].notes)
 assert.equal(await el('.explain-result img').count(),0)
 await width(320);await width(1280)
 await snap('review')
 await click('score:2');await visible('.recap')
 assert.match(await el('.recap').innerText(),/76/)
 const saved=await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))
 assert.ok(!saved.includes(fake))
 assert.ok(saved.includes(review.advice))
 assert.ok(!saved.includes('各有自己的栈'))
 await click('settings')
 const downloading=page.waitForEvent('download');await click('export')
 assert.ok(!fs.readFileSync(await (await downloading).path(),'utf8').includes(fake))
 await click('close');await click('back')
 await click('daily')
 await el('#record-draft summary').click();await click('recordStart:draft')
 await btn('recordStop:draft').waitFor()
 await page.waitForTimeout(650)
 await click('recordStop:draft')
 await btn('recordUpload:draft').waitFor()
 assert.equal(asr,0)
 assert.equal(await page.evaluate(()=>window.testStream.active),false)
 await click('recordUpload:draft')
 await page.waitForFunction(()=>document.querySelector('#draft').value.includes('合成语音'))
 assert.equal(asr,1)
 delay=true
 await el('#draft').press('Control+Enter');await visible('.waiting')
 await click('exit')
 await page.waitForTimeout(900)
 await click('daily')
 assert.equal(await el('#review-panel').count(),0)
 assert.ok(await el('#draft').isEditable())
 delay=false
 await click('reveal')
 await el('.late-submit button').click()
 await visible('#review-panel')
 assert.equal(payloads.at(-1).draft,'本地合成语音转写')
 await page.reload();await click('settings');await click('aiSetup')
 await visible('#coach-remember:enabled')
 assert.equal(await el('.provider .state-pill').innerText(),'未连接')
 assert.equal(await el('#coach-key').inputValue(),'')
 await click('close');await visible('#target');await click('close')
 await click('deck:os');await click('detail:os-1')
 await el('.peek>summary').click()
 await el('.ask').fill('用图书馆打比方可以吗')
 await click('aiExplain:os-1');await visible('#coach-key')
 await click('close');await visible('.ask')
 assert.equal(await el('.ask').inputValue(),'用图书馆打比方可以吗')
 await click('close');await click('nav:home')
 await click('daily');await visible('#review-panel')
 await click('score:2');await click('voiceStart:draft')
 await page.evaluate(()=>window.testRec.onerror({error:'not-allowed'}))
 assert.match(await el('.voice-message').innerText(),/权限/)
 await click('reveal');await click('score:1')
 assert.deepEqual(errors,[])
 console.log('PASS: direct API mock, key lifetime and export, interview and follow-up, dictation, local TTS, synthetic WAV upload, late cancellation, fallback and mobile layout')
 const calls=[]
 const server=createServer(fake,async(url,options)=>{
  assert.equal(new URL(url).hostname,'api.deepseek.com')
  assert.ok(options.headers.Authorization.endsWith(fake))
  if(url.endsWith('/models'))return Response.json({data:[{id:'deepseek-flash'}]})
  calls.push(JSON.parse(JSON.parse(options.body).messages[1].content))
  return Response.json({choices:[{message:{content:JSON.stringify(explain)}}]})
 })
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const host='http://127.0.0.1:'+server.address().port
  const local=await browser.newPage({serviceWorkers:'block'})
  local.setDefaultTimeout(4500)
  local.on('pageerror',e=>errors.push(e.message))
  await local.route('**/*',route=>{
   if(new URL(route.request().url()).origin!==host){errors.push('unexpected remote request');return route.abort()}
   return route.continue()
  })
  await local.goto(host)
  const press=action=>local.locator('[data-do="'+action+'"]:visible').last().click()
  await press('settings');await press('aiSetup')
  await local.locator('dialog .rules summary').click()
  await press('aiBridge')
  await local.locator('.setup-msg.ok').waitFor()
  await press('close');await local.locator('#target').waitFor();await press('close')
  await press('deck:apt');await press('detail:apt-1');await press('one:apt-1')
  await press('pick:0');await press('aiExplain:apt-1')
  await local.locator('.explain-result').waitFor()
  assert.equal(calls.length,1)
  assert.equal(calls[0].selection,require('../bank/public.json')[0].choices[0])
  assert.ok(!(await local.content()).includes(fake))
  assert.deepEqual(errors,[])
  console.log('PASS: local bridge, multiple-choice feedback and secret isolation')
 }finally{server.close()}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
