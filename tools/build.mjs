import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=path=>fs.readFileSync(path,'utf8').replaceAll('\r\n','\n').trim()
const asset=name=>'data:image/webp;base64,'+fs.readFileSync('src/'+name+'.webp').toString('base64')
const serialize=x=>JSON.stringify(x).replaceAll('<','\\u003c')
import cards from './cards.cjs'
const subjects='os ds net db arch cpp java ai rl hot apt public essay logic'.split(' ')
assert.equal(new Set(cards.map(q=>q.subject)).size,subjects.length)
for(const subject of subjects)assert(cards.filter(q=>q.subject===subject).length>=500,subject+' 题数不足')
assert(new Set(cards.map(q=>q.id)).size===cards.length)
assert.equal(new Set(cards.map(q=>q.q.trim().replace(/\s+/gu,' '))).size,cards.length,'重复题干')
for(const q of cards){
 assert(['id','subject','q','title','answer','explain','hint','topic','url'].every(k=>q[k]?.trim()),q.id)
 assert(/^[a-z]+-\d+$/.test(q.id)&&q.id.startsWith(q.subject+'-')&&[1,2,3].includes(q.level)&&new URL(q.url).protocol==='https:',q.id)
 if(q.choices)assert(q.choices.length===4&&new Set(q.choices.map(x=>x.trim())).size===4&&Number.isInteger(q.correct)&&q.choices[q.correct],q.id)
 if(q.subject==='hot')assert(q.code&&q.explain.includes('O('),q.id)
 if(q.subject==='essay')assert(q.points.length>1,q.id)
}
const css=['styles','mobile','voice','record','coach'].map(n=>read('src/'+n+'.css')).join('\n')
const shared=name=>'(()=>{const module={exports:{}};\n'+read('tools/'+name+'.cjs')+'\nreturn module.exports})()'
const code='const DeepSeek='+shared('deepseek')+'('+shared('tutor')+')\n'+
 ['memory','decks','app','session','profile','phone','voice','record','vault','coach','events'].map(n=>read('src/'+n+'.js')).join('\n\n')
const logo=read('src/logo.svg')
const html=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#3167ef">
<meta name="referrer" content="no-referrer">
<meta name="description" content="知栈，离线背诵计算机八股、Hot 100、行测、公共基础、申论和智力题。">
<title>知栈 · 今日学习</title>
<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}">
<style>:root{--study:url("${asset('study')}")}
${css}
</style>
</head>
<body>
<header></header>
<main class="wrap"><noscript>请使用支持 JavaScript 的浏览器打开知栈。</noscript></main>
<dialog aria-labelledby="modal-title"></dialog>
<input type="file" hidden id="restore-file" accept="application/json,.json">
<div id="toast" hidden role="status"></div>
<!-- Icon license
${read('src/lucide-LICENSE.txt').replaceAll('--','—')} -->
<script>
'use strict'
const bank=${serialize(cards)}
const icons=${serialize(JSON.parse(read('src/icons.json')))}
const logo=${serialize(logo)}
const cat=${serialize(asset('cat'))}
${code}
</script>
</body></html>
`
fs.writeFileSync('index.html',html)
const rev=createHash('sha256').update(html).update(read('manifest.webmanifest'))
for(const size of [192,512]) rev.update(fs.readFileSync('src/icon-'+size+'.png'))
fs.writeFileSync('sw.js',read('src/offline.js').replace('BUILD_REVISION',rev.digest('hex').slice(0,16))+'\n')
console.log('index.html:',cards.length,'cards,',Buffer.byteLength(html),'bytes')
