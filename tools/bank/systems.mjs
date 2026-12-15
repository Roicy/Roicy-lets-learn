// Node 22.13+ for built-in SQLite. No network, local archive or user database required.
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const here = name => new URL(name,import.meta.url)
const read = name => fs.readFileSync(here(name),'utf8').replaceAll('\r','')
const old=JSON.parse(read('../../bank/base.json'))
const refs = JSON.parse(read('systems-refs.json'))
const subjects=['os','net','db']
const all=[]
let subject,serial
function put(topic,ref,title,q,answer,explain,hint,level,choices,correct){
 const card={id:subject+'-'+(++serial),subject,topic,title,q,answer,explain,hint,level,url:refs[ref]||ref}
 if(choices)Object.assign(card,{choices,correct})
 all.push(card)
}
function mix(seed,arr){
 const items=[...arr]
 for(let i=items.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const j=Math.floor(seed/2**32*(i+1))
   ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}
function concepts(){
 const groups=read('systems-'+subject+'.txt').trim().split(/\n\s*\n/).map(group=>{
   const [header,...lines]=group.split('\n')
   const [topic,ref,hint]=header.split('|')
   const terms=lines.map(line=>{
     const [name,question,principle,scene,point,override]=line.split('|')
     assert(name&&question&&principle&&scene&&point&&line.split('|').length<=6,line)
     return {name,question,principle,scene,point,ref:override||ref}
   })
   assert(terms.length>=4 && hint,topic)
   return {topic,hint,terms}
 })
 // Recall, application and comparison live in separate passes so drills aren't consecutive.
 for(let type=0;type<3;type++) for(const {topic,hint,terms} of groups){
   terms.forEach(({name,question,principle,scene,point,ref},i)=>{
     const other=terms[(i+1)%terms.length]
     if(type===0){
       put(topic,ref,name,question,principle+'。',point+'。',hint,1)
     }else if(type===1){
       const candidates=mix(serial*8171,terms.map(t=>t.name).filter(n=>n!==name)).slice(0,3)
       const choices=mix(serial*4319,[name,...candidates])
       put(topic,ref,topic+' · 情境辨析 '+(i+1),scene+'。以下哪一项最贴合这一情境？',
         name+'。'+principle+'。',point+'。',hint,2,choices,choices.indexOf(name))
     }else{
       const pair=mix(serial*8039,[name,other.name])
       const [a,b]=mix(serial*1223,[{name,principle,point,scene},other])
       const ask=[
         '如何区分'+pair.join('和')+'？比较二者的作用，并分别举出一个场景或可观察现象。',
         '面试时要分别举例说明'+pair.join('与')+'，你会挑哪两个例子？判断依据是什么？',
         '在「'+topic+'」中，'+pair.join('和')+'各自描述什么？说出一项关键区别和对应的实际表现。',
         '请围绕'+pair.join('与')+'做一组对照，并说明各自容易忽略的细节。',
         '假设要向初学者解释'+pair.join('和')+'，怎样用两段具体情境说明两者的区别？'
       ][i%5]
       put(topic,ref,name+' 与 '+other.name,ask,
         pair.map(n=>n===name?name+'：'+principle+'。':other.name+'：'+other.principle+'。').join('\n'),
         [a,b].map(t=>t.scene+'，对应'+t.name+'。'+t.point+'。').join('\n'),hint,3)
     }
   })
 }
}

const fmt=n=>Number.isInteger(n)?String(n):String(+n.toFixed(3))
const sum=a=>a.reduce((x,y)=>x+y,0)
function osLab(){
 // Event traces use integer ticks, lexicographic tie-breaking and zero dispatch cost.
 const jobs=[
  [[0,8],[1,3],[2,1],[4,2]],
  [[0,4],[0,5],[0,2],[1,1]],
  [[0,2],[6,4],[6,1],[8,3]],
  [[0,6],[1,5],[3,1],[5,3]],
  [[0,3],[1,2],[3,2],[4,1],[6,1]],
  [[0,1],[2,4],[4,3],[5,1],[7,2]]
 ]
 const scheds=['FCFS','非抢占 SJF','SRTF','轮转（时间片 2）','非抢占优先级']
 for(const [j,row] of jobs.entries()) for(const [s,algo] of scheds.entries()){
  const work=row.map(([at,burst],i)=>({at,burst,id:'ABCDE'[i],left:burst,prio:[2,4,1,5,3][i]}))
  const ready=[],trace=[]
  let now=0,finished=0
  const add=()=>ready.push(...work.filter(p=>p.at===now))
  add()
  while(finished<work.length){
    if(!ready.length){trace.push('空');now++;add();continue}
    const rank=p=>[p.at,p.burst,p.left,0,-p.prio][s]
    if(s!==3)ready.sort((a,b)=>rank(a)-rank(b)||a.at-b.at||a.id.localeCompare(b.id))
    const p=ready.shift()
    p.first??=now
    const ticks=Math.min(p.left,s===2?1:s===3?2:p.left)
    for(let t=0;t<ticks;t++){trace.push(p.id);now++;p.left--;add()}
    if(p.left)ready.push(p)
    else {p.end=now;finished++}
  }
  const events=work.map(p=>p.id+'('+[p.at,p.burst,...(s===4?[p.prio]:[])].join(',')+')').join('、')
  const waits=work.map(p=>p.end-p.at-p.burst),responses=work.map(p=>p.first-p.at),turns=work.map(p=>p.end-p.at)
  const pickmax=vals=>work.filter((p,i)=>vals[i]===Math.max(...vals)).map(p=>p.id).join('、')
  const order=[...work].sort((a,b)=>a.end-b.end)
  const [question,ans,guide]=[
   ['写出任务完成顺序，谁最后结束？','完成顺序 '+order.map(p=>p.id).join(' → ')+'，最后完成的是 '+order.at(-1).id,'第一次运行和最后完成可能顺序不同。'],
   ['逐项计算就绪等待时间，平均值是多少？','按字母顺序为 '+waits+'，平均 '+fmt(sum(waits)/waits.length),'无阻塞时，等待等于完成减到达再减运行时长。'],
   ['哪些时隙空闲？总利用率是多少？','空闲时隙起点 '+trace.flatMap((x,i)=>x==='空'?[i]:[]).join('、')+'，利用率 '+fmt(100*sum(work.map(p=>p.burst))/now)+'%','从时刻 0 统计到最后一个任务完成，空档也计入总时长。'],
   ['计算各任务首次响应时间，谁最晚获得首次响应（按等待时长比较）？','按字母顺序为 '+responses+'，最长的是 '+pickmax(responses),'每个任务只看第一次拿到 CPU 的时刻，减去各自的到达时刻。'],
   ['各作业周转时间与平均周转时间是多少？','按字母顺序为 '+turns+'，平均 '+fmt(sum(turns)/turns.length),'先标记每个任务最后一拍结束的时刻，再减相应到达时刻。'],
   ['谁满足从到达到完成不超过 4 拍？其余任务超出几拍？',work.map((p,i)=>p.id+(turns[i]<=4?' 达标':' 超出 '+(turns[i]-4)+' 拍')).join('，'),'比较每个任务的完成时刻与该任务到达时刻加四。']
  ][j]
  put('调度推演',0,algo+' · '+['完成次序','排队成本','处理器空档','首次响应','周转均值','相对期限'][j],
   '单 CPU 采用 '+algo+'，作业按（到达时刻，CPU 时长'+(s===4?'，优先级数值越大越优先':'')+'）给出 '+events+'。无阻塞和切换开销，'+(s===3?'同一拍先接纳新到任务，再把耗尽时间片者排回队尾，':'')+'平局按到达再按字母序。'+question,
   ans+'。','从第 0 拍起逐拍执行：'+trace.join(' ')+'。完成时刻 '+work.map(p=>p.id+'='+p.end).join('，')+'。'+guide,guide,s>=2?3:2)
 }
 const streams=['123412512345','1213141512','123321456654','012301234012','112233441234','123142536415']
 for(const [i,str] of streams.entries())for(const [a,algo] of ['FIFO','LRU','OPT','Clock','LFU'].entries()){
  const run=cap=>{
   const frames=[],marks=[],evicts=[],after=[]
   let hand=0,faults=0
   for(const [t,page] of [...str].entries()){
     let idx=frames.findIndex(x=>x.page===page)
     if(idx!==-1){
       const x=frames[idx];x.freq++;x.used=t;x.bit=1;marks.push('中')
     }else{
       faults++;marks.push('缺')
       idx=frames.length
       if(idx===cap){
         const rank=x=>{
           const next=str.indexOf(x.page,t+1)
           return [x.in,x.used,next<0?-Infinity:-next,0,x.freq][a]
         }
         if(a===3){
           while(frames[hand].bit){frames[hand].bit=0;hand=(hand+1)%cap}
           idx=hand
         }else{
           idx=0
           for(let k=1;k<cap;k++)if(rank(frames[k])<rank(frames[idx])||(rank(frames[k])===rank(frames[idx])&&frames[k].in<frames[idx].in))idx=k
         }
         evicts.push(frames[idx].page)
       }
       frames[idx]={page,in:t,used:t,bit:1,freq:1};hand=(idx+1)%cap
     }
     after.push(frames.map(x=>x.page).join(''))
   }
   return {marks,after,evicts,faults}
  }
  const r=run(3),s=run(4)
  const [ask,ans]=[
   ['分别用 3、4 个空页框运行，扩容对缺页次数有什么影响？','分别缺页 '+r.faults+'、'+s.faults+' 次，'+(s.faults===r.faults?'相同':s.faults>r.faults?'增加 '+(s.faults-r.faults)+' 次':'减少 '+(r.faults-s.faults)+' 次')+'。四框逐次结果：'+s.marks.join(' ')],
   ['初始 3 个空框，哪些访问命中？按访问序号从 1 开始列出。','命中的访问序号为 '+r.marks.flatMap((x,i)=>x==='中'?[i+1]:[]).join('、')],
   ['给 3 个空框，依次列出被淘汰的页，不含填空框。','依次淘汰 '+r.evicts.join(' → ')],
   ['初始 3 个空框，比较前 6 步与后续各步合计缺页数，不重置状态。','前 6 步缺 '+r.marks.slice(0,6).filter(x=>x==='缺').length+' 次，后续缺 '+r.marks.slice(6).filter(x=>x==='缺').length+' 次'],
   ['初始 3 个空框，命中耗时 1、缺页总耗时 21，总时间和平均耗时是多少？','总耗时 '+(str.length+20*r.faults)+'，均值 '+fmt(1+20*r.faults/str.length)],
   ['初始 3 个空框，执行结束后仍驻留哪些页？共发生几次实际替换？','驻留页为 '+r.after.at(-1).split('').join('、')+'，实际替换 '+r.evicts.length+' 次']
  ][i]
  const rule=['按装入时刻选最早者，命中不改变顺序。','淘汰最久没被访问者，每次命中都更新记录。','替换未来最晚再用的页，不再用视作无穷远，平局淘汰最早装入者。','按槽号循环，指针从首槽起，装入或命中置 1，装入后指针后移，命中不移，置换时遇 1 清零跳过，遇 0 替换。','只计本次驻留期间的频率，装入记 1，平局淘汰最早装入者。'][a]
  put('缺页轨迹',a===4?'vm-beyondphys-policy':2,algo+' · '+['扩容','命中位置','淘汰队列','分段统计','平均代价','最终驻留'][i],
   '采用 '+algo+'，逐页访问 '+[...str].join(' ')+'。'+rule+ask,ans+'。','三框轨迹按槽号记录：'+r.after.join(' → ')+'。逐次结果：'+r.marks.join(' ')+'，累计 '+r.faults+' 次缺页。','首次填空也是缺页，但只有所有框都满时才发生替换。',a>1?3:2)
 }
 const traces=[[49,[2,75,98,39,11,65]],[50,[90,88,82,38,31,24]],[35,[40,48,8,30,80,60]],[62,[95,27,63,46,61,85]],[5,[44,23,54,73,11]],[75,[12,24,56,38,22]]]
 for(const [j,[start,requests]] of traces.entries())for(const [i,algo] of ['FCFS','SSTF','SCAN','LOOK','C-SCAN'].entries()){
  const asc=j%2===0,dir=asc?1:-1,edge=asc?99:0
  const low=requests.filter(x=>(x-start)*dir<0).sort((x,y)=>(x-y)*dir)
  const high=requests.filter(x=>(x-start)*dir>0).sort((x,y)=>(x-y)*dir)
  const pending=[...requests]
  const path=[start]
  if(i===0)path.push(...pending)
  else if(i===1)while(pending.length){const h=path.at(-1);pending.sort((x,y)=>Math.abs(x-h)-Math.abs(y-h)||x-y);path.push(pending.shift())}
  else {
   path.push(...high)
   if(low.length){
    if(i!==3)path.push(edge)
    if(i===4)path.push(99-edge,...low)
    else path.push(...low.reverse())
   }
  }
  const sequence=path.slice(1).filter(v=>requests.includes(v))
  const dist=path.slice(1).map((v,k)=>Math.abs(path[k]-v))
  const total=sum(dist)
  const [question,ans]=[
   ['写出服务顺序并求总移动量。',sequence.join(' → ')+'，总移动 '+total+' 道'],
   ['从起点累计移动多少道才能服务到 31 号磁道？','累计 '+sum(dist.slice(0,path.indexOf(31)))+' 道，服务序号为 '+(sequence.indexOf(31)+1)],
   ['哪一步移动的距离最长？列出所有并列的相邻停靠点。','最长 '+Math.max(...dist)+' 道，'+dist.flatMap((d,k)=>d===Math.max(...dist)?[path[k]+'→'+path[k+1]]:[]).join('、')],
   ['机械移动每道 0.2 ms，每个请求另付固定 1 ms，总耗时多少？',fmt(total*0.2+requests.length)+' ms，其中移动耗时 '+fmt(total*0.2)+' ms'],
   ['请求都在初始位置同一侧，平均每个请求移动几道？',fmt(total/requests.length)+' 道，分母是 '+requests.length+' 个请求'],
   ['以移动一道用时 1、服务本身不花时间计算，请求的平均完成时间是多少？',fmt(sum(sequence.map(x=>sum(dist.slice(0,path.indexOf(x)))))/sequence.length)+'，各次完成时刻为 '+sequence.map(x=>sum(dist.slice(0,path.indexOf(x)))).join('、')]
  ][j]
  const rule=['按给出的请求顺序服务。','各步就近，距离相同先选小磁道号。','先到物理端点才反向。','本方向无剩余请求即反向。','只单向服务，到端点后回到另一端，计入全部空返距离。'][i]
  put('寻道推演',3,algo+' · '+['总路程','到达时刻','最长移动','服务成本','单侧请求','完成均值'][j],
    '磁道 0 至 99，磁头在 '+start+'，请求依次入队 '+requests.join('、')+'，调度前均已到齐。用 '+algo+'，'+(i>1?'初始向'+(asc?'高':'低')+'号方向，':'')+'处理完最后一项即停。'+rule+question,ans+'。',
    '磁头路径 '+path.join(' → ')+'。各段距离 '+dist.join(' + ')+' = '+total+'，依次服务 '+sequence.join('、')+'。','先写完整移动路径，再看问题要单段、累计还是均值。',i>=2?3:2)
 }
 freeSpace()
 safety()
}

function freeSpace(){
 const trials=[
  [[17,10,20],[10,12,16]],
  [[12,30,8,16],[8,12,22]],
  [[10,11,12],[6,6,6,8]],
  [[11,7,18,14],[8,4,6]],
  [[13,16,9],[13,4,9,12]],
  [[10,20,25],[15,10,5]],
  [[12,25,13],[6,10,11]],
  [[16,9,8,7],[5,7,4,6]],
  [[28,28,10],[10,16,7,11]],
  [[11,22,19],[11,12,9,15]]
 ]
 for(const [j,[holes,demand]] of trials.entries())for(const [i,rule] of ['首次适应','最佳适应','最坏适应'].entries()){
   const available=[...holes],chosen=[],log=[],ends=[]
   for(const amount of demand){
     let idx=-1
     for(const [k,space] of available.entries()){
       if(space<amount)continue
       if(idx<0||i===1&&space<available[idx]||i===2&&space>available[idx])idx=k
     }
     if(idx>=0)available[idx]-=amount
     const dest=idx===-1?'失败':'块'+(idx+1)
     log.push(amount+'→'+dest+'，剩余 ['+available+']')
     chosen.push(dest)
     ends.push([...available])
   }
   const fail=chosen.indexOf('失败'),nfail=chosen.filter(v=>v==='失败').length
   const largest=Math.max(...available),remain=sum(available)
   const [ask,ans]=[
    ['每次选择哪块？','依次为 '+chosen.join('、')],
    ['哪些请求成功？累计分配多少？','结果 '+chosen.join('、')+'，累计 '+(sum(holes)-remain)],
    ['若发生首次失败，当时总空闲量足够吗？指出原因。',fail<0?'未失败':'第 '+(fail+1)+' 次失败，当时仍空闲 '+sum(ends[fail])+'，最大块 '+Math.max(...ends[fail])+(sum(ends[fail])>=demand[fail]?'，总量够但外部碎片阻碍分配':'，总量也不足')],
    ['最后还容得下的最大单个请求是多少？哪块可以承担？','最大 '+largest+'，可用块编号 '+available.flatMap((v,i)=>v===largest?[i+1]:[]).join('、')],
    ['哪些原始空洞已恰好耗尽？有几次请求失败？','耗尽的块编号为 '+(available.flatMap((v,i)=>!v?[i+1]:[]).join('、')||'无')+'，失败 '+nfail+' 次'],
    ['结束后追加 16，现状和允许彻底紧凑后的结果如何？','目前'+(largest>=16?'能':'不能')+'满足，紧凑后'+(remain>=16?'能':'不能')+'满足。总空闲 '+remain+'，最大连续 '+largest],
    ['所有成功分配中有几次复用了先前切分的余块？','共 '+chosen.filter((v,k)=>v!=='失败'&&chosen.indexOf(v)<k).length+' 次，块选择为 '+chosen.join('、')],
    ['若把总空闲减去最大空洞作为分散量，最终此值是多少？',remain+' − '+largest+' = '+(remain-largest)],
    ['第一项占用了哪块？最终仍有几块能单独接纳 8？','先选 '+chosen[0]+'，最终有 '+available.filter(v=>v>=8).length+' 块可接纳 8'],
    ['处理到第三项后，剩余量最大的块有多大？再处理最后一项后成功分配总量多少？','第三项后最大 '+Math.max(...ends[2])+'，最后累计分配 '+(sum(holes)-remain)]
   ][j]
   put('连续分配推演','vm-freespace',rule+' · '+['分配位置','总分配量','失败诊断','单次上限','耗尽情况','紧凑效果','余块复用','分散程度','等长块','中间状态'][j],
    '按地址递增有不相邻空洞 ['+holes+']，从 1 编号。采用'+rule+'依次请求 ['+demand+']，单位均为 KiB。平局取低地址，切分保留原编号，失败跳过，不主动紧凑。'+ask,ans+'。','逐次处理（单位 KiB）：'+log.join('；')+'。','每一步都按当时的剩余长度比较，并区分总量和最大连续量。',2)
 }
}
function safety(){
 const tasks=[
  [[1,1],[[1,0],[1,1],[0,2]],[[0,1],[2,0],[1,1]],2,[1,0]],
  [[0,1],[[2,0],[1,1],[0,1]],[[0,0],[1,1],[2,0]],1,[0,1]],
  [[1,0],[[0,2],[1,0],[1,1]],[[2,0],[0,1],[1,1]],0,[1,0]],
  [[1,1],[[1,0],[0,1],[2,0],[0,2]],[[1,1],[2,0],[0,2],[1,2]],1,[1,0]],
  [[0,0],[[1,1],[0,2],[1,0]],[[0,1],[1,0],[1,2]],0,[0,1]]
 ]
 const combine=(a,b,f)=>a.map((x,i)=>x+b[i]*f)
 const plus=(a,b)=>combine(a,b,1),minus=(a,b)=>combine(a,b,-1)
 const can=(a,b)=>a.every((n,i)=>n<=b[i]),v=a=>'('+a.join(',')+')',id=i=>'ABCD'[i]
 for(const [j,[work,held,need,app,req]] of tasks.entries()){
  const indexes=held.map((_,i)=>i)
  const solve=(w,h=held,n=need,rest=indexes)=>{
   if(!rest.length)return ['']
   return rest.flatMap(i=>can(n[i],w)?solve(plus(w,h[i]),h,n,rest.filter(k=>k!==i)).map(s=>id(i)+s):[])
  }
  const yes=solve(work)
  const able=indexes.filter(i=>can(need[i],work)).map(id)
  const legal=can(req,work)&&can(req,need[app])
  const trial=legal?solve(minus(work,req),held.map((a,i)=>i===app?plus(a,req):a),need.map((a,i)=>i===app?minus(a,req):a)):[]
  const extra=[]
  let minimum
  for(let r=0;r<=8&&!extra.length;r++)for(let k=0;k<=r;k++){
    const inc=[k,r-k]
    const path=solve(plus(work,inc))
    if(path.length){minimum=r;extra.push(v(inc)+' 可按 '+path[0])}
  }
  assert(extra.length)
  const max=held.map((h,i)=>plus(h,need[i]))
  const total=held.reduce(plus,work)
  const list=indexes.map(i=>id(i)+' 持有 '+v(held[i])+'，上限 '+v(max[i])).join('；')
  const base='两类可复用资源 X、Y，向量按此顺序。当前可用 '+v(work)+'，'+list+'。按银行家算法且不增加其他请求，'
  const reasoning='剩余需求为 '+indexes.map(i=>id(i)+v(need[i])).join('，')+'。安全检查时能满足者模拟结束，每步加回该任务原持有量。'
  const paths='原状态可行次序：'+(yes.join('、')||'无')+'。'
  const tests=[
   ['重建总量','系统两类资源总量及每个任务尚可提出的最大需求各是多少？','总量 '+v(total)+'，剩余需求 '+need.map((a,i)=>id(i)+v(a)).join('，'),'系统总量等于可用量加所有已分配量，剩余需求是各自上限减已分配。'],
   ['首个任务','哪些任务一开始就能拿齐所需资源完成？若有多个，模拟字母序最早者完成后的可用量。',able.length?'可选 '+able.join('、')+'，先完成 '+able[0]+' 后可用 '+v(plus(work,held['ABCD'.indexOf(able[0])])):'当前没有一个任务能保证拿齐资源完成',reasoning],
   ['枚举安全序列','共有多少种安全完成次序？请全部列出。','共 '+yes.length+' 种。'+paths,reasoning],
   ['试分配','若 '+id(app)+' 眼下额外请求 '+v(req)+'，应立即批准吗？',!legal?'不批准，已超过当前可用量或超过其剩余声明':trial.length?'可批准，试分配后可按 '+trial[0]+' 完成':'暂不批准，试分配后无法找到保证完成的序列',reasoning+(legal?'试分配后可用 '+v(minus(work,req))+'，申请者剩余需求降为 '+v(minus(need[app],req))+'。':'先逐项检查合法性。')],
   ['最少增量','允许临时增加资源且需求上限不变，至少追加多少个单位（X 与 Y 数量之和）才能进入安全状态？给出分配方式。',extra.join('，')+'。最少追加 '+minimum+' 个单位',reasoning+'按追加总量从零递增，同一总量枚举 X、Y 的拆分。'+paths]
  ]
  for(const [k,[title,ask,ans,reason]] of tests.entries())put('安全状态推演',1,title+' · '+['双起点','提前满足','Y 类用尽','四任务','无空闲'][j],base+ask,ans.replace(/。$/,'')+'。',reason,'先列 Need = Max − Allocation。判断能否完成，要逐分量比较。',k<2?2:3)
 }
}

function netLab(){
 const ipv=n=>[24,16,8,0].map(k=>(n>>>k)&255).join('.')
 const asNum=ip=>ip.split('.').reduce((v,b)=>v*256+(+b),0)
 const cidr=[
  ['双主机小网段','192.168.1.6',30,1,3],
  ['跨第三字节的办公网','10.8.127.250',20,3,500],
  ['恰在网络起点','172.16.32.0',19,4,1022],
  ['末地址的归属','192.168.9.255',23,2,200],
  ['末字节高位','192.168.45.193',26,2,14],
  ['跨第二字节的园区','10.147.5.9',12,6,65535],
  ['全零主机字段','172.29.0.0',16,1,30000],
  ['两段等长半网','192.168.9.127',25,1,63],
  ['非整字节边界','10.0.0.15',27,3,2],
  ['第三字节对齐','172.16.21.0',22,5,30]
 ]
 for(const [j,[tag,ip,p,k,want]] of cidr.entries()){
  const n=asNum(ip),size=2**(32-p),base=n-n%size,end=base+size-1
  const mask=ipv(2**32-size)
  const category=n===base?'网络地址':n===end?'广播地址':'普通主机地址'
  const sub=size/(2**k),subbase=n-n%sub
  const range='该块始于 '+ipv(base)+'，终于 '+ipv(end)+'。'
  const hint='使用普通 IPv4 子网约定，网络和广播地址不分配给主机。'
  const compare=[end-1,base+18,end+2,base-2,end-1,end+5,base+256,end-2,base+20,base-10][j]
  const cases=[
   ['边界判断','求十进制掩码、网络地址、定向广播地址，并判断给定地址能否作主机地址。','掩码 '+mask+'。'+range+'给定地址是'+category+'。','主机部分有 '+(32-p)+' 位。把这些位全部清零得到网络地址，全部置一得到广播地址。'],
   ['直连判断','接口配置为该前缀中第一个可分配地址。要发往的主机地址 '+ipv(compare)+' 在本子网范围内吗？仅有该直连路由和默认路由、ARP 缓存为空时，应解析目标本身还是默认网关的 MAC？假定下一跳可达。',compare<base||compare>end?'目标不在本前缀，应先解析默认网关的 MAC。':'目标同网，解析目标本身的 MAC。',range+'接口地址为 '+ipv(base+1)+'。先检查是否本地地址，再判断是否直连。'],
   ['等长切分','把原网络再等分成 '+2**k+' 段，给定地址落入从 1 算起的第几段？写出新前缀。','第 '+(1+(subbase-base)/sub)+' 段，'+ipv(subbase)+'/'+(p+k)+'。',range+'子网位增加 '+k+' 位，每段 '+sub+' 个地址。相对偏移 '+(n-base)+' 整除段长后再加一。'],
   ['容量取舍','把原网络等分为 '+2**k+' 个子网，每个都要容纳 '+want+' 个可分配地址，能满足吗？不考虑 /31 和 /32 的特殊用法。','每段可分配 '+(sub-2)+' 个地址，'+(sub-2>=want?'能满足，剩余 '+(sub-2-want):'不能满足，缺少 '+(want+2-sub))+' 个。','原块含 '+size+' 个地址，每段有 '+sub+' 个。每个子网都要独立扣除两个保留地址。'],
   ['路由聚合','与原网络等长且恰能无空洞聚成它的上一级前缀的另一段是哪段？写出聚合后的 CIDR。','另一段为 '+ipv(base%(2*size)?base-size:base+size)+'/'+p+'，汇总为 '+ipv(base-base%(2*size))+'/'+(p-1)+'。','聚合需地址相邻且父块对齐。父块大小 '+(size*2)+' 个地址，子块编号为 '+Math.floor(base/size)+'，偶数与后一段配对，奇数与前一段配对。']
  ]
  for(const [name,ask,ans,why] of cases)put('IPv4 前缀推演',10,name+' · '+tag,'给定 IPv4 地址与前缀 '+ip+'/'+p+'。'+ask,ans,why,hint,name==='边界判断'?1:2)
 }
 const routes=[
  ['单条长距离链路',1200,10,[[12,20]]],
  ['先慢后快',1500,20,[[6,3],[24,1]]],
  ['先快后慢',1000,8,[[40,7],[4,3]]],
  ['各跳同速',500,10,[[2,2],[2,4],[2,1]]],
  ['中间窄链路',1000,25,[[8,3],[2,7],[16,1]]],
  ['并列瓶颈',1250,7,[[5,2],[20,1],[5,10]]],
  ['四跳长路径',900,40,[[12,1],[18,2],[36,4],[6,3]]]
 ]
 for(const [tag,bytes,n,links] of routes){
   const tx=links.map(([r])=>8*bytes/(r*1000)),prop=sum(links.map(a=>a[1])),gap=Math.max(...tx),single=sum(tx)+prop,total=single+gap*(n-1)
   const base='连续发送 '+n+' 个等长分组，每个 '+bytes+' 字节（含 40 字节非业务开销）。各跳（速率 Mbps，单向传播 ms）依次为 '+links.map(a=>'('+a+')').join('、')+'。中间路由器完整收包再转发，允许逐跳并行，不计处理与其他流量，不丢包。'
   const txwhy='各跳发送耗时为 '+tx.map(fmt).join('、')+' ms，传播总计 '+prop+' ms。'
   const tests=[
    ['首包交付','从开始到首个完整分组抵达目的地需要多长时间？',fmt(single)+' ms。',txwhy+'首包还未形成流水，须相加全部发送与传播耗时。'],
    ['流水交付','全部分组完成交付需要多长时间？',fmt(total)+' ms。',txwhy+'首包用时 '+fmt(single)+' ms，此后每隔最慢一跳的发送时间 '+fmt(gap)+' ms 再收到一包。'],
    ['业务吞吐','从第一个比特发出到全部到齐，业务净吞吐率是多少 Mbps？',fmt((bytes-40)*n*8/(total*1000))+' Mbps。','流水总耗时 '+fmt(single)+' + '+(n-1)+' × '+fmt(gap)+' = '+fmt(total)+' ms。分子只计 '+n*(bytes-40)*8+' 个业务比特。'],
    ['停等对照','若改为每发一包就等该包确认，确认沿原路返回且发送耗时为零，最后一包抵达目的地比原流水方案晚多少？',fmt((n-1)*(single+prop-gap))+' ms。',txwhy+'停等时发包间距为 '+fmt(single+prop)+' ms，流水交付间距为 '+fmt(gap)+' ms。只比较后 '+(n-1)+' 个间隔。'],
    ['链路升级','只把第一跳的速率提高一倍，其他条件不变，全部包的交付时间减少多少？',fmt(tx[0]/2+(n-1)*(gap-Math.max(tx[0]/2,...tx.slice(1))))+' ms。',txwhy+'首包节约 '+fmt(tx[0]/2)+' ms。流水间隔从 '+fmt(gap)+' ms 变为 '+fmt(Math.max(tx[0]/2,...tx.slice(1)))+' ms，还要乘后续包数。']
   ]
   for(const [name,ask,ans,why] of tests)put('链路时延推演',9,name+' · '+tag,base+ask,ans,why,'每跳发送时延等于比特数除以比特率。首包与后续稳态要分开算。',name==='首包交付'?2:3)
 }
 const tcp=[
  ['乱序到达',100,[ [0,4],[8,4],[4,4],[12,2] ]],
  ['重复数据',999,[ [0,5],[0,5],[5,2],[3,6] ]],
  ['开头缺失',3000,[ [3,4],[8,3],[0,3],[7,1] ]],
  ['交叠覆盖',21,[ [0,8],[10,4],[6,6],[13,7] ]],
  ['双重缺口',300,[ [2,5],[10,3],[0,2],[12,4] ]],
  ['跨越回绕点',4294967292,[ [0,4],[7,6],[4,4],[13,1] ]]
 ]
 for(const [tag,start,ranges] of tcp){
   const seq=v=>(start+v)%2**32
   let next=0,duplicates=0
   const got=new Set(),acks=[],newBytes=[],queued=[]
   for(const [off,len] of ranges){
     const before=next
     for(let k=off;k<off+len;k++){if(got.has(k))duplicates++;got.add(k)}
     while(got.has(next))next++
     acks.push(seq(next));newBytes.push(next-before);queued.push(got.size-next)
   }
   const question='某 TCP 方向最初期望序号 '+start+'。依次收到（起始序号，数据字节数）'+ranges.map(([off,len])=>'('+seq(off)+','+len+')').join('、')+'。重叠内容一致，全部在接收窗口内，缓存所有乱序数据，每段立即累计确认，无 SYN 或 FIN。'
   const why='相对初始序号的半开区间依次为 '+ranges.map(([off,len])=>'['+off+','+(off+len)+')').join('、')+'。'
   const tests=[
    ['累计 ACK','分别发出哪些累计确认号？',acks.join(' → ')+'。',why+'确认号指向连续前缀的下一字节，序号按 2³² 回绕。'],
    ['交付节奏','若应用总是立即取走全部按序数据，每次到达分别新增多少可交付字节？',newBytes.join('、')+' 字节。',why+'只有连续前缀的增长量能立即交付，补洞可使此前缓存的部分同时就绪。'],
    ['重复计费','到最后，有多少不同的数据字节真正到达？所有收到的载荷里有多少字节是重复的？','不同字节 '+got.size+'，重复 '+duplicates+'。',why+'合并区间后得到不同字节数。原载荷总长度 '+sum(ranges.map(a=>a[1]))+'，减去并集长度即重复部分。'],
    ['乱序缓存','应用立即取走所有按序字节。每段处理完成后，仍需缓存的乱序字节数分别是多少？',queued.join('、')+'，峰值 '+Math.max(...queued)+' 字节。',why+'在各步已收到的不同字节数中，逐次扣除从起点连续的前缀长度。'],
    ['收尾判断','假设原数据恰好有 20 字节，紧接其后还有一个 FIN。收到当前四段后，如需把数据补齐再确认 FIN，还缺几字节数据？所有内容到齐后确认号是多少？','还缺 '+(20-got.size)+' 字节数据，最终确认号为 '+seq(21)+'。',why+'现有不同字节共 '+got.size+'。数据补到 20 字节后，FIN 再占一个序号。']
   ]
   for(const [k,ask,ans,why2] of tests)put('TCP 序号推演',9293,k+' · '+tag,question+ask,ans,why2,'把每段换成相对起点的字节区间，注意有序前缀、重复和缺口。',3)
 }
 const datagrams=[['恰好装下',1480,20,1500],['超出一个字节',1481,20,1500],['末片对齐',2960,20,1500],['小 MTU',4000,20,576],['带可复制选项',2001,24,1024],['不整齐的 MTU',2345,20,999]]
 for(const [tag,len,h,mtu] of datagrams){
  const limit=Math.floor((mtu-h)/8)*8,frags=[]
  let left=len
  while(left>0){
   const part=left+h<=mtu?left:limit
   frags.push({part,off:(len-left)/8,mf:+(part!==left)})
   left-=part
  }
  const b='IPv4 原始载荷 '+len+' 字节，首部 '+h+' 字节，出接口 MTU '+mtu+'。允许分片，各片首部等长，非末片尽可能装满，能直接传输则不拆分。'
  const why='可用载荷空间 '+(mtu-h)+' 字节，非末片若出现，必须装入不超过它的 8 的倍数，最大 '+limit+' 字节。'
  const tests=[
    ['载荷划分','输出几个 IP 包？按顺序列出载荷长度。',frags.length+' 个，依次为 '+frags.map(x=>x.part).join('、')+' 字节。',why+'末片可直接使用全部剩余可用空间。'],
    ['重组定位','每个输出 IP 包的分片偏移字段和 MF 位各是多少？',frags.map(x=>'('+x.off+','+x.mf+')').join('、')+'，括号中依次为偏移、MF。',why+'偏移按此前载荷字节数除以 8，只有最后一个输出包的 MF 为零。'],
    ['额外开销','本跳 IP 层总发送字节数及相比原包增加的字节数是多少？','共 '+(len+h*frags.length)+' 字节，增加 '+(h*(frags.length-1))+' 字节。',why+'共需 '+frags.length+' 个首部，原始载荷只累计一次。'],
    ['末片边界','最后发出的 IP 包覆盖原载荷的哪个字节范围（从 0 起，含首尾）？其总长度字段是多少？','第 '+frags.at(-1).off*8+' 到 '+(len-1)+' 字节，总长度 '+(frags.at(-1).part+h)+'。',why+'最后一段起点等于原载荷长减末段长 '+frags.at(-1).part+'，总长度另加首部。'],
    ['禁止分片','若改为设置 DF，能否经此接口原样转发？若要保证不分片，原载荷最少减少多少字节？',len+h<=mtu?'可以，减少 0 字节。':'无法直接转发，载荷至少减少 '+(len+h-mtu)+' 字节。','不分片时只需满足原始总长度 '+(len+h)+' 不大于链路 MTU '+mtu+'，无须把唯一载荷长度向下取整到 8 的倍数。']
  ]
  for(const [name,ask,ans,why2] of tests)put('IPv4 分片推演',791,name+' · '+tag,b+ask,ans,why2,'先从 MTU 扣除 IP 首部，分片偏移按 8 字节为单位。',2)
 }
}

function dbLab(){
 // Execute the displayed queries on fresh in-memory SQLite tables. No user SQL is loaded.
 const db=new DatabaseSync(':memory:')
 const val=x=>x===null?'NULL':String(x)
 const dump=rows=>rows.length?rows.map(row=>'('+row.map(val).join(', ')+')').join('、'):'空结果（0 行）'
 const query=sql=>db.prepare(sql).all().map(row=>Object.values(row))
 const sqlTask=(topic,ref,tag,head,sql,why,hint,level=2)=>{
  const rows=query(sql)
  put(topic,ref,tag,head+'\n在 SQLite 3.45+ 中逐行写出下列查询的结果，列顺序按 SELECT 指定。\n'+sql,
    dump(rows)+'。',why+' 最终返回 '+rows.length+' 行。',hint,level)
 }
 db.exec('CREATE TABLE t(id INTEGER PRIMARY KEY, g INTEGER, v INTEGER); CREATE TABLE a(k INTEGER); CREATE TABLE b(k INTEGER)')
 const sets=[
   ['重复与缺失',[[1,1,4],[2,1,4],[3,2,null],[4,2,1],[5,2,3]]],
   ['空键分组',[[1,null,3],[2,1,0],[3,null,3],[4,1,-1],[5,3,5]]],
   ['整组未知',[[1,2,null],[2,2,null],[3,1,5],[4,1,1],[5,1,1]]],
   ['相反数',[[1,1,-2],[2,2,6],[3,1,2],[4,2,-6],[5,3,0]]],
   ['同组并列',[[1,3,3],[2,3,3],[3,3,1],[4,3,null],[5,3,4],[6,3,1]]]
 ]
 const fill=(t,rows)=>{
  db.exec('DELETE FROM '+t)
  for(const row of rows)db.prepare('INSERT INTO '+t+' VALUES ('+row.map(()=>'?').join(',')+')').run(...row)
 }
 const expressions=[
  ['SQL 空值推演','sqlexpr','不等与缺失','SELECT id FROM t WHERE v <> 3 OR v IS NULL ORDER BY id','v 不等于 3 的非空记录通过第一分支，缺失的值靠第二分支保留。','比较 NULL 的结果通常是未知，OR 的另一侧为真时整体就为真。'],
  ['SQL 空值推演','sqlexpr','多级备选','SELECT id, COALESCE(NULLIF(v,0),g,-1) AS chosen FROM t ORDER BY id','先把 0 变成 NULL，再依次取处理后的 v、g 或固定值 −1，普通负数仍是有效值。','从最内层 NULLIF 开始，逐项检查哪个参数最先非空。'],
  ['SQL 空值推演','sqlexpr','条件优先级','SELECT id, CASE WHEN v >= 3 THEN 9 WHEN v > 0 THEN 5 WHEN v IS NULL THEN 1 ELSE 0 END AS grade FROM t ORDER BY id','CASE 只取第一个满足条件的分支。较大的正数在进入第二分支之前就已返回，空值有单独分支。','不要为同一个值把所有命中的结果加起来。'],
  ['SQL 空值推演','sqlexpr','三值排除','SELECT id FROM t WHERE g NOT IN (SELECT g FROM t WHERE v >= 3) ORDER BY id','先列出 v 至少为 3 的记录所对应的 g，再对外层逐行排除。集合中有 NULL 时，非匹配的普通值也不能使 NOT IN 为真。','展开为一组不等式的 AND，注意未知值。'],
  ['SQL 空值推演','sqlexpr','闭区间','SELECT id FROM t WHERE COALESCE(v,0) BETWEEN 0 AND 3 AND id % 2 = 1 ORDER BY id','空值先替换为零，再检查两端均包含的数值区间，最后保留奇数编号。','BETWEEN 的两个端点都参与匹配。'],
  ['SQL 分组推演','sqlite','计数口径','SELECT g, COUNT(*) AS n, COUNT(v) AS present, COUNT(DISTINCT v) AS kinds FROM t GROUP BY g ORDER BY g','三个计数依次包括全部行、非空值、不同的非空值。分组键为 NULL 的记录形成同一组。','对每组先画三列，分别记录行数、有效值数和去重数。'],
  ['SQL 分组推演','sqlite','先筛明细','SELECT g, SUM(v) AS total FROM t WHERE v > 0 GROUP BY g HAVING SUM(v) >= 4 ORDER BY g','先丢弃非正数和空值，对剩下的组求和，再剔除总和小于 4 的组。','WHERE 先于 GROUP BY，HAVING 检查组级结果。'],
  ['SQL 分组推演','sqlite','分母选择','SELECT g, ROUND(AVG(v),2) AS raw, ROUND(AVG(COALESCE(v,0)),2) AS filled FROM t GROUP BY g ORDER BY g','直接 AVG 跳过空值，全空组返回 NULL。先补零则分母是整个组的行数。按数值比较即可，末尾的 0 可省略。','把组内两种平均数的分母分别列出。'],
  ['SQL 分组推演','sqlite','条件计数','SELECT g, SUM(CASE WHEN v >= 3 THEN 1 ELSE 0 END) AS n FROM t GROUP BY g ORDER BY g','满足阈值的记录贡献 1，其余包括 NULL 都贡献 0。没有匹配值的已有分组仍会显示。','先按条件把每行映射为 0 或 1，再求和。'],
  ['SQL 分组推演','sqlite','空集聚合','SELECT COUNT(*) AS n, SUM(v) AS total, COALESCE(MAX(v),-1) AS largest FROM t WHERE g = 2 AND v < 2','没有 GROUP BY 时即便没有匹配行，聚合查询也返回一行。COUNT 可为 0，SUM 和 MAX 在无有效值时为 NULL，最后对 MAX 应用缺省值。','先检查筛选后是否有有效值，别把空结果和一行空值混淆。'],
  ['SQL 窗口推演','sqlwindow','竞赛与密集名次','SELECT id, RANK() OVER (ORDER BY v DESC) AS r, DENSE_RANK() OVER (ORDER BY v DESC) AS d FROM t ORDER BY id','降序中空值排在最后。同值共享名次，RANK 计入前方并列行所占位置，DENSE_RANK 只数不同值。最后按 id 展示。','先按 v 计算名次，再恢复输出顺序。'],
  ['SQL 窗口推演','sqlwindow','分组冠军','WITH r AS (SELECT id,g,ROW_NUMBER() OVER (PARTITION BY g ORDER BY v DESC,id) AS n FROM t) SELECT id,g FROM r WHERE n=1 ORDER BY id','每个 g 独立编号。先取最大的非空 v，同分选较小的 id，全空组也保留编号最小者。','窗口的 ORDER BY 与最终结果的 ORDER BY 作用不同。'],
  ['SQL 窗口推演','sqlwindow','相邻观测','SELECT id, LAG(v,1,-9) OVER (PARTITION BY g ORDER BY id) AS prev FROM t ORDER BY id','每组第一行没有前驱，使用 −9。前驱存在但 v 恰好为空时返回 NULL，不会套用缺行的默认值。','按 g 分列，每列内按编号向前看一行。'],
  ['SQL 窗口推演','sqlwindow','移动小计','SELECT id, SUM(v) OVER (ORDER BY id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS s FROM t ORDER BY id','窗口只包括当前及紧邻的前一行，不按 g 分组。SUM 忽略 NULL，两行都没有有效值时返回 NULL。','第一行只有一个参与者，其后最多两个。'],
  ['SQL 窗口推演','sqlwindow','并列累计','SELECT id, COUNT(*) OVER (ORDER BY v RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS c FROM t ORDER BY id','本例升序中 NULL 在前，RANGE 到当前行会包含相同排序值的所有同行。每项计数等于该同行组的最后位置。','把同一 v 的行合在一起计算累计人数。']
 ]
 for(const [tag,rows] of sets){
   fill('t',rows)
   const head='整数表 t(id,g,v)，id 为主键，全部数据为 '+dump(rows)+'。'
   for(const [topic,ref,name,sql,why,hint] of expressions){
     const explain=name==='三值排除'?why+'内层结果按 id 列出为 '+dump(query('SELECT g FROM t WHERE v>=3 ORDER BY id'))+'。':why
     sqlTask(topic,ref,name+' · '+tag,head,sql,explain,hint,topic.includes('窗口')?3:2)
   }
 }
 const joins=[
  ['一对多',[1,2,3],[2,2,3,4]],
  ['双方重复',[1,1,2,3],[1,1,2,2]],
  ['空键两侧',[null,1,2,2],[null,2,3]],
  ['右侧空表',[1,2,2,null],[]],
  ['互不相交',[1,3,3],[2,2,4,null]]
 ]
 const formulas=[
   ['SQL 连接推演','匹配乘积','SELECT a.k, COUNT(*) AS n FROM a JOIN b ON a.k=b.k GROUP BY a.k ORDER BY a.k','每个非空键贡献左右出现次数之积，不匹配的键没有结果行。','先写出两侧按键的频数。'],
   ['SQL 连接推演','补空后计数','SELECT a.k, COUNT(*) AS n, COUNT(b.k) AS matches FROM a LEFT JOIN b ON a.k=b.k GROUP BY a.k ORDER BY a.k','没有匹配的每个左表行也会保留一次。COUNT(*) 数到该行，COUNT(b.k) 不计补出来的 NULL。','对每个左表行至少保留一个结果位置。'],
   ['SQL 连接推演','空键可比','SELECT COUNT(*) AS n FROM a JOIN b ON a.k IS b.k','SQLite 的 IS 会把两侧的 NULL 判为相同，非空键按相等配对。即使结果集为空，COUNT 也返回一个数。','普通等号不匹配两个空值，这里用的是 IS。'],
   ['SQL 连接推演','外连后过滤','SELECT a.k, b.k AS other FROM a LEFT JOIN b ON a.k=b.k WHERE b.k >= 2 ORDER BY a.k','先按键配对。补空行无法通过 WHERE，保留下来的每一对都要输出，重复键不自动去重。','先判断 WHERE 能否保留未匹配的行。'],
   ['SQL 连接推演','外连前过滤','SELECT a.k, b.k AS other FROM a LEFT JOIN b ON a.k=b.k AND b.k >= 2 ORDER BY a.k','限制写进 ON 只改变哪些右表行能够匹配。即使没有满足条件的右表值，对应左表行依然保留。','比较条件在 ON 和 WHERE 时的执行阶段。'],
   ['SQL 集合推演','去重并集','SELECT k FROM a UNION SELECT k FROM b ORDER BY k','两侧拼接后对整行去重，多处 NULL 在集合去重中归为一个值。升序时空值在前。','用一份集合登记出现过的取值。'],
   ['SQL 集合推演','保留重复','SELECT k, COUNT(*) AS n FROM (SELECT k FROM a UNION ALL SELECT k FROM b) GROUP BY k ORDER BY k','UNION ALL 不删除重复值。合并后相同 k 的总次数为两边次数之和，空值也组成一个分组。','先拼接，后分组，不要预先去重。'],
   ['SQL 集合推演','共同成员','SELECT k FROM a INTERSECT SELECT k FROM b ORDER BY k','只取两边都出现的值，默认去重。集合运算将双方都出现的 NULL 作为共同值处理。','集合交集与基于等号的内连接不同。'],
   ['SQL 集合推演','左侧差集','SELECT k FROM a EXCEPT SELECT k FROM b ORDER BY k','从左侧不同值中剔除右侧曾出现的值。集合去重语义下，右侧的 NULL 可以排除左侧的 NULL。','固定差集方向，按集合而非行对计算。'],
   ['SQL 集合推演','相关反连接','SELECT k FROM a WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.k=a.k) ORDER BY k','对每一条左记录判断右边有无相等项。普通等号不能匹配 NULL，未被匹配的左侧重复行仍分别保留。','内层只问是否存在，外层没有 DISTINCT。']
 ]
 for(const [tag,a,b] of joins){
  fill('a',a.map(x=>[x])); fill('b',b.map(x=>[x]))
  const head='整数表 a(k) 的值依次为 ['+a.map(val).join(', ')+']，b(k) 的值为 ['+b.map(val).join(', ')+']。空列表表示没有行，允许重复和 NULL。'
  for(const [topic,name,sql,why,hint] of formulas)sqlTask(topic,'sqlite',name+' · '+tag,head,sql,why,hint,topic.includes('连接')?3:2)
 }
 const steps=[
  ['部分撤销','SAVEPOINT p; UPDATE t SET v=v+5 WHERE id<=2; ROLLBACK TO p; UPDATE t SET v=0 WHERE id=1; COMMIT;','回到 p 后两行加五都已撤销，之后仅首行被赋零。'],
  ['嵌套释放','UPDATE t SET v=5 WHERE id=3; SAVEPOINT p; DELETE FROM t WHERE id=2; SAVEPOINT q; UPDATE t SET v=9 WHERE id=1; RELEASE q; ROLLBACK TO p; COMMIT;','释放内层 q 不会独立提交。回到外层 p 撤销了删除与首行改写，第三行的早期赋值仍在。'],
  ['回滚外层','SAVEPOINT p; DELETE FROM t WHERE v IS NULL; UPDATE t SET v=7; RELEASE p; ROLLBACK;','显式 BEGIN 的事务尚在，释放保存点不使更改独立持久化，外层回滚恢复全部原值。'],
  ['重复回到保存点','SAVEPOINT p; DELETE FROM t; ROLLBACK TO p; UPDATE t SET v=8; ROLLBACK TO p; DELETE FROM t WHERE v<1; COMMIT;','回到 p 后保存点本身仍保留。两次临时更改均撤销，最后删除小于 1 的值，未知值未被条件命中。']
 ]
 for(const [tag,rows] of sets)for(const [name,actions,why] of steps){
   fill('t',rows)
   const sql='BEGIN; '+actions
   db.exec(sql)
   const final=query('SELECT id,v FROM t ORDER BY id')
   put('事务轨迹','sqlsavepoint',name+' · '+tag,'SQLite 整数表 t(id,g,v)，id 为主键，初始数据 '+dump(rows)+'。没有其他事务。执行以下语句后，按 id 升序列出仍存在的 (id,v)。\n'+sql,
     dump(final)+'。',why+' 最终有 '+final.length+' 条记录。','按顺序标出保存点，区分 ROLLBACK TO、RELEASE 和整个事务的 ROLLBACK。',3)
 }
 db.close()
}
for(subject of subjects){
 serial=1000
 concepts()
 ;({os:osLab,db:dbLab,net:netLab})[subject]()
 const cards=all.filter(c=>c.subject===subject)
 const counts={total:cards.length,topics:new Set(cards.map(c=>c.topic)).size,single:cards.filter(c=>c.choices).length}
 console.log(subject,counts)
 assert(counts.total>=475&&counts.topics>=15)
}
const merged=[...old,...all]
for(const field of ['id','q']){
 const seen=new Set()
 for(const c of merged){assert(!seen.has(c[field]),field+' repeated '+c[field]);seen.add(c[field])}
}
for(const c of all){
 for(const key of ['id','subject','topic','q','title','answer','explain','hint','url']){
   assert(typeof c[key]==='string'&&c[key].trim()&&!/undefined|NaN|Infinity|�/.test(c[key]),c.id+' '+key)
 }
 assert(c.url.startsWith('https://')&&URL.canParse(c.url),c.id+' '+c.url)
 assert([1,2,3].includes(c.level),c.id)
 if(c.choices){
   assert(!c.q.toLowerCase().includes(c.choices[c.correct].toLowerCase()),c.id+" answer in question")
   assert.equal(new Set(c.choices).size,4)
   assert(c.answer.startsWith(c.choices[c.correct]+'。'),c.id)
 }
}
fs.writeFileSync(here('../../bank/systems-extra.json'),JSON.stringify(all,null,2)+'\n')
