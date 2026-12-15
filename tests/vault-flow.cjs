// Run after building the app. Only disposable profiles and random dummy credentials are used.
// No real service is contacted. All API responses below are Playwright route fixtures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {tmpdir}=require('node:os')
const {join,resolve,dirname,basename}=require('node:path')
const {mkdtempSync,realpathSync,rmSync}=require('node:fs')
const {pathToFileURL}=require('node:url')

const entry=pathToFileURL(resolve(__dirname,'..','index.html')).href
const credentials={original:'sk-'+randomUUID(),other:'sk-'+randomUUID(),rejected:'sk-'+randomUUID()}
const secrets=Object.values(credentials)
const saved='已连接 · 本机已保存',temporary='已连接 · 仅本次',offline='未连接'
const answer={summary:'按资源隔离和执行单位区分。',detail:'不同进程拥有各自的虚拟地址空间。',example:'同一进程的多个线程可以共享堆。',tip:'先讲共享，再讲隔离。'}

async function inspect(page,persisted){
 const info=await page.evaluate(async secrets=>{
  const includesKey=value=>secrets.some(k=>String(value).includes(k)||String(value).includes(btoa(k)))
  const result={leaked:includesKey(JSON.stringify([localStorage,sessionStorage])),records:0}
  const name='zhizhan-vault'
  if(!(await indexedDB.databases()).some(db=>db.name===name))return result
  function get(request){
   return new Promise((yes,no)=>{
    request.onsuccess=()=>yes(request.result)
    request.onerror=()=>no(request.error)
   })
  }
  const db=await get(indexedDB.open(name))
  try{
   for(const table of db.objectStoreNames){
    const store=db.transaction(table,'readonly').objectStore(table)
    const [rows,ids]=await Promise.all([get(store.getAll()),get(store.getAllKeys())])
    result.records+=rows.length
    result.leaked ||= includesKey(JSON.stringify([ids,rows]))
    for(const row of rows){
     for(const part of Object.values(row)){
      if(part instanceof ArrayBuffer||ArrayBuffer.isView(part))result.leaked ||= includesKey(new TextDecoder().decode(part))
     }
    }
    if(table!=='credentials'||!ids.includes('deepseek'))continue
    const {key,iv,ciphertext}=rows[ids.indexOf('deepseek')]
    result.encrypted=key instanceof CryptoKey&&key.algorithm.name==='AES-GCM'&&
      key.extractable===false&&key.usages.includes('decrypt')&&iv instanceof Uint8Array&&
      iv.byteLength>0&&ciphertext instanceof ArrayBuffer&&ciphertext.byteLength>16
    result.exportRejected=false
    try{await crypto.subtle.exportKey('raw',key)}catch{result.exportRejected=true}
   }
  }finally{db.close()}
  return result
 },secrets)
 assert.equal(info.leaked,false,'plaintext found in application storage')
 assert.equal(info.records,persisted?1:0,'unexpected retained vault records')
 if(persisted){
  assert.equal(info.encrypted,true,'expected a sealed record and a non-exportable AES-GCM CryptoKey')
  assert.equal(info.exportRejected,true,'exportKey must reject the stored key')
 }
}

// window.name carries just a presence marker across reloads, never a credential.
// Like the real Android bridge, the three operations themselves are synchronous.
function mockNative(dummy){
 const marker='test-device-has-a-record'
 const stats=window.bridgeStats={reads:0,writes:0,clears:0,browserOpens:0}
 const open=IDBFactory.prototype.open
 IDBFactory.prototype.open=function(name,...rest){
  if(name==='zhizhan-vault')stats.browserOpens++
  return open.call(this,name,...rest)
 }
 window.ZhizhanVault={
  read(){stats.reads++;return window.name===marker?dummy:''},
  write(value){
   stats.writes++
   if(value!==dummy)return false
   window.name=marker
   return true
  },
  clear(){stats.clears++;window.name='';return true}
 }
}

async function runProfile(profile,native,scenario){
 const context=await chromium.launchPersistentContext(profile,{
  channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,serviceWorkers:'block',
  acceptDownloads:true,viewport:{width:1100,height:880},
  args:['--disable-sync','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']
 })
 try{
  const errors=[],calls=[]
  context.setDefaultTimeout(6500)
  if(native)await context.addInitScript(mockNative,credentials.original)
  await context.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url())
   if(url.href===entry)return route.continue()
   if(url.origin!=='https://api.deepseek.com'||!['/models','/chat/completions'].includes(url.pathname)){
    errors.push('Blocked unexpected URL')
    return route.abort()
   }
   const headers={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST, GET'}
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers})
   const auth=request.headers().authorization
   const label=Object.keys(credentials).find(id=>auth==='Bearer '+credentials[id])
   calls.push([url.pathname,label])
   if(!label)errors.push('Unexpected authorization')
   if(!label||label==='rejected')return route.fulfill({headers,status:401,json:{error:'invalid test token'}})
   const json=url.pathname==='/models'?{data:[{id:'deepseek-flash'}]}:
    {choices:[{message:{content:JSON.stringify(answer)}}]}
   return route.fulfill({headers,json})
  })
  const page=context.pages()[0]||await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  const el=sel=>page.locator(sel)
  const click=op=>el('[data-do="'+op+'"]:visible').last().click()
  const remember=el('#coach-remember')
  async function state(expected){
   await page.waitForFunction(expected=>
    !!document.querySelector('#coach-remember:enabled')&&
    document.querySelector('.provider .state-pill')?.textContent.trim()===expected,expected)
  }
  async function setup(expected){
   await click('settings')
   await click('aiSetup')
   await state(expected)
   assert.ok(!(await el('#coach-key').inputValue()),'restored key must not be shown')
  }
  async function reload(expected){
   const count=calls.length
   await page.reload()
   await setup(expected)
   assert.equal(calls.length,count,'restoring a key must not trigger remote validation')
  }
  async function connect(label,expected,success=true){
   const before=calls.length
   await el('#coach-key').fill(credentials[label])
   await click('aiConnect')
   if(success)await el('.setup-msg.ok').waitFor()
   else await page.waitForFunction(()=>{
    const message=document.querySelector('.setup-msg:not(.ok)')?.textContent.trim()
    return message&&!message.includes('正在')&&document.querySelector('#coach-key:enabled')!==null
   })
   await state(expected)
   assert.deepEqual(calls.slice(before),[['/models',label]])
   if(success)assert.ok(!(await el('#coach-key').inputValue()))
   const visible=await el('body').innerText()
   assert.ok(secrets.every(key=>!visible.includes(key)),'secret rendered in page text')
  }
  async function backToSettings(){
   await click('close')
   await el('#target').waitFor()
  }
  async function backup(){
   await backToSettings()
   const download=page.waitForEvent('download')
   await click('export')
   const stream=await (await download).createReadStream()
   const chunks=[]
   for await(const data of stream)chunks.push(data)
   const text=Buffer.concat(chunks).toString('utf8')
   assert.ok(JSON.parse(text))
   assert.ok(secrets.every(key=>!text.includes(key)&&!text.includes(Buffer.from(key).toString('base64'))),'backup contains a credential')
   await click('close')
  }
  async function verifyCurrent(label){
   // A status pill alone would miss accidental use of an unverified replacement.
   await backToSettings()
   await click('close')
   await click('deck:os')
   await click('detail:os-1')
   await el('.peek>summary').click()
   await el('.ask').fill('举个例子')
   await click('aiExplain:os-1')
   await el('.explain-result').waitFor()
   assert.deepEqual(calls.at(-1),['/chat/completions',label])
   await click('close')
   await click('nav:home')
  }
  await page.goto(entry)
  await scenario({page,calls,click,remember,setup,state,connect,reload,backup,verifyCurrent})
  assert.deepEqual(errors,[])
 }finally{await context.close()}
}

async function testBrowser(profile){
 await runProfile(profile,false,async({page,setup,remember,connect,backup,reload,verifyCurrent})=>{
  await setup(offline)
  assert.equal(await remember.isChecked(),true)
  await connect('original',saved)
  await inspect(page,true)
  await backup()
  await reload(saved)
  await verifyCurrent('original')
 })
 // A new Edge process, not a second tab or a storageState snapshot.
 await runProfile(profile,false,async({page,calls,setup,state,remember,connect,verifyCurrent,click,reload})=>{
  await setup(saved)
  assert.equal(calls.length,0)
  await verifyCurrent('original')
  await setup(saved)
  await connect('rejected',saved,false)
  await verifyCurrent('original')
  await setup(saved)
  await page.evaluate(()=>{
   const put=IDBObjectStore.prototype.put
   IDBObjectStore.prototype.put=function(...args){
    if(this.name==='credentials'){
     window.simulatedWriteFailure=true
     throw new DOMException('Simulated full storage','QuotaExceededError')
    }
    return put.apply(this,args)
   }
  })
  await connect('other',saved,false)
  assert.ok(await page.evaluate(()=>window.simulatedWriteFailure))
  await verifyCurrent('original')
  await reload(saved)
  await verifyCurrent('original')
  await setup(saved)
  await click('aiForget')
  await state(offline)
  await inspect(page,false)
  await reload(offline)
  await remember.uncheck()
  await connect('other',temporary)
  await inspect(page,false)
  const before=calls.length
  await remember.check()
  await state(saved)
  await inspect(page,true)
  await remember.uncheck()
  await state(temporary)
  await inspect(page,false)
  assert.equal(calls.length,before,'toggling persistence must not revalidate')
  await verifyCurrent('other')
  await reload(offline)
 })
 await runProfile(profile,false,async({page,setup})=>{
  await setup(offline)
  await inspect(page,false)
 })
 console.log('PASS: browser vault, full Edge restart, storage/export isolation, failed replacements, disconnect, session switching')
}

async function testNative(profile){
 await runProfile(profile,true,async({page,setup,connect,reload,verifyCurrent,click,state})=>{
  const stats=()=>page.evaluate(()=>window.bridgeStats)
  await setup(offline)
  assert.ok((await stats()).reads>0)
  await connect('original',saved)
  assert.equal((await stats()).writes,1)
  assert.equal((await stats()).browserOpens,0)
  await inspect(page,false)
  await reload(saved)
  await verifyCurrent('original')
  await setup(saved)
  await click('aiForget')
  await state(offline)
  assert.ok((await stats()).clears>0)
  assert.equal((await stats()).browserOpens,0)
  await reload(offline)
  assert.equal((await stats()).browserOpens,0)
  await inspect(page,false)
 })
 console.log('PASS: simulated synchronous Android vault, restore and clear, no browser credential store')
}

;(async()=>{
 const parent=realpathSync(tmpdir())
 const root=mkdtempSync(join(parent,'zhizhan-vault-test-'))
 try{
  await testBrowser(join(root,'browser'))
  await testNative(join(root,'native'))
 }finally{
  const owned=realpathSync(root)
  assert.ok(dirname(owned)===parent&&basename(owned).startsWith('zhizhan-vault-test-'))
  rmSync(owned,{recursive:true,force:true,maxRetries:5,retryDelay:250})
 }
})().catch(e=>{
 console.error(String(e.stack||e).replace(/sk-[A-Za-z0-9_-]+/g,'[test token]'))
 process.exitCode=1
})
