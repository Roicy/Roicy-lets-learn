const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const makeClient=require('../tools/deepseek.cjs')
const tutor=require('../tools/tutor.cjs')
const {createServer}=require('../tools/serve.cjs')
const card=require('../bank/base.json')[0]
const ephemeral='sk-'+randomUUID()
const example={summary:'概括',detail:'细节',example:'举例',tip:'提示'}
const evalResult={score:68,strength:'准确',gap:'举例不够',advice:'补充隔离性',sample:'独立地址空间',question:'有哪些共享资源？'}
const models={data:[{id:'deepseek-flash'}]}
const response=out=>Response.json({choices:[{message:{content:JSON.stringify(out)}}]})
test('DeepSeek 请求固定域名、格式，讲解与评估分开发送，不携带私人字段',async()=>{
 const calls=[]
 const client=makeClient(tutor,async(url,options)=>{
   calls.push({url,options})
   if(url.endsWith('/models'))return Response.json(models)
   if(url.endsWith('/asr'))return Response.json({text:'听写结果'})
   return response(calls.length===2?example:evalResult)
 })
 await client.run(ephemeral,'test')
 await client.run(ephemeral,'explain',{card,draft:'不发送的草稿',ask:'线程怎么调度？',notes:'不发送的笔记'})
 await client.run(ephemeral,'review',{card,draft:'回答',ask:'无关信息',followDraft:'不发送的内容'})
 const transcript=await client.run(ephemeral,'transcribe',{blob:new Blob([new Uint8Array(80)])})
 assert.equal(transcript.text,'听写结果')
 for(const {url,options} of calls){
   assert.equal(new URL(url).origin,'https://api.deepseek.com')
   assert.equal(options.redirect,'error')
   assert.equal(options.credentials,'omit')
   assert.ok(options.headers.Authorization.endsWith(ephemeral))
   assert.ok(!String(options.body).includes(ephemeral))
 }
 assert.equal(calls[0].options.method,'GET')
 assert.equal(calls[0].options.body,undefined)
 const body=JSON.parse(calls[1].options.body)
 assert.equal(body.model,'deepseek-flash')
 assert.deepEqual(body.thinking,{type:'disabled'})
 assert.equal(body.response_format.type,'json_object')
 assert.match(calls[1].options.body,/线程怎么调度/)
 assert.doesNotMatch(calls[1].options.body,/不发送/)
 assert.doesNotMatch(calls[2].options.body,/无关信息|不发送/)
 assert.equal(calls[3].options.body.get('file').name,'voice.wav')
})
test('无效密钥、空答案、过长输入、未授权模式不触发请求',async()=>{
 const client=makeClient(tutor,()=>assert.fail('unexpected transport'))
 for(const input of [['','test'],['replace-me','test'],[ephemeral,'review',{card,draft:'  '}],[ephemeral,'follow',{card,draft:'答'}],[ephemeral,'explain',{card,ask:'问'.repeat(801)}],[ephemeral,'review',{card,draft:ephemeral}],[ephemeral,'other',{card}]]){
  await assert.rejects(client.run(...input),e=>['NO_KEY','BAD_INPUT'].includes(e.code))
 }
})
test('密钥与原始错误不得回显，网络错误、服务端限流和空结果给出可操作提示',async()=>{
 for(const [status,code] of [[401,'INVALID'],[402,'CREDIT'],[429,'LIMIT'],[504,'TIMEOUT'],[503,'BUSY'],[400,'BAD_INPUT'],[200,'FORMAT']]){
   const client=makeClient(tutor,async()=>new Response(ephemeral,{status}))
   await assert.rejects(client.run(ephemeral,'review',{card,draft:'我知道'}),e=>e.code===code&&!String(e).includes(ephemeral))
 }
 const client=makeClient(tutor,async()=>{throw Error(ephemeral)})
 await assert.rejects(client.run(ephemeral,'test'),e=>e.code==='NETWORK'&&!String(e).includes(ephemeral))
 const raw=makeClient(tutor,async()=>response({...example,tip:ephemeral}))
 await assert.rejects(raw.run(ephemeral,'explain',{card}),e=>e.code==='FORMAT'&&!String(e).includes(ephemeral))
})
test('本机代理只接受同源请求，题目由服务器查表，密钥不会返回前端',async t=>{
 let hits=0,question
 const server=createServer(ephemeral,async(url,options)=>{
  hits++
  assert.ok(options.headers.Authorization.endsWith(ephemeral))
  if(url.endsWith('/models'))return Response.json(models)
  if(url.endsWith('/asr'))return Response.json({text:'语音'})
  question=JSON.parse(JSON.parse(options.body).messages[1].content).q
  return response(evalResult)
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const send=(input,extra={})=>fetch(origin+'/api/coach',{method:'POST',headers:{origin,'x-zhizhan':'1','content-type':'application/json',...extra},body:input instanceof Uint8Array?input:JSON.stringify(input)})
 const data={mode:'review',id:card.id,card:{q:'外部内容'},draft:'回答'}
 for(const header of [{origin:'null'},{origin:'https://example.org'},{'x-zhizhan':'0'}])assert.equal((await send(data,header)).status,403)
 assert.equal((await send({...data,id:'none'})).status,502)
 assert.equal((await send({mode:'test',body:'x'.repeat(81000)})).status,413)
 assert.equal(hits,0)
 const verified=await send({mode:'test'})
 assert.deepEqual(await verified.json(),{connected:true})
 const good=await send(data)
 assert.equal(good.headers.get('cache-control'),'no-store')
 assert.deepEqual(await good.json(),evalResult)
 assert.equal(question,card.q)
 const expanded=require('../tools/cards.cjs').find(q=>q.id==='hot-10001')
 assert.deepEqual(await (await send({...data,id:expanded.id})).json(),evalResult)
 assert.equal(question,expanded.q)
 const audio=Buffer.alloc(80);audio.write('RIFF');audio.write('WAVE',8)
 assert.deepEqual(await (await send(audio,{'content-type':'audio/wav'})).json(),{text:'语音'})
 for(const f of ['/.env','/tools/tutor.cjs','/bank/base.json','/library/','/src/deepseek.cjs']){
   assert.equal((await fetch(origin+f)).status,404)
 }
 const html=await (await fetch(origin+'/')).text()
 assert.ok(!html.includes(ephemeral))
 assert.equal(hits,4)
})
