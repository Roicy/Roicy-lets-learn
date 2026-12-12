const assert=require('node:assert/strict')
const server=require('../tools/serve.cjs')
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port+'/'
  const p=await b.newPage()
  p.setDefaultTimeout(4000)
  await p.goto(url)
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
  assert.equal((await fetch(url+'library/syllabus.html.txt')).status,404)
  await p.context().setOffline(true)
  await p.reload()
  assert.equal(await p.locator('.deck').count(),14)
  await p.goto(url+'index.html')
  await p.locator('[data-do=daily]').click()
  assert.match(await p.locator('.prompt').innerText(),/线程/)
  console.log('PASS: offline from root and installed launch URL, private resources not served')
 }finally{server.close();await b.close()}
})()
