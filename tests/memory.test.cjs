const test=require('node:test')
const assert=require('node:assert/strict')
const {day,jump,interval,grade,progress,plan,practice}=require('../src/memory')
const now=new Date(2026,11,31,22,5).getTime()
const bank=['a1','a2','b1','b2','c1','c2'].map(id=>({id,subject:id[0]}))
const state=()=>({target:2,subjects:['a','b','c'],cards:{},days:{}})
const ids=q=>q.map(i=>i.id)
test('first and later reviews, cap and calendar rollover',()=>{
 assert.equal(interval(null,0,now).due,now+600000)
 assert.deepEqual([1,2,3].map(i=>interval(null,i,now).gap),[1,3,7])
 assert.deepEqual([1,2,3].map(i=>interval({gap:10},i,now).gap),[12,23,35])
 assert.equal(interval({gap:90},3,now).gap,180)
 assert.equal(day(jump(now,1)),'2027-01-01')
})
test('prioritize due and rotate unseen subjects',()=>{
 const s=state()
 assert.deepEqual(ids(plan(s,bank,now).queue),['a1','b1'])
 grade(s,'a1',0,now)
 assert.deepEqual(ids(plan(s,bank,now).queue),['b1'])
 assert.deepEqual(ids(plan(s,bank,now+600000).queue),['a1'])
 grade(s,'b1',3,now)
 assert.equal(plan(s,bank,now).queue.length,0)
 assert.deepEqual(ids(plan(s,bank,jump(now,1)).queue),['a1','c1'])
 s.subjects=['b']
 assert.deepEqual(ids(plan(s,bank,jump(now,1)).queue),['b2'])
})
test('same-day practice does not farm XP or inflate intervals',()=>{
 const s=state()
 assert.equal(grade(s,'a1',2,now),8)
 assert.equal(grade(s,'a1',3,now+5000),0)
 assert.equal(s.cards.a1.due,jump(now,3))
 assert.equal(progress(s,now).today,1)
 assert.equal(grade(s,'b1',0,now,false),3)
 assert.equal(progress(s,now).xp,11)
 assert(s.cards.b1.difficult)
 grade(s,'b1',2,now+600000,true)
 assert(!s.cards.b1.difficult)
 assert.equal(s.days[day(now)].attempts,2)
 assert.equal(s.days[day(now)].right,1)
})
test('streak includes yesterday but breaks after missed day',()=>{
 const s=state()
 for(let i=0;i<3;i++)grade(s,'a1',2,jump(now,i))
 assert.equal(progress(s,jump(now,3)).streak,3)
 assert.equal(progress(s,jump(now,4)).streak,0)
})
test('immediate correction preserves ten-minute recall check',()=>{
 const s=state()
 grade(s,'a1',0,now)
 grade(s,'a1',3,now+1000)
 assert.equal(s.cards.a1.due,now+600000)
 assert.equal(grade(s,'a1',2,now+600000),0)
 assert.equal(s.cards.a1.gap,3)
})
test('subject practice advances, then falls back to oldest cards',()=>{
 const s=state()
 assert.deepEqual(ids(practice(s,bank,now)),['a1','a2'])
 for(const [i,q] of bank.entries())grade(s,q.id,3,now+i)
 assert.deepEqual(ids(practice(s,bank,now+10)),['a1','a2'])
 grade(s,'b2',0,now+100)
 assert.deepEqual(ids(practice(s,bank,now+600100)),['b2'])
})
const cards=require('../tools/cards.cjs')
test('every subject contains at least 500 complete exercises and multiple topics',()=>{
 const subjects='os ds net db arch cpp java ai rl hot apt public essay logic'.split(' ')
 assert.equal(new Set(cards.map(c=>c.subject)).size,subjects.length)
 for(const subject of subjects){
  const group=cards.filter(q=>q.subject===subject)
  assert.ok(group.length>=500,subject)
  assert.ok(new Set(group.map(q=>q.topic)).size>=10,subject)
  assert.deepEqual([...new Set(group.map(q=>q.level))].sort(),[1,2,3],subject)
 }
 assert.equal(new Set(cards.map(q=>q.q.trim().replace(/\s+/gu,' '))).size,cards.length)
 assert.equal(new Set(cards.map(c=>c.id)).size,cards.length)
 for(const q of cards){
  for(const field of ['title','q','answer','explain','hint','topic'])assert.ok(q[field].trim(),q.id)
  if(q.choices){
   assert.equal(q.choices.length,4,q.id)
   assert.equal(new Set(q.choices.map(x=>x.trim())).size,4,q.id)
   assert.ok(Number.isInteger(q.correct)&&q.choices[q.correct],q.id)
  }
  if(q.subject==='essay')assert.ok(q.points.length>=2&&q.points.every(p=>p.trim()),q.id)
 }
})
test('original cards and study ids preserved, 4 linked drills per Hot 100 problem',()=>{
 const baseline=['base','advanced','hot','public'].flatMap(deck=>require('../bank/'+deck+'.json'))
 assert.equal(baseline.length,425)
 assert.deepEqual(cards.slice(0,baseline.length),baseline)
 const hot=cards.filter(q=>q.subject==='hot')
 assert.equal(hot.length,500)
 assert.equal(new Set(hot.map(c=>c.topic)).size,17)
 for(const q of hot.filter(c=>!c.parent)){
  const related=hot.filter(c=>c.parent===q.id)
  assert.equal(related.length,4,q.id)
  assert.deepEqual(new Set(related.map(t=>t.kind)),new Set(['推演','代码填空','变式','复杂度']))
  assert.ok(related.every(t=>t.url===q.url&&t.topic===q.topic&&t.code))
 }
})
test('all case exercises are grouped by material and task',()=>{
 for(const s of ['apt','essay']){
  const source=cards.filter(q=>q.subject===s&&q.caseId)
  for(const id of new Set(source.map(q=>q.caseId))){
   const items=source.filter(q=>q.caseId===id)
   assert.equal(items.length,5,id)
   assert.equal(new Set(items.map(q=>q.topic)).size,5,id)
  }
 }
})
