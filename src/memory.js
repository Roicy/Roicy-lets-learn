// All dates use the learner's local calendar. Day jumps survive DST changes.
const Learning = (() => {
  const day = (ms=Date.now()) => {
    const d=new Date(ms)
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  }
  const jump = (ms,count) => {
    const d=new Date(ms)
    d.setDate(d.getDate()+count)
    return d.getTime()
  }
  function interval(prev,score,now=Date.now()){
    const n=prev?.gap||0
    if(score===0) return {gap:0,due:now+600000,label:'10 分钟后'}
    const scale=[0,1.2,2.3,3.5][score]
    const gap=Math.min(180,Math.max([0,1,3,7][score],Math.round(n*scale)))
    return {gap,due:jump(now,gap),label:gap+' 天后'}
  }
  function grade(state,id,score,now=Date.now(),objective=null){
    const prev=state.cards[id], next=interval(prev,score,now)
    const date=day(now)
    const today=state.days[date]??={ids:[],xp:0,answers:0,good:0,attempts:0,right:0}
    const unique=!today.ids.includes(id)
    // Rehearsing early should not multiply the interval or XP.
    const early=prev && prev.due>now && score>1
    const xp=unique?[3,5,8,10][score]:0
    if(unique) today.ids.push(id)
    today.xp+=xp
    today.answers++
    today.good+=Number(score>=2)
    if(objective!==null){
      today.attempts++
      today.right+=Number(objective)
    }
    state.cards[id]={
      due:early?prev.due:next.due, gap:early?prev.gap:next.gap,
      score, seen:(prev?.seen||0)+1, last:now, misses:(prev?.misses||0)+Number(!score),
      weak:score<2, difficult:score===0 || (prev?.difficult===true&&score<2)
    }
    return xp
  }
  function progress(state,now=Date.now()){
    let xp=0,streak=0,offset=state.days[day(now)]?0:-1
    while(state.days[day(jump(now,offset-streak))]) streak++
    for(const d of Object.values(state.days))xp+=d.xp
    return {xp,streak,level:Math.floor(xp/100)+1,today:state.days[day(now)]?.ids.length||0}
  }
  function plan(state,bank,now=Date.now(),extra=0){
    const allowed=bank.filter(q=>state.subjects.includes(q.subject))
    const due=allowed.filter(q=>state.cards[q.id]?.due<=now).sort((a,b)=>state.cards[a.id].due-state.cards[b.id].due)
    const fresh=allowed.filter(q=>!state.cards[q.id])
    const grouped=state.subjects.map(s=>fresh.filter(q=>q.subject===s))
    // Rotate the first subject as well so a small daily quota reaches every deck.
    const shift=(allowed.length-fresh.length)%grouped.length
    grouped.push(...grouped.splice(0,shift))
    const interleaved=[]
    for(let i=0;i<Math.max(...grouped.map(g=>g.length));i++)
      for(const deck of grouped)if(deck[i])interleaved.push(deck[i])
    const goalLeft=Math.max(0,state.target-progress(state,now).today)
    const count=extra||goalLeft
    const queue=due.concat(interleaved).slice(0,count)
    return {queue,due,newCount:Math.max(0,queue.length-due.length),goalLeft}
  }
  function practice(state,list,now=Date.now()){
    // Keep the supplied order within each bucket so topic and Hot 100 order remain useful.
    const due=[],fresh=[],seen=[]
    for(const q of list){
      const prev=state.cards[q.id]
      if(!prev)fresh.push(q)
      else if(prev.due<=now)due.push(q)
      else seen.push(q)
    }
    due.sort((a,b)=>state.cards[a.id].due-state.cards[b.id].due)
    seen.sort((a,b)=>state.cards[a.id].last-state.cards[b.id].last)
    return (due.length+fresh.length?due.concat(fresh):seen).slice(0,state.target)
  }
  return {day,jump,interval,grade,progress,plan,practice}
})()
if(typeof module!=='undefined')module.exports=Learning
