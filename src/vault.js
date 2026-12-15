// Credentials never enter the learning store or backups. The browser key and
// ciphertext share an origin. This protects against plaintext storage, not
// scripts with permission to run as the app or access to an unlocked device.
const Vault=(()=>{
 const native='ZhizhanVault' in window
 const store='credentials',slot='deepseek'
 function open(){
  return new Promise((resolve,reject)=>{
   const req=window.indexedDB.open('zhizhan-vault',1)
   let stopped=false
   const fail=()=>{stopped=true;clearTimeout(timer);reject(new Error('VAULT_OPEN'))}
   const timer=setTimeout(fail,5000)
   req.onblocked=req.onerror=fail
   req.onupgradeneeded=()=>{
    if(stopped){req.transaction.abort();return}
    req.result.createObjectStore(store)
   }
   req.onsuccess=()=>{
    clearTimeout(timer)
    if(stopped)req.result.close()
    else resolve(req.result)
   }
  })
 }
 async function transaction(mode,run){
  const db=await open()
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction(store,mode)
    tx.onabort=()=>reject(new Error('VAULT_ABORT'))
    const request=run(tx.objectStore(store))
    // A successful request can still be rolled back before commit.
    tx.oncomplete=()=>resolve(request.result)
   })
  }finally{db.close()}
 }
 async function browser(op,value){
  if(op==='clear'){
   await transaction('readwrite',s=>s.delete(slot))
   return true
  }
  const crypto=window.crypto
  if(!crypto?.subtle)throw new Error('VAULT_CRYPTO')
  if(op==='read'){
   const entry=await transaction('readonly',s=>s.get(slot))
   if(entry===undefined)return ''
   const {key,iv,ciphertext}=entry
   if(key.extractable!==false||key.algorithm.name!=='AES-GCM'||iv.byteLength!==12)throw new Error('VAULT_FORMAT')
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,ciphertext)
   return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  }
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(value))
  // One atomic replacement. Never erase the old entry before verifying its successor.
  await transaction('readwrite',s=>s.put({key,iv,ciphertext},slot))
  return true
 }
 // Serialize a pending commit with a page restored from the back-forward cache.
 let last=Promise.resolve()
 function run(op,value){
  const result=last.then(async()=>{
   if(op==='write'&&!DeepSeek.validKey(value))throw new Error('VAULT_FORMAT')
   let out
   if(native){
    const bridge=window.ZhizhanVault
    out=op==='read'?bridge.read():op==='write'?bridge.write(value):bridge.clear()
   }else out=await browser(op,value)
   if(op==='read'?out!==''&&!DeepSeek.validKey(out):out!==true)throw new Error('VAULT_FAILED')
   return out
  })
  last=result.then(()=>{},()=>{})
  return result
 }
 return {native,read:()=>run('read'),write:value=>run('write',value),clear:()=>run('clear')}
})()
