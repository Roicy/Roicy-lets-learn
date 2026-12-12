const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1392,height:950}})
 p.on('pageerror',e=>console.error(e))
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await p.screenshot({path:'tests/desktop.png',fullPage:true})
 for(const width of [820,390,320]){
   await p.setViewportSize({width,height:844})
   await p.screenshot({path:'tests/w'+width+'.png'})
 }
 console.log(await p.title())
 } finally {await b.close()}
})()
