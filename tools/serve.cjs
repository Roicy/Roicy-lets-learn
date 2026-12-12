const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const files={
  '/':'index.html',
  '/index.html':'index.html',
  '/sw.js':'sw.js',
  '/manifest.webmanifest':'manifest.webmanifest',
  '/src/icon-192.png':'src/icon-192.png',
  '/src/icon-512.png':'src/icon-512.png'
}
const types={'.js':'text/javascript','.html':'text/html','.webmanifest':'application/manifest+json','.png':'image/png'}
function createServer(token,transport){
  const coach=token?require('./local-coach.cjs')(token,transport):null
  return http.createServer((req,res)=>{
    const url=req.url.split('?')[0]
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    if(coach&&url==='/api/coach')return coach(req,res)
    if(!Object.hasOwn(files,url)){res.writeHead(404);res.end();return}
    const f=files[url]
    fs.readFile(path.resolve(__dirname,'..',f),(err,data)=>{
      if(err){res.writeHead(404);res.end();return}
      res.writeHead(200,{'Content-Type':types[path.extname(f)],'Cache-Control':'no-cache'})
      res.end(data)
    })
  })
}
const server=createServer(require.main===module&&process.argv.includes('--ai')?process.env.DEEPSEEK_API_KEY:null)
if(require.main===module)server.listen(4180,'127.0.0.1',()=>console.log('知栈  http://127.0.0.1:4180'))
module.exports=server
module.exports.createServer=createServer
