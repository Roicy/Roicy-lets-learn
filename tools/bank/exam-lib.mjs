import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
export const original=JSON.parse(readFileSync('bank/public.json'))
export const outline=original[0].url
export const seq=n=>Array.from({length:n},(_,i)=>i)
export function random(seed){
 const int=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function shuffle(arr){
  const a=[...arr]
  for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 return {int,shuffle,pick:a=>a[int(a.length)]}
}
export function bank(subject,seed){
 const rows=[],{int,shuffle,pick}=random(seed)
 function add(topic,title,q,answer,hint,explain,level=2,wrong=null,url=outline,more={}){
  const card={id:subject+'-'+(1001+rows.length),subject,topic,title,q,answer:String(answer),hint,explain,level,url,...more}
  if(wrong){
   const choices=shuffle([card.answer,...shuffle([...new Set(wrong.map(String))].filter(x=>x!==card.answer)).slice(0,3)])
   assert.equal(choices.length,4,title)
   Object.assign(card,{choices,correct:choices.indexOf(card.answer)})
  }
  rows.push(card)
 }
 function save(){
  const all=[...original.filter(q=>q.subject===subject),...rows]
  assert.equal(new Set(all.map(c=>c.q)).size,all.length)
  assert(all.length>=500)
  console.log(subject,all.length,'topics',new Set(all.map(c=>c.topic)).size, 'choices',all.filter(c=>c.choices).length)
  writeFileSync('bank/'+subject+'-extra.json','[\n'+rows.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n')
 }
 return {int,shuffle,pick,add,rows,save}
}
