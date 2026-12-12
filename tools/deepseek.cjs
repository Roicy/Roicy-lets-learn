'use strict'

// Shared by the single-file version and the optional loopback service.
// No API keys, raw provider responses or request bodies in errors/logs.
module.exports=function makeClient(tutor,transport=fetch){
 const reasons={
  NO_KEY:'请先连接 DeepSeek API Key。',
  BAD_INPUT:'请检查输入内容和长度，再提交。',
  FORMAT:'AI 返回的内容不完整，请重试。你的回答仍在。',
  NETWORK:'暂时连不上 DeepSeek，请检查网络或代理后重试。',
  LIMIT:'请求过于频繁，请稍后重试。',
  TIMEOUT:'请求等待超时，草稿仍在，可以重试。',
  INVALID:'密钥未通过验证，请检查后重新连接。',
  CREDIT:'账户余额不足，请检查 DeepSeek 账户。',
  BUSY:'服务繁忙，请稍后再试。',
  AUDIO:'请录制一段有效的短语音后再上传。',
  MODEL:'当前密钥无法使用 DeepSeek Flash，请检查模型权限。',
  CANCEL:'操作已取消。'
 }
 function fail(code){
  if(typeof code!=='string'||!Object.hasOwn(reasons,code))code='NETWORK'
  return Object.assign(new Error(reasons[code]),{code})
 }
 const validKey=value=>typeof value==='string'&&/^sk-[a-zA-Z0-9_-]{16,200}$/.test(value)&&!/^sk-(your|placeholder|example|replace|xxx)/i.test(value)
 async function run(token,mode,data={},signal){
  if(!validKey(token))throw fail('NO_KEY')
  const check=mode==='test',asr=mode==='transcribe'
  const base='https://api.deepseek.com/'
  const route=check?'models':asr?'v1/tools/asr':'chat/completions'
  const headers={Authorization:'Bearer '+token}
  const options={method:check?'GET':'POST',headers,redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store'}
  if(asr){
   if(!(data.blob instanceof Blob)||data.blob.size<46||data.blob.size>4000000)throw fail('AUDIO')
   options.body=new FormData()
   options.body.append('file',data.blob,'voice.wav')
  }else if(!check){
   if(!['explain','review','follow'].includes(mode)||!data.card)throw fail('BAD_INPUT')
   const input={}
   for(const [k,max] of Object.entries({draft:10000,ask:800,followDraft:4000,followQuestion:300,selection:1500})){
    const val=data[k]??''
    if(typeof val!=='string'||val.length>max||val.includes(token))throw fail('BAD_INPUT')
    if(val.trim())input[k]=val.trim()
   }
   if(mode!=='explain'&&!input.draft||mode==='follow'&&(!input.followQuestion||!input.followDraft))throw fail('BAD_INPUT')
   headers['Content-Type']='application/json'
   options.body=JSON.stringify({
    model:'deepseek-flash',thinking:{type:'disabled'},stream:false,max_tokens:1800,
    response_format:{type:'json_object'},messages:tutor.messages(mode,data.card,input)
   })
  }
  const controller=new AbortController()
  const cancel=()=>controller.abort()
  if(signal?.aborted)throw fail('CANCEL')
  signal?.addEventListener('abort',cancel,{once:true})
  const timer=setTimeout(cancel,check?14000:50000)
  options.signal=controller.signal
  try{
   const res=await transport(base+route,options)
   if(!res.ok){
    const code=({401:'INVALID',402:'CREDIT',403:'INVALID',408:'TIMEOUT',413:'AUDIO',429:'LIMIT',504:'TIMEOUT'})[res.status]
    throw fail(code||(res.status>=500?'BUSY':asr?'AUDIO':'BAD_INPUT'))
   }
   const obj=await res.json()
   if(check){
    if(!Array.isArray(obj?.data))throw fail('FORMAT')
    if(!obj.data.some(m=>m?.id==='deepseek-flash'))throw fail('MODEL')
    return {connected:true}
   }
   const value=asr?obj?.text:obj?.choices?.[0]?.message?.content
   if(typeof value!=='string'||!value.trim()||value.includes(token))throw fail(asr?'AUDIO':'FORMAT')
   if(asr)return {text:value.trim().slice(0,10000)}
   try{
    const result=tutor.parseResult(mode,value)
    if(Object.values(result).some(v=>typeof v==='string'&&v.includes(token)))throw fail('FORMAT')
    return result
   }catch{throw fail('FORMAT')}
  }catch(error){
   if(signal?.aborted)throw fail('CANCEL')
   if(controller.signal.aborted)throw fail('TIMEOUT')
   if(Object.hasOwn(reasons,error?.code))throw fail(error.code)
   throw fail(error instanceof SyntaxError?'FORMAT':'NETWORK')
  }finally{
   clearTimeout(timer)
   signal?.removeEventListener('abort',cancel)
  }
 }
 return {run,fail,validKey}
}
