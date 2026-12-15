'use strict'
// All clients use one manifest. Keep the original ids and the Hot 100 study order.
const core=['base','advanced','hot','public']
const extra=['systems-extra','advanced-extra','algorithms-extra','apt-extra','logic-extra','public-extra','essay-extra']
function load(sources){return sources.flatMap(s=>require('../bank/'+s+'.json'))}
// Spread drills across topics. Exercises about the same case or solution remain
// related via parent/caseId but do not come one after another in bulk practice.
function interleave(list,by){
 const groups=new Map()
 for(const q of list){
  const k=by(q)
  if(!groups.has(k))groups.set(k,[])
  groups.get(k).push(q)
 }
 const queues=Array.from(groups.values()),out=[]
 for(let i=0;i<Math.max(...queues.map(q=>q.length));i++)
  for(const row of queues)if(row[i])out.push(row[i])
 return out
}
const original=load(core)
const added=load(extra)
const prompts=new Map(original.map(q=>[q.id,q.q]))
for(const q of added)if(q.parent)q.context=prompts.get(q.parent)
const courses=new Map()
for(const q of added){
 if(!courses.has(q.subject))courses.set(q.subject,[])
 courses.get(q.subject).push(q)
}
const ordered=[]
for(const [s,deck] of courses){
 const group=q=>s==='hot'?q.parent:q.topic
 // One prompt per source problem per pass in the supplementary algorithm deck.
 if(s==='essay'||s==='public')ordered.push(...deck)
 else if(s==='apt')ordered.push(...interleave(deck,q=>q.caseId?'资料分析':q.topic))
 else ordered.push(...interleave(deck,group))
}
module.exports=original.concat(interleave(ordered,q=>q.subject))
