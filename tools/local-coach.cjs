'use strict'
const makeClient=require('./deepseek.cjs')
const tutor=require('./tutor.cjs')
const cards=new Map(['base','advanced','hot','public'].flatMap(name=>require('../bank/'+name+'.json')).map(c=>[c.id,c]))

// Only used by the opt-in loopback server. No generic URLs or arbitrary prompts.
module.exports=function localCoach(token,transport){
 const client=makeClient(tutor,transport)
 let inFlight=0
 return async function handle(req,res){
  const reply=(status,value)=>{
   if(!res.destroyed&&!res.writableEnded){
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(JSON.stringify(value))
   }
  }
  const host='127.0.0.1:'+req.socket.localPort
  if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||
     req.headers['x-zhizhan']!=='1'||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'){
   return reply(403,{code:'BAD_INPUT'})
  }
  if(!client.validKey(token))return reply(503,{code:'NO_KEY'})
  if(inFlight>=2)return reply(429,{code:'LIMIT'})
  const aborter=new AbortController()
  res.once('close',()=>aborter.abort())
  inFlight++
  try{
   const audio=req.headers['content-type']==='audio/wav'
   if(!audio&&req.headers['content-type']!=='application/json')return reply(415,{code:'BAD_INPUT'})
   let size=0,chunks=[]
   for await(const chunk of req){
    size+=chunk.length
    if(size>(audio?4000000:80000))return reply(413,{code:'BAD_INPUT'})
    chunks.push(chunk)
   }
   const buf=Buffer.concat(chunks)
   let mode,data
   if(audio){
    if(buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WAVE')return reply(400,{code:'AUDIO'})
    mode='transcribe'
    data={blob:new Blob([buf],{type:'audio/wav'})}
   }else{
    let input
    try{input=JSON.parse(buf.toString())}catch{return reply(400,{code:'BAD_INPUT'})}
    mode=input?.mode
    if(!['test','review','explain','follow'].includes(mode))return reply(400,{code:'BAD_INPUT'})
    data={card:cards.get(input.id),draft:input.draft,ask:input.ask,followQuestion:input.followQuestion,followDraft:input.followDraft,selection:input.selection}
   }
   reply(200,await client.run(token,mode,data,aborter.signal))
  }catch(err){
   reply(502,{code:client.fail(err?.code).code})
  }finally{inFlight--}
 }
}
