// Generate only the three supplementary decks. Run from any directory using Node.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=f=>JSON.parse(readFileSync(new URL('../../bank/'+f+'.json',import.meta.url),'utf8'))
const hot=data('hot'),base=data('base'),bank=[]
const costs=Object.fromEntries(readFileSync(new URL('hot-cost.txt',import.meta.url),'utf8').trim().split(/\r?\n/).map(l=>l.split(/ (.*)/).slice(0,2)))
const cases=readFileSync(new URL('hot-labs.txt',import.meta.url),'utf8').trim().split(/\r?\n/).map(l=>l.split('|'))
assert.equal(cases.length,100)
for(const [i,c] of hot.entries()){
 const [num,input,result,n,variant,solution]=cases[i]
 assert.equal('hot-'+num,c.id)
 assert.ok(costs[num])
 const lines=c.code.split('\n'),omitted=lines[+n].trim()
 assert.ok(omitted.length>=5)
 lines[n]=lines[n].replace(omitted,'【补全】')
 const [example,cost]=c.explain.split('\n\n')
 const add=(kind,q,answer,hint,explain,level)=>bank.push({
   id:'hot-'+(10001+bank.length),parent:c.id,subject:'hot',topic:c.topic,title:c.title+' · '+kind,
   q:'《'+c.title+'》'+q,answer,hint,explain:explain+'\n\n'+(kind==='变式'?'所附伪代码与复杂度对应原题，变式另行分析。\n':'')+cost,
   kind,level,code:c.code,url:c.url
 })
 add('推演',input+'？请写出关键中间状态或理由。',result+'。',c.hint,c.answer,c.level)
 add('代码填空','以下是核心伪代码片段，补全缺失的一行并解释作用。\n'+lines.join('\n'),omitted,c.hint,c.answer+'\n'+example,Math.min(3,c.level+1))
 add('变式',variant+'？',solution+'。','先与原条件比较。'+c.hint,'对照原题约束。'+c.answer,Math.min(3,c.level+1))
 add('复杂度','估算这段核心逻辑所在解法的时间与空间复杂度，并说明关键操作。\n'+c.code,cost+'\n'+costs[num],c.hint,example,Math.max(2,c.level))
}
const lab=(subject,topic,source,scenarios,problems)=>{
 const url=typeof source==='string'?source:base.find(c=>c.id===subject+'-'+source).url
 assert.equal(scenarios.length,5)
 assert.equal(problems.length,5)
 for(const [k,[title,prompt,guide,level=2]] of problems.entries()){
  for(const scene of scenarios){
   const [tag,statement,...solutions]=scene
   assert.equal(solutions.length,5)
   const solution=solutions[k]
   const [answer,analysis]=Array.isArray(solution)?solution:[solution,null]
   const [hint,rule]=guide.split('｜')
   const q=statement+'\n'+prompt
   const follow=(k+1)%solutions.length,alternate=solutions[follow]
   const check=Array.isArray(alternate)?alternate[0]:alternate
   const explain=rule+'\n'+(analysis||'同一组数据再看「'+problems[follow][0]+'」。'+problems[follow][1]+'\n'+check+'。')
   const reply=answer==='[]'?'没有符合条件的项目，结果为空。':typeof answer==='string'&&answer.startsWith('[')?title+'的结果为 '+answer:answer
   bank.push({id:subject+'-'+(1001+bank.filter(r=>r.subject===subject).length),subject,topic,
     title:title+' · '+tag,q,answer:String(reply),hint,explain,level,url})
  }
 }
}
const ds=(...args)=>lab('ds',...args),arch=(...args)=>lab('arch',...args)
const range=n=>Array.from({length:n},(_,i)=>i)
const join=a=>a.join(' → ')||'无'
const v=a=>'['+a.join(', ')+']'
const sum=a=>a.reduce((x,y)=>x+y,0)
const asc=(a,b)=>a-b
const swap=(a,i,j)=>{[a[i],a[j]]=[a[j],a[i]]}
const round=n=>+n.toFixed(4)
const count=(a,x)=>a.filter(y=>y===x).length

// One trace represents a distinct input structure. Every exercise can be answered independently.
const arrays=[
 ['已升序',[1,2,4,5,7,8,9]],['逆序',[8,7,6,5,4,3,2,1]],['重复键',[4,4,1,4,2,1]],['末端失序',[1,3,5,7,9,11,13,0]],['双峰交错',[2,7,1,9,0,6,3,8,4]]
]
ds('二分与秩',6,[
 ['内部缺口',[1,3,4,7,9],6],['重复段',[1,2,2,2,4,5],2],['空表',[],3],['超过末尾',[1,3,9,11],12],['全相同',[5,5,5,5,5],5]
].map(([tag,a,t])=>{
 function trace(right){
  let l=0,r=a.length,path=[]
  while(l<r){let m=(l+r)>>1;path.push(m);if(right?a[m]<=t:a[m]<t)l=m+1;else r=m}
  return [l,path]
 }
 const [i,p]=trace(false),[j,b]=trace(true)
 return [tag,'升序数组 '+v(a)+'，查 '+t+'。半开二分从 [0,n) 开始，中点向下取整，按 0 编号。',
  '依次比较下标 '+join(p)+'，下界 '+i,'探测 '+join(b)+'，上界 '+j,
  '严格小于 '+i+' 项，严格大于 '+(a.length-j)+' 项',j>i?'首末下标 '+v([i,j-1])+'，出现 '+(j-i)+' 次':'不存在，插入点 '+i,
  '严格前驱 '+(a[i-1]??'不存在')+'，严格后继 '+(a[j]??'不存在')]
}),[
 ['下界路径','求第一个不小于目标的位置，列出探测的下标。','命中时继续向左找。｜小于目标才丢弃中点及其左侧，其余情形让右边界降到中点。',1],
 ['上界路径','求第一个严格大于目标的位置，列出探测下标。','相等时也可丢弃。｜右界可以等于 n，二分访问的中点却必须严格小于 n。'],
 ['秩与反向秩','求严格小于及严格大于目标的元素个数。','想象相等元素构成一整段。｜下界左边的项数就是下界值，上界右侧含上界的项数是 n 减上界。',1],
 ['等值区间','给出目标的出现次数及首末下标。若缺失，请给出插入点。','两次二分要用不同的等号。｜等值区间为 [下界,上界)，长度为零时不能把上界减一当成有效命中。'],
 ['有序邻居','跳过所有等值元素后，目标的严格前驱、严格后继各为何值？','下标可能落在数组之外。｜看下界左一位和上界所在位，分别检查是否越过端点。']
])
ds('插入排序',25,arrays.map(([tag,a])=>{
 const b=a.slice(),shifts=[],probes=[],passes=[]
 for(let i=1;i<b.length;i++){
  let j=i,x=b[i],p=0
  while(j>0){p++;if(b[j-1]<=x)break;b[j]=b[j-1];j--}
  b[j]=x;shifts.push(i-j);probes.push(p);passes.push(v(b))
 }
 return [tag,'对 '+v(a)+' 做稳定的直接插入排序，按升序，首元素视为有序，每趟插入一个新元素。',
  [passes[1],'首趟结束为 '+passes[0]+'，再把下标 2 的键插入前缀。'],
  '每趟 '+v(shifts)+'，总计 '+sum(shifts)+' 次',
  ['共 '+sum(probes)+' 次键比较','每趟比较次数为 '+v(probes)+'。'],
  '第 '+(shifts.indexOf(Math.max(...shifts))+1)+' 趟，右移 '+Math.max(...shifts)+' 项',
  ['逆序对 '+sum(shifts)+' 个，最少交换 '+sum(shifts)+' 次','按右端点分组，各位置贡献 '+v([0,...shifts])+'。']]
}),[
 ['前缀演化','第二趟结束时整个数组是什么？','只处理前三个键。｜每一趟只改动已处理前缀的内部和新加入的一格。',1],
 ['写入成本','每趟有几次原有键向右移动？求总次数，不计新键落位。','向左找所有严格更大的前驱。｜相等键不右移，这正是稳定性成立的关键。'],
 ['比较计费','忽略下标检查，从右侧逐键查找共执行几次键比较？','右移到首位时最后没有额外的失败比较。｜能遇到较小或相等的键时，要把最后这次比较也计算在内。',3],
 ['最坏一趟','最早在哪一趟达到最大右移量？最大值多少？','看当前键在前缀中的相对排名。｜右移量等于位于它之前且比它大的元素个数，比较各趟的该值。'],
 ['相邻交换下界','原数组逆序对有几个？若每次只能交换相邻项，达到升序至少交换几次？','一次相邻交换只能改变这一对的相对次序。｜每次交换相邻逆序项恰消去一个逆序对，所以下界可以达到。',3]
])
ds('快速划分',23,arrays.map(([tag,a])=>{
 let b=a.slice(),i=0,steps=[],n=a.length,p=a.at(-1)
 for(let j=0;j<n-1;j++)if(b[j]<p){swap(b,i,j);steps.push(i+'↔'+j);i++}
 const before=v(b);swap(b,i,n-1)
 return [tag,'数组 '+v(a)+' 用末项作轴，按升序分区。i 初始为 0，j 依次扫轴前元素，小于轴时交换 i、j 再增 i，最后将轴与 i 交换。下标从 0 开始。',
 [before,'扫描期交换 '+join(steps)+'。'],[v(b),'临时边界 i='+i+'，最后交换 '+i+' 和 '+(n-1)+'。'],
 '左 '+i+' 项，右 '+(n-1-i)+' 项，'+(i===0||i===n-1?'一边为空':'两侧都非空'),
 '键比较 '+(n-1)+' 次，调用交换 '+(steps.length+1)+' 次',
 '新的轴下标为 '+(i+count(a,p)-1)+'，向右移动 '+(count(a,p)-1)+' 位']
}),[
 ['轴交换之前','最后交换轴之前数组如何排列？','暂不移动末项。｜i 之前已知严格小于轴，i 到扫描位置之前都大于等于轴。'],
 ['一轮分区结果','最后交换完成后整个数组是什么？','只需一轮，无需排序两个子区间。｜轴放在严格小于它的区域之后，右边可仍含与轴相等的值。',1],
 ['递归规模','划分后左右子任务各有多少项？是否有一侧为空？','排除已落位的轴。｜左侧规模由严格较小的键数决定，两侧合计 n−1。'],
 ['交换计数','计入自交换和最终交换，键比较与交换调用分别有几次？','区分比较成功和比较执行。｜扫描固定做 n−1 次键比较，交换次数是成功次数再加一。'],
 ['相等键策略','若把小于改为小于等于，轴的最终下标变成多少，与原下标结果相差几位？','数轴前与轴相等的键。｜相等键会被划入左半，改变的是轴的落点，未必改善平衡性。',3]
])
ds('归并排序',24,arrays.map(([tag,a])=>{
 let b=a.slice(),cost=[],moves=[],sizes=[]
 for(let size=1;size<b.length;size*=2){
  let next=[],probes=0,writes=0,pairs=[]
  for(let j=0;j<b.length;j+=2*size){
   const l=b.slice(j,j+size),r=b.slice(j+size,j+2*size)
   if(r.length){writes+=l.length+r.length;pairs.push(l.length+'+'+r.length)}
   while(l.length&&r.length){probes++;next.push(l[0]<=r[0]?l.shift():r.shift())}
   next.push(...l,...r)
  }
  sizes.push(join(pairs));moves.push(writes);cost.push(probes);b=next
 }
 return [tag,'自底向上升序归并 '+v(a)+'。从段长 1 开始每轮翻倍，相等先取左项，剩余单段直接保留。',v(a.flatMap((_,i)=>i%2?[]:a.slice(i,i+2).sort(asc))),
 '各轮 '+sizes.join(' / '),'比较次数 '+v(cost)+'，总计 '+sum(cost),
 '各轮写回 '+v(moves)+' 项，共 '+sum(moves)+' 项',
 '最终一轮比较 '+cost.at(-1)+' 次，剩余直接接上 '+(a.length-cost.at(-1))+' 项']
}),[
 ['成对处理','第一轮结束的数组是什么？','只比较每对相邻元素。｜奇数个元素时最末项本轮不参与比较。',1],
 ['归并树形状','分轮列出每对子段的长度组合，未配对的段不列出。','最后一对可能是短段。｜每一轮在现有边界上切出两个连续有序段，不能假设 n 为二的幂。'],
 ['键比较总量','只在左右段均非空时比较段首，分轮统计总比较次数。','合并时有一侧耗尽即可停比。｜每次比较输出一个键，另一侧余项直接追加而不比较。',3],
 ['写回流量','仅实际合并的段写回原数组一次，累计写回多少个元素？','不计入落单未合并的段。｜每个实际合并段内的元素都写回一次，分轮相加即可。'],
 ['末轮余项','最后一轮比较了几次？较慢耗尽的一段还剩几项直接追加？','先确定上一轮生成的两个有序段。｜末轮只合并两段，总项数减去比较时已输出的数量就是余项数。',3]
])
ds('堆与优先队列',15,arrays.map(([tag,a])=>{
 const b=[...a],paths=[]
 function sink(i){
  const path=[i]
  while(i*2+1<b.length){
   let j=i*2+1
   if(j+1<b.length&&b[j+1]>b[j])j++
   if(b[i]>=b[j])break
   swap(b,i,j);i=j;path.push(i)
  }
  return join(path)
 }
 for(let i=Math.floor(b.length/2)-1;i>=0;i--)paths.push(sink(i))
 const heap=v(b),root=b[0]
 b[0]=b.pop();const route=sink(0)
 const removed=v(b)
 b.push(root+1);let j=b.length-1,up=[j]
 while(j>0){const p=(j-1)>>1;swap(b,j,p);j=p;up.push(j)}
 return [tag,'用 '+v(a)+' 自底向上建最大堆。下标从 0 起，孩子同大选左，父子相等不换。',
 '最终堆 '+heap,'每次下沉的下标路径（含起点）为 '+paths.join(' / '),
 '移除 '+root+' 后得到 '+removed,'末项补根后路径为 '+route,
 '上浮 '+join(up)+'，最终 '+v(b)]
}),[
 ['堆化布局','建堆后数组排列是什么？','从最后的非叶子向根倒推。｜每次选较大的孩子交换，已处理的子树保持堆序。'],
 ['建堆轨迹','按调用顺序列出各次下沉经过的下标，未交换时只写起点。','左孩子下标为 2i+1。｜从 ⌊n/2⌋−1 到 0 启动下沉，在边界、叶子或已满足堆序时终止。',3],
 ['删除优先项','建好后删除堆顶，用末项补根再恢复堆序，输出谁，剩下怎样排列？','先缩小堆的有效范围。｜末项补根可能破坏根到叶的一条路径，向下修复即可。'],
 ['替补下沉','建堆后删除最大值，末项移至根再下沉，经过哪些下标？','移出末项之后更新边界。｜根开始每次选大孩子，除路径上位置外不用重排。'],
 ['重新入队','建堆后按末项补根方式弹出最大值，再追加比原最大值大 1 的元素。列出上浮路径和终态。','新元素一定上升到根。｜新元素沿父指针 ⌊(i−1)/2⌋ 上升，原祖先依次下移。',3]
])
const streams=[['紧邻弹出','A-B-C-D-'],['集中弹出','ABCD----'],['穿插回填','AB-C-DE--F'],['先欠后补','-AB--C-D'],['缓冲峰值','ABC-DE--F-G--']]
function replay(ops,stack,capacity=Infinity){
 const q=[],out=[],sizes=[],reject=[],snapshots=[]
 for(const [i,c] of [...ops].entries()){
  if(c==='-')out.push(q.length?(stack?q.pop():q.shift()):'空')
  else if(q.length>=capacity)reject.push(c)
  else q.push(c)
  snapshots.push(v(q));sizes.push(q.length)
 }
 return {out:v(out),sizes,peak:Math.max(...sizes),reject:v(reject),rest:v(q),snapshots}
}
ds('栈与队列',4,streams.map(([tag,ops])=>{
 const s=replay(ops,true),q=replay(ops,false),l=replay(ops,true,2),r=replay(ops,false,2)
 return [tag,'初始为空，依次执行 '+ops+'。字母表示加入该元素，减号表示移除并输出，空时输出“空”，满时拒绝新元素。',
 '出栈 '+s.out+'，剩余栈底到顶 '+s.rest,'出队 '+q.out+'，剩余队首到尾 '+q.rest,
 '长度轨迹 '+v(q.sizes)+'，峰值 '+q.peak,'被拒绝 '+l.reject+'，输出 '+l.out,
 '输出 '+r.out+'，余项 '+r.rest+'，拒绝 '+r.reject]
}),[
 ['后进先出','若使用无界栈，列出每次输出及最终栈内容。','最新进入者先离开。｜弹出只看栈顶，失败的弹出不能预先抵消后续的压栈。',1],
 ['先进先出','若使用无界普通队列，列出输出序列和最终队列。','按进入时间排序。｜加入发生在队尾，删除发生在队首，同一元素只会成功离开一次。',1],
 ['容量规划','无界队列每一步后的长度是多少？为了不拒绝任何加入，最低容量是多少？','删除操作不使长度降到负数。｜最低容量取整个执行过程的峰值，而非最终积压量。'],
 ['受限栈','若栈最多保存 2 项，哪些加入被拒绝？输出序列怎样变化？','满时新项直接丢弃。｜发生拒绝时，原栈顶不变，后一次弹出仍取原栈顶。'],
 ['背压与积压','换成最多容纳两项的队列，输出、余项和拒绝项分别是什么？','出队后又有空位。｜队列满时拒绝新项，既有等待者保持先来先服务的顺序。']
])
ds('循环缓冲',5,streams.map(([tag,ops],k)=>{
 const n=[3,4,5,3,4][k],start=[1,3,2,2,0][k],r=replay(ops,false,n-1)
 let h=start,t=h,heads=[],tails=[],slots=Array(n).fill('·'),wrap=0
 for(const c of ops){
  if(c==='-'&&h!==t){slots[h]='·';h=(h+1)%n}
  if(c!=='-'&&(t+1)%n!==h){slots[t]=c;t=(t+1)%n;if(!t)wrap++}
  heads.push(h);tails.push(t)
 }
 return [tag,'环形数组容量 '+n+'，预留一格判满，起初 head=tail='+start+'。head 指首项，tail 指空位。处理 '+ops+'，字母入队，减号出队，非法操作忽略。',
 '头指针 '+v(heads),'尾指针 '+v(tails)+'，回绕 '+wrap+' 次',
 '物理布局 '+v(slots)+'，有效队列 '+r.rest,
 '长度 '+((t-h+n)%n)+'，还能放 '+((h-t-1+n)%n)+' 项',
 '出队序列 '+r.out+'，拒绝入队 '+r.reject]
}),[
 ['出队指针','每一步以后 head 在哪个下标？','只在出队成功时推进。｜head 按模数组长度推进，队空时保持不变。'],
 ['入队回绕','逐步记录 tail，统计从末格回到 0 的次数。','判满需要先看下一空位。｜仅成功入队推动 tail 前移，到数组末端后按模数回绕。'],
 ['物理布局','结束时按下标列出有效槽位，再按逻辑顺序列出元素。无效槽写点。','队首不一定在下标 0。｜模拟写入和移除，最后从 head 行至 tail 前一位可还原逻辑顺序。',3],
 ['剩余容量','最终有效长度和还能成功加入的元素数各是多少？','可用容量比数组长度少一。｜当前长度为 (tail−head+n) 对 n 取模，余量为 n−1 减当前长度。'],
 ['边界拒绝','哪些字母加入失败，尝试出队时分别得到什么？失败的出队记作空。','留空位只能用于判满。｜当 tail 的下一格将追上 head 时拒绝入队，二者相等时拒绝出队。']
])

ds('散列与探测',8,[
 ['主簇合并',[1,3,8,15,22],8,29],['尾部回绕',[6,13,20,7],6,27],['各归其位',[1,2,4,5],1,8],['同余集中',[0,7,14,21,28],14,35],['交替冲突',[5,12,6,19,2],12,26]
].map(([tag,a,d,t])=>{
 const table=Array(7).fill('·'),paths=[],buckets=table.map(()=>[])
 function trace(x){
  const path=[];let i=x%7
  while(table[i]!=='·'&&table[i]!==x){path.push(i);i=(i+1)%7}
  path.push(i);return path
 }
 for(const x of a){const p=trace(x);paths.push(p);table[p.at(-1)]=x;buckets[x%7].push(x)}
 const layout=v(table),u=trace(t),lengths=paths.map(p=>p.length)
 const idx=table.indexOf(d);table[idx]='·'
 const missing=a.filter(x=>x!==d&&table[trace(x).at(-1)]!==x)
 return [tag,'空表 7 槽，下标 0 到 6，正向线性探测，哈希为键对 7 取余。依次插入 '+v(a)+'。删除目标 '+d+'，额外查询键 '+t+'。各问从刚插完的状态出发。',
 layout,'探测数 '+v(lengths)+'，平均 '+round(sum(lengths)/a.length),'路径 '+join(u)+'，共 '+u.length+' 次',
  [missing.length?'无法找到 '+v(missing):'此次没有其他键受影响。','清空槽 '+idx+' 后，只有查找路径经过该槽才会被截断。'],
 '桶长 '+v(buckets.map(b=>b.length))+'，最长链 '+Math.max(...buckets.map(b=>b.length))]
}),[
 ['冲突落位','全部插入后，从槽 0 起的表内容是什么？空槽标点。','冲突时继续检查下一槽。｜取余只确定第一次访问的位置，顺序形成的聚集可能迫使键远离其初始槽。'],
 ['平均成功探测','每个已插入键查找成功要探测几次？若等概率查找，平均多少？','成功探测包括最终命中的那一下。｜没有删除和搬移时，成功查找沿插入时相同的路径重新定位。',3],
 ['失败查找','查额外查询键会依次看哪些槽？包括第一次遇到的空槽。','从查询键的哈希位置开始。｜首次未使用的槽证明该键未被插入，表尾之后要从零继续。'],
 ['误删诊断','如果将删除目标直接清为空，其他哪些已插入键会查找失败？','检查搜索路径是否跨过被清空的槽。｜探测链被切断会造成假阴性，墓碑允许查找跳过删除位，后续还可重建表。',3],
 ['链地址替代','若改用链地址法，按槽顺序列出桶长并给出最长链长度。','每个键只进入哈希值对应的桶。｜碰撞时追加到同一链，不会挤占其他桶的位置。',1]
])
const trees=[
 ['左右均衡',[4,2,6,1,3,5,7]],['单侧退化',[1,2,3,4,5,6]],['左右交错',[9,1,8,2,7,3]],['左侧缺口',[5,2,3,9,7,8,10]],['深浅不齐',[7,3,9,1,5,4,6,10,2]]
].map(([name,seq])=>{
 let root=null
 function put(node,x){
  if(!node)return {x,l:null,r:null}
  const side=x<node.x?'l':'r';node[side]=put(node[side],x);return node
 }
 seq.forEach(x=>root=put(root,x))
 const pre=[],post=[],ino=[],levels=[],leaves=[],degrees=[0,0,0]
 function dfs(t,d){
  if(!t)return 0
  const deg=Number(!!t.l)+Number(!!t.r);degrees[deg]++
  if(!deg)leaves.push(t.x)
  ;(levels[d]??=[]).push(t.x)
  pre.push(t.x);const l=dfs(t.l,d+1);ino.push(t.x);const r=dfs(t.r,d+1);post.push(t.x)
  t.balance=l-r;return 1+Math.max(l,r)
 }
 const height=dfs(root,0)
 const path=x=>{let t=root;const out=[];while(t){out.push(t.x);if(x===t.x)break;t=x<t.x?t.l:t.r}return out}
 return {name,seq,root,pre,post,ino,levels,leaves,degrees,height,path,
  description:'按 '+v(seq)+' 的顺序把互异键插入空二叉搜索树，小键向左，不做再平衡。'}
})
ds('树的遍历',10,trees.map(t=>[t.name,t.description,join(t.pre),join(t.post),
  t.levels.map(v).join(' / '),join(t.ino.toReversed()),join(t.levels.map(l=>l.at(-1)))]),[
 ['先序重放','按根、左、右的顺序输出访问序列。','依次完成左侧全部子任务再进入右侧。｜插入时不同子树可以交错出现，先序访问却会一次处理完整的子树。',1],
 ['后序回收','要求两个孩子都处理完再处理父节点，左先于右，输出顺序如何？','最后一个输出的是全树根。｜后序访问适合释放子树，当前节点在两边结束后才可回收。'],
 ['分层遍历','从上到下，每层从左向右分别访问哪些键？','每层开始时固定队列长度。｜保存当前层的边界，在处理父节点时按左后右把孩子加入队尾。',1],
 ['镜像中序','把所有左右孩子交换后按中序输出，结果如何？','转换为原树的右、根、左。｜严格搜索树的中序是升序，对全树镜像后访问顺序整体反向。'],
 ['右侧可见节点','从右向左看每一层，最先遇到的节点依次是谁？','浅层右子树可能先结束。｜按原层序每层保留最后一项，不能简单地沿右指针走到底。']
])
ds('搜索树分析',11,trees.map(t=>{
 const costs=t.seq.map(x=>t.path(x).length),x=t.seq.at(-1),right=Math.max(...t.seq)+1
 return [t.name,t.description+' 指定查询键为 '+x+'，另有缺失键 '+right+'。',
 '查找路径 '+join(t.path(x))+'，比较 '+t.path(x).length+' 次',
 '每层节点数 '+v(t.levels.map(l=>l.length))+'，高度 '+t.height+'，最大宽度 '+Math.max(...t.levels.map(l=>l.length)),
 '叶节点 '+v(t.leaves)+'，单孩子 '+t.degrees[1]+' 个，双孩子 '+t.degrees[2]+' 个',
 '遇到 '+join(t.path(right))+'，新键应成为 '+t.path(right).at(-1)+' 的右孩子',
 ['平均 '+round(sum(costs)/costs.length)+' 次','按插入序列各键访问节点数为 '+v(costs)+'。']]
}),[
 ['命中路径','查找指定查询键，经过哪些节点？每访问一个节点计一次比较。','比较目标与当前值。｜小于当前值进左树，大于则进右树，命中也计一次。',1],
 ['高度与宽度','求树高与最大层宽，树高按节点数计。','宽度按同层真实节点计。｜最高层号加一是树高，不能用最深一层的数量代替最大宽度。'],
 ['分支统计','列出叶节点，再统计恰好有一个及两个非空孩子的节点个数。','按非空孩子数分类。｜非空二叉树的叶节点数比双孩子节点数多 1，可用来交叉核对。'],
 ['失败插入点','搜索缺失键时访问哪些节点，若插入应接在哪个父节点的哪一侧？','空指针不比较键。｜失败搜索的末个非空节点就是插入父节点，方向由最后一次比较决定。'],
 ['平均成功路径','所有在树中的键等概率被查找，平均会访问几个非空节点？','根结点查找成本为 1。｜各层节点数乘以从 1 开始的层号，求和后除以总节点数。',3]
])
const graphCases=[
 ['环与支路','AB BC CA CD DE EF'],['孤点与分量','AB AC DE'],['多条最短路','AB AC BD CD DE DF'],['中心在内','AC BC CD CE CF'],['交叉边','AB AD BC BE CD CF DE EF']
].map(([name,raw])=>{
 const nodes=[...'ABCDEF'],edges=raw.split(' ')
 const adj=Object.fromEntries(nodes.map(u=>[u,edges.filter(e=>e.includes(u)).map(e=>e.replace(u,'')).sort()]))
 const time={},dfs=[],end=[],components=[]
 function walk(x){time[x]=true;dfs.push(x);components.at(-1).push(x);for(const y of adj[x])if(!time[y])walk(y);end.push(x)}
 for(const x of nodes)if(!time[x]){components.push([]);walk(x)}
 function bfs(exclude){
  if(exclude==='A')return []
  const q=['A'],dist={A:0},parent={},ways={A:1}
  for(const x of q)for(const y of adj[x]){
   if(y===exclude)continue
   if(!(y in dist)){dist[y]=dist[x]+1;parent[y]=x;q.push(y);ways[y]=0}
   if(dist[y]===dist[x]+1)ways[y]+=ways[x]
  }
  return {q,dist,parent,ways}
 }
 return {name,nodes,edges,adj,dfs,end,components,...bfs(),description:'无向简单图有顶点 A 到 F，边为 '+raw+'。相邻顶点按字母升序扫描。'}
})
ds('图的存储',18,graphCases.map(g=>{
 const degrees=g.nodes.map(x=>g.adj[x].length),odd=g.nodes.filter(x=>g.adj[x].length%2)
 const connected=g.components.filter(a=>a.length>1).length===1
 const missing=g.nodes.filter(x=>x!=='B'&&!g.adj.B.includes(x))
 return [g.name,g.description,
 '度数 '+v(degrees)+'，总和 '+sum(degrees),'矩阵含 '+sum(degrees)+' 个 1，邻接表共 '+sum(degrees)+' 项',
 'B 的补图邻居 '+v(missing)+'，补图共 '+(15-g.edges.length)+' 条边',
 '分量 '+g.components.map(c=>v(c.sort())).join('、')+'，至少补 '+(g.components.length-1)+' 条边',
 '奇度顶点 '+v(odd)+'，非孤立点'+(connected?'连通':'不连通')+'，'+(connected&&odd.length<=2?'存在':'不存在')+'一笔画法']
}),[
 ['握手定理','按 A 到 F 列出度数并求和。','每条边有两个端点。｜无向图的度数和等于边数的两倍，孤立点也要列出。',1],
 ['两种存储视图','普通 0/1 邻接矩阵有几个 1？双向存储的邻接表有多少个邻居项？','每条无向边的两个方向都要表示。｜矩阵关于对角线对称，每个邻居项对应矩阵中的一个 1。',1],
 ['补图','同一顶点集上的简单补图中 B 有哪些邻居，总边数多少？','排除自己以及原有邻居。｜六个顶点最多构成 6×5÷2 条无向边，补图取未使用的那些。'],
 ['连通修复','写出所有连通分量，至少增加多少条边才能让整图连通？','一次跨分量连接能合并几个分量？｜每条新边最多使分量数减少一，串起各分量即可达到下界。'],
 ['欧拉路径','列出奇度顶点，并判断是否可从任意合适起点连续走过每条边恰好一次。','去掉孤立点后还需检查连通性。｜有边的无向图满足非孤立点连通且奇度顶点为 0 或 2，才可一笔走完所有边。',3]
])
ds('图遍历',19,graphCases.map(g=>{
 const path=[];let x='F'
 if(x in g.dist)while(x){path.push(x);x=g.parent[x]}
 return [g.name,g.description+' BFS 入队即标记。全图 DFS 在每个新分量总从未访问的最小字母开始。',
 join(g.q),v(g.nodes.map(x=>g.dist[x]??'∞')),
 '路径 '+join(path.reverse())+'，最短路总数 '+(g.ways.F||0),join(g.dfs),join(g.end)]
}),[
 ['广度优先','从 A 启动一次 BFS，出队顺序是什么？','记录已经入队的顶点。｜每个顶点首次发现就入队，单源搜索不会跨到其他分量。',1],
 ['无权距离','按字母顺序给出 A 到所有顶点的最少边数，不可达写 ∞。','起点的距离为零。｜第一个发现某顶点的层给出最短无权距离，已经访问的邻居不再入队。'],
 ['最短路径计数','写出 A 到 F 的 BFS 首次发现路径，并统计所有最短路条数。','同一层可能有多个前驱。｜用首次前驱回溯一条路径，路径总数则对上一层所有相邻前驱的方案数求和。',3],
 ['递归发现序','全图递归 DFS 的首次访问顺序是什么？','遇到未访问邻居立刻递归到底。｜每个节点进入时立即记录，等整个子分支结束后再继续原邻接表。'],
 ['递归完成序','每次递归 DFS 即将返回时输出当前顶点，全图输出怎样？','与递归发现次序区分。｜当前顶点所有未访问邻居的递归都结束后，才轮到自己输出。',3]
])
ds('并查集',21,graphCases.map(g=>{
 const p=Object.fromEntries(g.nodes.map(x=>[x,x])),sizes=Object.fromEntries(g.nodes.map(x=>[x,1]))
 function root(x){while(x!==p[x])x=p[x];return x}
 const skipped=[],cs=[],roots=[];let c=6
 for(const e of g.edges){
  let a=root(e[0]),b=root(e[1])
  if(a!==b){if(sizes[a]<sizes[b])[a,b]=[b,a];p[b]=a;sizes[a]+=sizes[b];c--}
  else skipped.push(e)
  cs.push(c);roots.push(root(e[0]))
 }
 const seq=g.nodes.map(root)
 return [g.name,g.description+' 从单点集合开始，按题给边序执行合并。小集合挂大集合，大小相等时第二端的根挂到第一端的根，不做路径压缩。',
 v(cs),'拒绝 '+v(skipped)+'，保留 '+(6-c)+' 条','依次得到的根 '+v(roots),
 '父指针 '+v(g.nodes.map(x=>p[x]))+'，代表元 '+v(seq),
 '分组为 '+[...new Set(seq)].map(x=>x+' 代表 '+sizes[x]+' 项').join('，')]
}),[
 ['分量演化','每次尝试合并后剩几个集合？','仅不同根的合并会生效。｜初始六个集合，连通性已存在的边不再减少集合数量。'],
 ['生成森林','若只保留连接两个不同集合的边，哪些边被拒绝，保留多少条？','被拒绝的边会与已保留的路径形成环。｜被保留边构成各分量的生成树，总边数等于顶点数减分量数。'],
 ['代表元迁移','每处理完一条边，立即查询它第一端的代表元，依次得到什么？','比较集合大小要找根。｜相等时题设指定的合并方向决定根名，后来查询的代表元可能发生变化。'],
 ['父指针数组','按 A 至 F 分别给出最终直接父节点和根节点。根指向自身。','跟随父节点直到自环。｜合并时只改被挂集合根的直接父节点，普通成员可能要经过多步才能到根。',3],
 ['集合大小','最终有哪些代表元？每个代表元对应几个顶点？','只统计仍是根的节点。｜被挂到其他树后，原根的旧大小不能再参与活跃集合总计。']
])

const cp=path=>'https://cp-algorithms.com/'+path+'.html'
const weighted=[
 ['绕行更快','AB8 AC1 BC2 BD3 CD9 DE1 CE8'],
 ['零权边','AB0 AD5 BC2 BD0 CE2 DE6'],
 ['多解','AB1 AC1 BD1 CD1 DE2 BE3 CE3'],
 ['不连通','AC4 AB1 BC2 DE1'],
 ['直连最优','AE1 AD3 AC4 AB2 BC8 CD7 DE6']
].map(([name,items])=>{
 const edges=items.split(' ').map(e=>[e[0],e[1],+e[2]])
 const ns=[...'ABCDE'],dist={A:0,B:Infinity,C:Infinity,D:Infinity,E:Infinity}
 const done=[],pred={},improvements=[],states=[]
 while(true){
  const u=ns.filter(x=>!done.includes(x)&&isFinite(dist[x])).sort((x,y)=>dist[x]-dist[y])[0]
  if(!u)break
  done.push(u)
  for(const [x,y,w] of edges){
   if(x!==u&&y!==u)continue
   const t=x===u?y:x
   if(!done.includes(t)&&dist[u]+w<dist[t]){dist[t]=dist[u]+w;pred[t]=u;improvements.push(u+t)}
  }
  states.push(v(ns.map(x=>isFinite(dist[x])?dist[x]:'∞')))
 }
 let path=[]
 if(isFinite(dist.E)){let x='E';while(x){path.unshift(x);x=pred[x]}}
 const groups=Object.fromEntries(ns.map(x=>[x,x])),chosen=[],skipped=[],total=[]
 const sorted=edges.slice().sort((a,b)=>a[2]-b[2]||(a[0]+a[1]).localeCompare(b[0]+b[1],'en'))
 for(const [u,t,w] of sorted){
  let a=groups[u],b=groups[t]
  if(a===b){skipped.push(u+t);continue}
  for(const x of ns)if(groups[x]===b)groups[x]=a
  chosen.push(u+t);total.push(w)
 }
 return {name,done,pred,improvements,states,path,dist,chosen,skipped,total,sorted,ns,
  desc:'无向图顶点 A 到 E，边及权为 '+items+'，每项前两字母表示端点，末位是非负权。'}
})
ds('加权最短路',cp('graph/dijkstra'),weighted.map(g=>[g.name,g.desc+' 从 A 用 Dijkstra，等距先定字母小者，仅严格改善时更新前驱，跳过不可达节点。每轮按给出的边顺序处理邻边。',
 join(g.done),g.states[1],g.states.at(-1),
 '更新 '+join(g.improvements)+'，共 '+g.improvements.length+' 次',
 g.path.length?'路径 '+join(g.path)+'，代价 '+g.dist.E:'E 不可达，距离为 ∞']),[
 ['定点次序','顶点的距离按何顺序被最终确定？','只在尚未确定的点中比较。｜每轮选暂定距离最小的顶点，非负权保证日后无法通过其他未定点取得严格更小值。'],
 ['中间距离表','两轮选点并松弛完成后，按 A 到 E 给出暂定距离。','初始只有源点为 0。｜依次用源点和第二个定点尝试松弛邻边，已获得有限距离并不等于已定点。',3],
 ['单源距离向量','按 A 到 E 输出最终最短距离，无法到达写 ∞。','比较直达代价与绕行代价。｜若经 u 到邻居的候选值更低，则覆盖旧估计，否则保留当前最优。'],
 ['有效松弛','依次写出真正降低邻点距离的有向松弛动作并计数，首次从无穷降到有限也计入。','相等不计。｜按实际访问方向写出 u 到 v。一个点可能先得到较长暂定路径，随后经由另一条边再次变短。',3],
 ['前驱回溯','回溯得到的 A 到 E 路径和总权是什么？无解则说明。','最后一次严格改善决定前驱。｜从目标逆查前驱，反转后即为路径。未到达的点不应尝试回溯。']
])
ds('最小生成森林',cp('graph/mst_kruskal'),weighted.map(g=>{
 const path=g.sorted.map(([x,y,w])=>x+y+w)
 const min=Math.min(...g.sorted.filter(([x,y])=>x==='A'||y==='A').map(e=>e[2]))
 const light=g.sorted.filter(([x,y,w])=>(x==='A'||y==='A')&&w===min).map(([x,y])=>x+y)
 return [g.name,g.desc+' 运行 Kruskal，同权按边名字母序扫描，为统计拒绝项扫描至末尾。',
 join(path),join(g.chosen),v(g.skipped),
 '权重和 '+sum(g.total)+'，分量数 '+(5-g.chosen.length)+'，'+(g.chosen.length===4?'生成树存在':'只能生成森林'),
 '最轻边 '+v(light)+'，权 '+min+'。'+(light.length===1?'唯一，必选。':'有并列，不能靠唯一最轻规则判定必选。')]
}),[
 ['边优先级','将边排成处理顺序，每条保留权值。','先按权，再按边名。｜Kruskal 的排序在搜索前完成。顶点的字母顺序只用于打破题设中的同权平局。',1],
 ['安全边选择','按加入顺序列出最小生成森林所选的边。','当前两端是否分属不同集合？｜仅选择连接不同分量的最轻可用边，合并其分量，直到无法再连接。'],
 ['环路判别','哪些边会被跳过？按处理顺序列出。','只看当前已选边构成的森林。｜若两个端点本来已有路径，加入新边会形成环，即使与之前某边同权也会按次序跳过。'],
 ['成本核算','最小生成森林总权与分量数各是多少，能否生成一棵覆盖全部顶点的树？','孤立分量也计入。｜选中边的权重直接相加。每条入选边令分量总数下降 1，最终为 1 才连通。'],
 ['割性质','只把 A 与其余顶点分开，跨割最轻边有哪些？能否仅凭该割的唯一最轻性质确定一条必选边？','只比较与 A 相接的边。｜若割上最轻边唯一，任意最优森林都应含它，否则可以换掉更贵的跨割边。出现并列时这条充分条件不再适用。',3]
])
ds('树状数组',cp('data_structures/fenwick'),arrays.map(([tag,a],k)=>{
 const n=a.length,u=[3,8,1,4,5][k],l=[2,1,4,3,6][k],r=[7,7,6,8,8][k]
 const tree=a.map((x,i)=>sum(a.slice(i+1-((i+1)&-(i+1)),i+1)))
 const updates=[]
 for(let j=u;j<=n;j+=j&-j)updates.push(j)
 function read(j){const p=[];while(j){p.push(j);j-=j&-j}return p}
 const old=sum(a.slice(l-1,r))
 return [tag,'原数组 '+v(a)+'，从 1 编号。树状数组维护区间和，查询闭区间 ['+l+','+r+']，更新为第 '+u+' 项加 3。未指明时按更新前计算。',
 v(tree),'访问 '+join(read(r))+'，和 '+sum(a.slice(0,r)),
 '右前缀 '+join(read(r))+' 减左前缀 '+join(read(l-1))+'，得到 '+old,
 '依次更新 '+join(updates),'更新后区间和 '+(old+(u>=l&&u<=r?3:0))+'，树为 '+v(tree.map((x,i)=>x+(updates.includes(i+1)?3:0)))]
}),[
 ['块和编码','列出树状数组中下标 1 到 n 的值。','每项向左覆盖 lowbit(i) 个位置。｜第 i 项保存以 i 结尾、长度为 i 与其负数按位与所得值的连续和。',3],
 ['前缀拆分','计算到查询右端点为止的前缀和，需要读取哪些树下标，结果多少？','每次清除最低位的 1。｜累加树值后让 i 减去 lowbit(i)，各块互不重叠，直到到达 0。'],
 ['区间还原','用两个前缀计算所给闭区间和，分别列出读取路径及结果。','左端是否包含在被减前缀里？｜闭区间 [l,r] 对应前缀 r 减去前缀 l−1，零前缀不需要访问任何树项。',3],
 ['单点更新','执行指定更新时，哪些树下标被改动？按更新顺序列出。','每步向上走到覆盖范围更大的块。｜从原位置开始不断加 lowbit，超过 n 即停止，不能从下标 0 开始。'],
 ['更新后快照','执行一次指定更新，列出新的树状数组和新的查询结果。','先定位受影响的树块。｜更新下标落在查询区间内时区间和增加 3，否则即使内部树项改变，查询和仍保持。',3]
])
ds('静态区间查询',cp('data_structures/sparse-table'),arrays.map(([tag,a],k)=>{
 const n=a.length,l=[1,0,2,0,3][k],r=[6,7,4,4,3][k],m=r-l+1,z=Math.floor(Math.log2(m)),w=2**z
 const table=range(Math.floor(Math.log2(n))+1).map(j=>range(n-2**j+1).map(i=>Math.min(...a.slice(i,i+2**j))))
 const left=a.slice(l,l+w),right=a.slice(r-w+1,r+1)
 return [tag,'原数组 '+v(a)+'，下标从 0 起。建立最小值 ST 表，第 j 层存全部长度 2 的 j 次方的连续区间最小值。目标闭区间 ['+l+','+r+']。',
 '各层有效格数 '+v(table.map(t=>t.length))+'，共 '+sum(table.map(t=>t.length)),
 '第一层 '+v(table[1])+'，第二层 '+v(table[2]),
 '用第 '+z+' 层，起点 '+l+' 和 '+(r-w+1)+'，两块各长 '+w,
 '两块最小值 '+Math.min(...left)+'、'+Math.min(...right)+'，结果 '+Math.min(...left,...right),
 '重叠 '+(2*w-m)+' 项，若直接相加得到 '+(sum(left)+sum(right))+'，真实和 '+sum(a.slice(l,r+1))]
}),[
 ['预处理容量','从第 0 层起，各层有效格数及总数是多少？','只数不越过右边界的块。｜长度 w 的块在长度 n 的数组中共有 n−w+1 个起点。'],
 ['倍增建表','列出长度 2 和长度 4 的两层值。','相邻两半取最小值。｜第 j 层的两个子块起点相差 2 的 j−1 次方，不能总只差 1。'],
 ['左右覆盖块','选不超过区间长度的最大二次幂作块长，用两块分别贴左右边界，求层号和两个起点。','对区间长度取以 2 为底的对数再向下取整。｜左块始于 l，右块始于 r−块长+1，两个块可以重合。'],
 ['区间最小值','用贴近区间两端的等长最大二次幂块，求两块的最小值和最终结果。','不要求两块互斥。｜重复参与比较的值不会改变最小值，因此能以两次查表完成查询。'],
 ['重叠陷阱','沿用左右最大二次幂块求和会重复几项？给出两个块的和直接相加的结果与真实区间和。','即使两块完全重合也按两次计算。｜加法没有幂等性，重叠区间被计算两次。求和可改用不重叠分块或前缀和。',3]
])
ds('单调栈',15,arrays.map(([name,a])=>{
 const st=[],next=a.map(()=>-1),prev=[],popped=[]
 a.forEach((x,i)=>{
  let n=0
  while(st.length&&a[st.at(-1)]<x){next[st.pop()]=i;n++}
  popped.push(n);prev.push(st.at(-1)??-1);st.push(i)
 })
 return [name,'数组 '+v(a)+' 从左向右扫描，存下标，当前值严格大于栈顶值时持续弹出，之后压入当前下标。下标从 0 起。',
 v(next),v(prev),'各轮 '+v(popped)+'，总弹出 '+sum(popped)+' 次',
 '下标 '+v(st)+'，对应值 '+v(st.map(i=>a[i])),
 v(a.map((x,i)=>a.findIndex((y,j)=>j>i&&y>=x)))]
}),[
 ['首次超过','求每项右侧第一个严格更大值的下标，不存在记 −1。','哪个时刻首次让旧下标出栈？｜栈中保留尚未找到答案的下标，严格更大的数到来时批量结算。'],
 ['左侧屏障','每个下标即将入栈时，栈顶下标各是多少？空栈记 −1。','当前值先弹去所有更小的顶。｜最后剩下的栈顶是左侧最近一个大于或等于当前值的位置。'],
 ['摊还成本','每轮分别发生多少次弹栈？合计多少次？','只算被新值弹出的下标。｜一次迭代可弹出很多项，但每项只入栈一次，全部弹出数不可能超过 n。'],
 ['尾部候选','处理完最后一个值，未清空的栈从底到顶是什么？同时列下标和值。','最后仍等待右侧答案的有哪些？｜原规则对应从栈底到栈顶非递增，相等值可以同时留下。'],
 ['允许同高','若相等也立即弹出，求每项右侧首次大于等于它的下标，不存在写 −1。','相等的后项也能解决先前的等待。｜弹出条件放宽后，存活的栈值严格递减，仍然保留原来从左至右的顺序。']
])
ds('字符串匹配',cp('string/prefix-function'),[
 ['多层回退','ababaca','abababacaba'],['完全重叠','aaaa','aaaaaa'],['无真边界','abcd','abcabcdeabcd'],['单字母','a','baaac'],['交错重复','aba','ababaaba']
].map(([tag,p,t])=>{
 const pi=[0]
 for(let i=1;i<p.length;i++){
  let j=pi[i-1]
  while(j&&p[i]!==p[j])j=pi[j-1]
  pi.push(j+Number(p[i]===p[j]))
 }
 const matches=[],states=[],borders=[]
 for(let j=pi.at(-1);j;j=pi[j-1])borders.push(j)
 let j=0
 for(let i=0;i<t.length;i++){
  while(j&&t[i]!==p[j])j=pi[j-1]
  if(t[i]===p[j])j++
  states.push(j)
  if(j===p.length){matches.push(i-j+1);j=pi[j-1]}
 }
 let w=p.length-pi.at(-1)
 return [tag,'模式串 '+p+'，文本 '+t+'，从 0 编号。π[i] 表示模式从首字符到 i 的最长相等真前后缀长度。',
 v(pi),'长度依次为 '+v(borders)+'，边界串 '+v(borders.map(n=>p.slice(0,n))),
 '下标 '+v(matches)+'，共 '+matches.length+' 处',v(states),
 '最短完整重复单元 '+p.slice(0,p.length%w?p.length:w)+'，重复 '+(p.length%w?1:p.length/w)+' 次']
}),[
 ['前缀函数','列出模式串的 π 数组。','完整自身不能当作真前缀。｜先尝试延长上一位置的最长边界，失败时沿 π 链回退到更短候选。'],
 ['边界链','列出整个模式串所有非空且非完整的相等前后缀，按长度降序。','从最后一个 π 值开始。｜一个边界的所有边界也是原串的边界，反复取 π[长度−1] 直到零。'],
 ['重叠命中','列出模式在文本中所有匹配起点，允许重叠。','命中后不能总回到零。｜完整匹配后转入模式最长真边界状态，保留与下一次匹配重叠的部分。',1],
 ['自动机状态','逐个读文本字符，输出以当前字符结尾的最长匹配前缀长度。完整匹配记全长，再回退。','记录回退之前的命中。｜每次读取新字符前，从上一状态开始尝试延长，失败按前缀函数跳转，不回退文本指针。',3],
 ['完整周期','模式串由某个非空单元完整重复构成。最短单元和重复次数是什么？允许重复 1 次。','候选周期取串长减去最长真边界。｜候选周期整除总长才可恰好平铺，否则只能由完整串自身重复一次。']
])
ds('字典树',9,[
 ['词中有词','a an ant and ate','an','ant'],['大量共享','cat car cart care card','car','car'],['前缀缺失','bear bell bet bee','ba','bear'],['互不相交','go no red so','r','no'],['窄长分支','to too tool tools tooth','too','tools']
].map(([name,raw,p,del])=>{
 const words=raw.split(' ')
 const prefixes=w=>new Set(w.flatMap(s=>range(s.length).map(i=>s.slice(0,i+1))))
 const all=prefixes(words),remain=prefixes(words.filter(w=>w!==del))
 const children=s=>[...all].filter(x=>x.length===s.length+1&&x.startsWith(s))
 const branch=['',...all].filter(s=>children(s).length>=2).map(x=>x||'根')
 return [name,'空字典树依次插入 '+raw+'，每条边存一个字母，词尾仅设标志。查询串为 '+p+'，待删词为 '+del+'。每问从插入完的状态开始。',
 '非根节点 '+all.size+'，含根 '+(all.size+1)+'，边 '+all.size,
 '路径'+(all.has(p)?'存在':'不存在')+'，完整单词'+(words.includes(p)?'存在':'不存在'),
 v(words.filter(w=>w.startsWith(p)).sort()),'分叉前缀 '+v(branch)+'，共 '+branch.length+' 处',
 '移除 '+v([...all].filter(x=>!remain.has(x)))+'，保留 '+remain.size+' 个非根节点']
}),[
 ['共享开销','分别数非根节点、全部节点和边。','各前缀只对应一个节点。｜逐词生成所有非空前缀再去重，树的每个非根节点都有唯一入边。'],
 ['词尾判定','查询串的路径是否存在，它本身是完整词吗？','是否走通路径和是否被标记是两件事。｜查前缀只需存在路径，精确查词还需要末节点被标记。',1],
 ['自动补全','列出以查询串为前缀的所有完整词，按字典序，允许自身。','短词也可能带有后代。｜从匹配节点先输出当前词，再依字母序递归各孩子，仅输出有词尾标记的路径。'],
 ['分叉节点','以路径字符串表示节点，含根，列出至少有两个直接孩子的节点。','词尾标记不算一个额外孩子。｜孩子数等于所有以该前缀开头的词的下一字母种数。'],
 ['删除剪枝','删除待删词，回收不再用于任何单词的节点，哪些前缀消失，还剩多少非根节点？','先消去词尾标记。｜从末尾向上仅删除无词尾标志、无孩子的节点，遇到共享前缀就停止。',3]
])

const hex=(x,n=2)=>'0x'+x.toString(16).toUpperCase().padStart(n,'0')
const bits=(x,n=8)=>x.toString(2).padStart(n,'0')
const signed=x=>x<128?x:x-256
const lo=x=>x&255
const signExt=(x,width)=>x>=2**(width-1)?x-2**width:x
const flags=b=>b?'是':'否'
arch('定长整数运算',4,[
 ['正数相加',115,25],['负数相加',154,210],['异号相加',232,39],['负极值叠加',128,128],['混合判读',53,244]
].map(([name,a,b])=>{
 const x=signed(a),y=signed(b),s=x+y,d=x-y
 return [name,'8 位寄存器 A='+hex(a)+'、B='+hex(b)+'。运算结果只保留低 8 位，有符号解释采用二进制补码。',
  'A 为 '+x+'，B 为 '+y+'，有符号较小者 '+(x===y?'两者相同':x<y?'A':'B'),
  '完整无符号和 '+(a+b)+'，低位 '+hex(lo(a+b))+'，进位 '+Number(a+b>=256),
  '真值 '+s+'，截断解释为 '+signed(lo(s))+'，有符号溢出 '+flags(s>127||s< -128),
  '差的位型 '+bits(lo(d))+'，无符号借位 '+flags(a<b)+'，有符号溢出 '+flags(d>127||d< -128),
  '精确和 '+s+'，饱和后 '+Math.min(127,Math.max(-128,s))+'，回绕后 '+signed(lo(s))]
}),[
 ['寄存器判读','分别写出 A、B 的有符号十进制值，并比较大小。','最高位为 1 时按负权处理。｜把各位看作无符号后，若最高位为 1 就减去 256，再作有符号比较。',1],
 ['无符号加法','计算 A+B 的无符号完整结果、低字节十六进制值和向第 9 位的进位。','将两个字节按非负值相加。｜完整结果除以 256 的商是进位，余数是寄存器留下的位型。',1],
 ['溢出判断','A+B 的有符号数学值是多少？截断后读成多少？是否发生有符号溢出？','比较真值与可表示范围。｜8 位补码范围为 −128 到 127。同号加法可能溢出，最高位的无符号进位不足以说明溢出。'],
 ['差值与借位','求 A−B 的 8 位二进制结果，分别判断无符号借位和有符号溢出。','两个判据独立。｜无符号 A 小于 B 才需要借位。判有符号溢出要看有符号真差是否超出补码范围。',3],
 ['饱和运算','若指令支持有符号饱和加法，A+B 与普通截断加法各产生什么十进制值？','超界时是否回绕？｜饱和加法把超界结果钳制到最近端点，普通截断保留低位，二者只在超界时分歧。']
])
arch('位操作与移位',3,[
 ['最高位单置',128,3,4],['交错位图',170,1,3],['最高位清零',101,2,5],['全一掩码',255,4,4],['非整除负数',225,3,2]
].map(([name,x,k,w])=>{
 const mask=(2**w-1)<<k,y=signed(x)
 return [name,'8 位字 X='+bits(x)+'。位 0 为最低位，待操作字段从位 '+k+' 起向高位共 '+w+' 位，移位量也为 '+k+'。各问从原 X 独立开始。',
 '掩码 '+hex(mask)+'，无符号字段值 '+((x&mask)>>k),
 '清零后 '+bits(x&~mask)+'，仅翻转字段后 '+bits(x^mask),
 '逻辑右移 '+bits(x>>k)+'，算术右移 '+bits(lo(y>>k)),
 '算术移位 '+(y>>k)+'，截断除法 '+Math.trunc(y/2**k)+'，差 '+((y>>k)-Math.trunc(y/2**k)),
 '左移 '+bits(lo(x<<k))+'，循环左移 '+bits(lo(x<<k)|(x>>(8-k)))]
}),[
 ['位域提取','字段掩码写成十六进制是什么？提取后读成无符号十进制是多少？','先构造若干低位 1。｜宽度 w 的掩码为 (2ʷ−1) 左移起始位。按位与后再逻辑右移恢复字段值。'],
 ['清零与翻转','将这个字段清零和将这个字段逐位翻转，分别写出整个字的新位型。','考虑 AND、XOR 与掩码取反。｜清零使用字段掩码的按位反码做与，翻转使用原掩码做异或，其他位应保持。'],
 ['两种右移','对原字分别逻辑右移和按补码算术右移，写出两个 8 位结果。','移出的低位不保留。｜逻辑右移从左补零，算术右移从左复制原符号位。',1],
 ['有符号除法','把 X 当补码，算术右移与除以 2 的移位量次方再朝零取整各得多少？','负数的取整方向尤其重要。｜算术右移相当于向负无穷取整，朝零除法对负数有非零余数时会比它大 1。',3],
 ['循环移位','普通逻辑左移和循环左移的结果各为何位型？','先分离被挤出的最高若干位。｜左移用 0 填补低位，循环左移则把移出的高位放回低位。']
])
arch('字节序与访存',5,[
 ['符号扩展',0x807F01FE,0,0xABCD],['边界半字',0x1234F0A5,2,0x00EF],['对称字节',0xAB0101AB,0,0xFFFF],['零扩展',0x00010080,2,0x8000],['高位为一',0xFFFF0001,2,0x0102]
].map(([tag,x,i,b])=>{
 const bytes=range(4).map(j=>(x>>>(j*8))&255),newBytes=[...bytes],f=a=>v(a.map(x=>hex(x)))
 const word=a=>sum(a.map((x,j)=>x*256**j))
 newBytes.splice(i,2,lo(b),b>>8)
 const half=bytes[i]+bytes[i+1]*256
 return [tag,'32 位字 '+hex(x,8)+' 从字节地址 0x1000 起存放。偏移 d='+i+'，备选写入值为 '+hex(b,4)+'。每问相互独立。',
 '小端 '+f(bytes)+'，大端 '+f([...bytes].reverse()),
 '小端读字节 '+hex(bytes[i])+'，符号扩展后 '+signed(bytes[i])+'，零扩展后 '+bytes[i],
 '原半字 '+hex(half,4)+'，有符号 '+signExt(half,16)+'，无符号 '+half,
 '新字节序列 '+f(newBytes)+'，完整字值 '+hex(word(newBytes),8),
 '读出 '+hex(word([...bytes].reverse()),8)+'，与原值相等 '+flags(x===word([...bytes].reverse()))]
}),[
 ['字节排列','按地址递增分别写出小端与大端的四个字节。','先找原字最低有效的两位十六进制数字。｜小端把低有效字节放在低地址，大端把高有效字节放在低地址。字节内部的位序不翻转。',1],
 ['有符号字节读','在小端系统从起点加 d 读一个字节，符号扩展与零扩展各读成什么十进制值？','读出字节本身的最高位决定扩展。｜零扩展保留 0 到 255，符号扩展在该字节为负时按原数值减 256 计算。'],
 ['半字装载','小端下从偏移 d 装载一个对齐的 16 位半字，有符号与无符号值各多少？','取 d 和 d+1 对应的字节。｜低地址字节负责低 8 位，高地址字节乘 256，若位 15 置位则有符号值再减 65536。'],
 ['局部写回','小端下将备选半字写到偏移 d，写后四个字节及重新读出的整字是多少？','只覆盖相邻两个字节。｜半字的最低有效字节写到较低地址，另外两个地址的内容不能改变。',3],
 ['跨平台读数','小端机器保存的四个原始字节原样传给大端机器，若直接读整字会得到什么？与原值相等吗？','不做任何网络字节序转换。｜按相反的字节权重重新组合即可判断，字节序列恰为回文时读数不变。']
])
arch('二进制浮点',6,[
 ['精确小数',1.5],['负小数',-0.15625],['整数精度边界',16777216],['最小正规数',2**-126],['尾数低位为奇',Math.fround(0.1)]
].map(([tag,x])=>{
 const view=new DataView(new ArrayBuffer(4));view.setFloat32(0,x)
 const raw=view.getUint32(0),s=raw>>>31,e=(raw>>>23)&255,m=raw&0x7fffff,ulp=2**(e-150)
 const next=raw+1,tie=raw+(m%2)
 return [tag,'IEEE 754 binary32 位型为 '+hex(raw,8)+'，采用最近偶数舍入。这是有限正规数，讨论向绝对值增大的相邻间距。各操作独立。',
 '符号 '+s+'，阶码 '+e+'，尾数字段 '+hex(m,6),
 '真指数 '+(e-127)+'，有效数 1+'+m+'/2²³，原值 '+x,
 '相邻位型 '+hex(next,8)+'，间距 2^'+(e-150)+' ≈ '+ulp,
 '半间距平局后为 '+hex(tie,8)+'，原尾数最低位为 '+(m%2),
 '改变符号后 '+hex((raw^0x80000000)>>>0,8)+'，绝对值位型 '+hex(raw&0x7fffffff,8)]
}),[
 ['字段拆解','分别提取符号位、无符号阶码和十六进制小数字段。','字段宽度依次为 1、8、23。｜右移 23 位再取低字节得阶码，原低 23 位由掩码 0x7FFFFF 取出。'],
 ['正规数还原','写出无偏指数、隐含首位后的有效数和对应实数值。','阶码偏置为 127。｜有限正规数的值是符号因子乘 (1+小数字段÷2²³)，再乘 2 的无偏指数次方。'],
 ['相邻数间距','向更大绝对值前进一个可表示值，新位型和数值间距的绝对值是什么？','保留符号，在有效数末位进一。｜该方向上一个末位单位等于 2 的（真指数减 23）次方。同一指数段内有效数字间距固定。',3],
 ['中点舍入','若精确结果在本数和下一个绝对值更大的同号浮点数中点，最终存入何种位型？','两侧距离相同，看最低有效位。｜最近偶数舍入选最低有效位为 0 的一方，不能把所有中点都向较大绝对值进位。',3],
 ['符号变换','求相反数与绝对值对应的两个 32 位十六进制位型。','只改最高一位。｜浮点符号独立存放，对有限值翻转符号位即可取负，清除符号位即得到绝对值。',1]
])
const rv='https://docs.riscv.org/reference/isa/unpriv/rv32.html'
arch('RV32I 寄存器',rv,[
 ['有符号越界',0x7fffffff,1],['全一位型',0xffffffff,1],['负立即数',0x100,-512],['最小立即数',0x80000000,-2048],['零寄存器',0,2047]
].map(([tag,a,k])=>{
 const b=(a+k)>>>0,sa=a|0,sb=b|0
 return [tag,'RV32I 中 x1='+hex(a,8)+'。依次执行 addi x2,x1,'+k+' 与 add x0,x1,x2。其余追问都接在这两条之后。',
 '立即数字段 '+bits(k&4095,12)+'，符号扩展 '+hex(k>>>0,8),
 'x2='+hex(b,8)+'，有符号 '+sb+'，x0=0',
 'slt 得 '+Number(sa<sb)+'，sltu 得 '+Number(a<b)+'。有符号比较 '+sa+' 与 '+sb,
 'x3='+hex((a^b)>>>0,8)+'，改变 '+count([...bits((a^b)>>>0)],'1')+' 位',
 '相减得到 '+hex((b-a)>>>0,8)+'，按有符号解释为 '+k]
}),[
 ['编码立即数','addi 的立即数字段是什么二进制串？扩展至 XLEN 后为哪个十六进制数？','I 型算术立即数占 12 位。｜保留低 12 位编码，按位 11 的值向高位复制直至 32 位。'],
 ['结果截断','两条指令后 x2 的位型及有符号值是什么？x0 的值呢？','普通整数加法只保留低 XLEN 位。｜RV32I 的 addi 不因有符号溢出陷入异常，向 x0 的写入被丢弃。',1],
 ['两类比较','分别执行 slt x3,x1,x2 和 sltu x4,x1,x2，x3、x4 各得几？','第一条比较有符号数，第二条比较无符号数。｜寄存器的比特没有变，置位条件取决于指令采用的数值解释。'],
 ['位变化定位','若执行 xor x3,x1,x2，结果是什么？原来有多少个位发生改变？','相同位异或为零。｜每个不同位在异或结果中贡献一个 1，进位可使一次加法改变很多位。'],
 ['模运算恢复','执行 sub x3,x2,x1，结果的 32 位位型与有符号值各是什么？','即使发生回绕也先在模 2³² 下计算。｜同位宽加法与减法在模环上互为逆操作，作差能恢复符号扩展后的加数。']
])
arch('分支与跳转',rv,[
 ['向前跳',4096,4,7,20],['回跳',4104,0xffffffff,2,-8],['相等退出',8192,5,5,12],['负数比较',12288,0x80000000,0xffffffff,-32],['最高位分歧',16384,3,0x80000001,4]
].map(([name,pc,x,y,d])=>{
 const target=hex(pc+d,8),seq=hex(pc+4,8),branch=b=>(b?'跳转至 ':'顺序到 ')+(b?target:seq)
 return [name,'只用 32 位指令，当前 PC='+hex(pc,8)+'，x1='+hex(x,8)+'，x2='+hex(y,8)+'，偏移 '+d+' 字节。各指令从该状态独立执行。',
 '目标 '+target+'，顺序地址 '+seq,
 'BEQ '+branch(x===y)+'，BNE '+branch(x!==y),
 'BLT '+branch((x|0)<(y|0))+'，BLTU '+branch(x<y),
 '链接寄存器 '+seq+'，新 PC '+target,
 '立即数拼接后低位补零得 '+bits(d&8191,13)+'，按半字计 '+(d/2)+' 个单位']
}),[
 ['PC 相对地址','求分支目标及不跳转时的下一条地址。','基准是当前指令地址。｜分支位移以字节给出，目标 PC 直接加位移，顺序路径固定增加 4。',1],
 ['相等分支','若来自 BEQ x1,x2 与 BNE x1,x2，各自是否跳转，下一 PC 是多少？','两者的条件互补。｜相等判断与有无符号无关。目标恰好等于顺序地址时也要单独判断是否采取分支。'],
 ['条件分歧','对同一组值分别执行 BLT x1,x2 和 BLTU x1,x2，判断分支及下一 PC。','先分别读出补码大小关系和无符号大小关系。｜异号值在有符号与无符号解释下的相对次序相反，同号则一致。'],
 ['调用返回点','若当前指令改为 jal x5,偏移，写入 x5 与新的 PC 分别为何值？','链接地址和跳转地址来源不同。｜jal 保存当前 PC 加 4 作为返回地址，同时用当前 PC 加符号扩展位移完成无条件跳转。'],
 ['分支位移还原','RV32I 的 B 型分支重排出立即数字段并补最低位 0 后，得到什么 13 位位型？相当于几个半字？','先按带符号字节差取低 13 位。｜B 型位移的最低位隐含为零，半字偏移是带符号字节偏移除以 2。',3]
])

const profiles=[
 ['计算密集','AAAAMAABAA',[1,4,3],3,2],
 ['访存主导','MMAMMABMMM',[1,5,2],2,4],
 ['分支主导','ABBBABMBB',[1,2,6],2.5,1],
 ['仅算术','AAAAAA',[2,4,3],2,2],
 ['成本反转','ABMMBA',[1,2,3],4,1]
].map(([name,seq,cost,freq,factor])=>{
 const cats=[...'AMB'],n=seq.length,counts=cats.map(c=>count([...seq],c))
 const cycles=cost.map((x,i)=>x*counts[i]),total=sum(cycles)
 return {name,n,cycles,total,freq,factor,cost,counts,cats,
  info:'某程序有 '+seq+' 这样的动态指令序列，A 是算术，M 是访存，B 是分支，三类平均 CPI 依次为 '+v(cost)+'，频率 '+freq+' GHz。按各类周期直接相加，不计额外开销。'}
})
arch('处理器性能',8,profiles.map(p=>{
 const {n,cycles,total,freq,counts,cats}=p
 const largest=cats.filter((c,i)=>cycles[i]===Math.max(...cycles))
 return [p.name,p.info,'指令数 '+v(counts)+'，总指令数 '+n,
 '各类周期 '+v(cycles)+'，总计 '+total+'，平均 CPI '+round(total/n),
 '共 '+total+' 周期，耗时 '+round(total/freq)+' ns',
 '最大贡献类 '+v(largest)+'，各类周期占比 '+v(cycles.map(c=>round(c/total*100)+'%')),
 '平均 IPC '+round(n/total)+'，吞吐约 '+round(freq*n/total)+' GIPS']
}),[
 ['动态指令组成','按 A、M、B 分别统计动态次数与总次数。','同一类指令多次执行也要重复计。｜性能权重按实际发生次数统计，不是每类只算一次。',1],
 ['加权平均','求三类各花多少周期，全程平均 CPI 是多少？','先求各类计数与单次成本之积。｜平均 CPI 的分母是动态指令总数，不能直接把各类 CPI 相加后除以类别数。'],
 ['周期到时延','整段序列用多少周期，折合多少纳秒？','1 GHz 表示每纳秒一次周期。｜执行时间等于总周期除以频率，频率以 GHz 给出时可直接得到纳秒。',1],
 ['瓶颈归因','求每类指令占总周期的百分比，挑出周期贡献最大的类别。','高频出现与高单次延迟可能分属不同类别。｜求各类指令的总耗时份额，才能判断理想地消除哪一整类等待最有效。'],
 ['吞吐换算','若不断重复这段工作，平均 IPC 与每秒十亿条指令数各多少？','IPC 和整体平均 CPI 互为倒数。｜相同指令流中每周期完成量等于指令数除以总周期，乘 GHz 后得到 GIPS。']
])
arch('局部优化取舍',9,profiles.map(p=>{
 const {n,cycles,total,freq,counts,cost,cats}=p
 const changed=total-cycles[1]/2,speed=total/changed
 const upper=total===cycles[1]?'无有限上界':round(total/(total-cycles[1]))
 const choices=cycles.map(c=>round(total/(total-c/2)))
 const ft=freq*changed/total
 const overhead=changed+counts[1]*cost[0]
 return [p.name,p.info+' 比较优化方案。单独提到 M 加速时指其 CPI 减半，其余 CPI 不变。',
 '总周期 '+changed+'，整体 '+round(speed)+' 倍',
 '极限 '+upper+' 倍，剩余 '+(total-cycles[1])+' 周期',
 '三方案分别 '+v(choices)+' 倍，最大收益来自 '+v(cats.filter((c,i)=>cycles[i]===Math.max(...cycles))),
 '最低 '+round(ft)+' GHz，可降 '+round((1-ft/freq)*100)+'%',
 '新总成本 '+overhead+' 周期，'+(overhead<total?'更快':overhead>total?'变慢':'持平')+'，加速比 '+round(total/overhead)]
}),[
 ['优化实际收益','仅 M 加速后，总周期和相对旧程序的加速比各是多少？','只从原总周期中减去 M 省下的部分。｜整体加速比是旧时间除以新时间，单类加速两倍不会自动让其他部分变快。'],
 ['加速上限','若进一步把 M 成本理想地降至零，整体加速的极限是多少？','分母仅保留未优化部分。｜原先不属于 M 的所有周期构成不可突破的时间下界。'],
 ['同预算方案','三个互斥方案分别只将 A、M 或 B 的 CPI 减半，哪种最好？给出各自加速比。','比较各类的总周期份额。｜相同相对提速作用在不同代码段，省下周期最多的那段最能提升整体。'],
 ['频率折中','M 加速后因电路变长而降频。为维持原性能，最低频率及可降百分比是多少？','令新旧执行时间相等。｜最低新频率为原频率乘以新旧总周期之比。周期减少能抵消一部分降频成本。',3],
 ['额外指令代价','若 M 加速需要给每条 M 额外配一条 A，频率不变，还会提速吗？给出新总周期和加速比。','新增 A 的成本要单独计入分母。｜每条 M 的净节省是旧 M 成本的一半减去一条 A 的成本，若为负则优化反而拉长执行时间。',3]
])
arch('流水线时钟',12,[
 ['均衡多指令',[2,2,2,2,2],1,20],['长访存段',[2,1,2,8,2],1,10],['双瓶颈',[4,2,4,1,3],0.5,5],['单条延迟',[1,1,2,3,1],1,1],['寄存开销高',[1,1,1,2,1],2,8]
].map(([tag,a,h,n])=>{
 const m=Math.max(...a),cycle=m+h,t=(n+4)*cycle
 const idx=a.indexOf(m),newcycle=Math.max(m/2,...a.filter((x,i)=>i!==idx))+h,split=(n+5)*newcycle
 const seq=n*(sum(a)+h)
 return [tag,'五段单发射流水线，IF、ID、EX、MEM、WB 组合延迟依次 '+v(a)+' ns，每周期另有寄存器开销 '+h+' ns。初始空，连续执行 '+n+' 条独立指令，无气泡。',
 '瓶颈段 '+v(['IF','ID','EX','MEM','WB'].filter((x,i)=>a[i]===m))+'，时钟周期 '+cycle+' ns',
 '首条 '+(5*cycle)+' ns，稳态间隔 '+cycle+' ns',
 '总计 '+(n+4)+' 周期，即 '+t+' ns，平均 CPI '+round((n+4)/n),
 '单周期总时间 '+seq+' ns，流水加速比 '+round(seq/t),
 '新时钟 '+newcycle+' ns，整批 '+split+' ns，'+(split<t?'更快':split>t?'更慢':'持平')]
}),[
 ['最长级','哪些级限制频率？时钟周期最少多少？','同步时钟要照顾最慢的级。｜取各段组合延迟最大值再加每周期寄存器开销，并列最大时有多个瓶颈。',1],
 ['单条与稳态','第一条从开始到完成的延迟和稳态相邻完成之间的时间各多少？','同一条指令需要经历五个周期。｜流水线重叠不同指令的执行，在单发射无冲突时，装满后每个周期都可完成一条。',1],
 ['填充与排空','现在这批工作一共用多少周期和时间？平均 CPI 呢？','第一条完成前多付四周期。｜对 k 段流水线，n 个独立任务的周期数为 k+n−1，短任务摊薄填充开销的能力较弱。'],
 ['单周期对照','单周期机将五段延迟相加再加一次寄存器开销，每条一周期。比较这批工作的流水加速比。','两机的时钟周期并不相同。｜分别计算单周期机和流水机的总时间，再作前者除以后者。'],
 ['加深一级','把最靠前的最长级等分成两级，其他段延时与寄存器开销不变。新时钟和整批耗时是多少，值得吗？','还要检查原来次长的段。｜重算六级中的最长段和填充开销，如果还有并列瓶颈，新增一级甚至只会拉长延时。',3]
])
arch('相关与停顿',15,[
 ['紧邻使用','L1 A21 A32 A43'],['独立穿插','L1 A40 A21 L3 A52'],['双重装载','L1 L21 A32 L43 A54'],['目的重写','L1 A10 A21 A31'],['纯算术链','A10 A21 A32 A43 A54']
].map(([tag,raw])=>{
 const ops=raw.split(' '),last={},dep=[],load=[],simple=[],none=[]
 let t=3,u=3
 for(const [i,s] of ops.entries()){
  const [op,d,src='0']=s,j=last[src]
  if(j!=null)dep.push((j+1)+'→'+(i+1))
  const delay=Number(j===i-1&&ops[j]?.[0]==='L')
  if(delay)load.push((i+1))
  t+=(i?1:0)+delay
  u=Math.max(u+(i?1:0),j!=null?none[j]+3:0)
  simple.push(t);none.push(u);last[d]=i
 }
 const n=ops.length,normal=n+4,actual=simple.at(-1)+2,noForward=none.at(-1)+2
 return [tag,'顺序单发射 IF/ID/EX/MEM/WB，第 1 条在周期 1 取指。程序 '+raw+'，L 为装载，A 为算术。首位数字为目的寄存器，第二位为唯一源，省略或 0 表示常量。源在 EX 使用，不发生缓存或资源冲突。',
  'RAW 边 '+v(dep),'需等待的消费者序号 '+v(load)+'，气泡 '+load.length+' 个',
  'EX 周期 '+v(simple)+'，总周期 '+actual,'无前递 EX '+v(none)+'，总周期 '+noForward,
  '理想 '+normal+' 周期，完整前递 '+actual+' 周期，无前递 '+noForward+' 周期，前递加速比 '+round(noForward/actual)]
}),[
 ['真相关识别','按指令从 1 编号，列出直接寄存器写后读依赖的生产者和消费者序号。','读到的是最近一次对同寄存器的写。｜先查源的最近写入再登记目的，重复写会覆盖早先生产者，常量读不建立依赖。'],
 ['紧邻装载','有完整前递，装载数据在 MEM 末就绪，哪些消费者仍需插入一拍？总共多少气泡？','只有直接跟在生产者后的装载使用相关来不及。｜算术结果可由 EX 后转发到下一条的 EX。装载要等 MEM 结束，多隔一条指令就能隐藏该等待。'],
 ['前递排程','全前递，ALU 结果在 EX 末就绪，装载数据在 MEM 末就绪。列出每条进入 EX 的周期及最后 WB 的周期。','首条在第 3 周期进入 EX。｜普通相邻指令的 EX 差一拍，紧邻装载相关差两拍，末条 EX 再加两拍得到完成周期。',3],
 ['禁用前递','若完全没有前递，但允许同周期 WB 先写、ID 后读，各指令何时进入 EX，末条何时完成？','消费者的 ID 不得早于生产者 WB。｜无前递时，直接依赖要求消费者 EX 至少比生产者 EX 晚三拍，还要服从顺序发射。',3],
 ['旁路收益','完整前递仅紧邻装载依赖停一拍。无前递则需等生产者 WB 同周期的 ID。写出无相关理想、前递、无前递的总周期及前递相对无前递的加速比。','三种实现假设时钟相同。｜按程序顺序排 EX 周期，最后加上 MEM 和 WB，收益由无前递周期除以有前递周期。',3]
])
arch('分支预测',16,[
 ['稳定回跳','TTTTNTTTTN'],['交替方向','TNTNTNTN'],['偶发跳转','NNNTNNNN'],['行为切换','NNNNTTTTTT'],['短循环出口','TTNTTNTTN']
].map(([tag,s])=>{
 let one='N',two=1
 const a=[],b=[],states=[]
 for(const c of s){
  a.push(one);one=c;b.push(two>=2?'T':'N');two=Math.min(3,Math.max(0,two+(c==='T'?1:-1)));states.push(two)
 }
 const miss=p=>p.filter((x,i)=>x!==s[i]).length,penalty=3
 const stat=count([...s],'T')
 return [tag,'同一分支实际结果 '+s+'，T 为跳转、N 为不跳。一位预测器初始 N。两位饱和计数器初态 1，0/1 预测 N，2/3 预测 T，实际 T 加一、N 减一，边界饱和。每次分支后立即更新。',
 '总预测 '+s.length+' 次，始终 N 错 '+stat+' 次，始终 T 错 '+(s.length-stat)+' 次',
 '一位 '+a.join('')+'，错误 '+miss(a)+' 次',
 '两位 '+b.join('')+'，错误 '+miss(b)+' 次',
 '各次更新后 '+v(states)+'，下次预测 '+(two>=2?'T':'N'),
 '始终 N、一位、两位的额外周期依次 '+v([stat,miss(a),miss(b)].map(x=>x*penalty))+'，两位相对一位节约 '+(penalty*(miss(a)-miss(b)))+' 周期']
}),[
 ['固定策略','比较始终不跳与始终跳转两种策略，各预测错几次？','固定预测不随历史变化。｜实际 T 的次数就是始终 N 的错误数，另一方向同理。',1],
 ['单比特历史','一位预测器每次沿用上次实际方向，写出预测串及错误总数。','首位由初态决定。｜后续预测相当于将实际串向右移一位，分支方向突变时容易出错。'],
 ['两位滞后','写出两位预测器的预测串和错误总数。','先预测再更新。｜每次依据更新前的高位预测，计数器不会从 3 加一回绕至 0。'],
 ['饱和轨迹','列出两位预测器每次更新后的计数值与下一次预测。','把状态限定在 0 到 3。｜强态出现一次相反结果只会退到同方向弱态，跨越中间边界时才改变预测方向。'],
 ['冲刷流水','每次错预测罚 3 周期。比较始终 N、一位、两位的额外周期，两位相对一位净节省多少？负数表示更慢。','只有错误预测付出代价。｜预测器的额外硬件在本模型中不改变周期长度，直接把错误次数乘以固定罚时即可。',3]
])

function simulateCache(blocks,sets,ways,{policy='LRU',ops=[],allocate=true,back=true}={}){
 const lines=range(sets).map(()=>[]),dirty=new Set(),trace=[],replaced=[],victims=[],events=[]
 let write=0,loads=0
 for(const [i,b] of blocks.entries()){
  const line=lines[b%sets],idx=line.indexOf(b),w=ops[i]==='W'
  trace.push(idx<0?'M':'H')
  let event=''
  if(idx===-1){
   if(!allocate&&w){write++;events.push('旁路');continue}
   loads++;event+='读'
   if(line.length===ways){
    const old=line.shift();replaced.push(old)
    if(dirty.delete(old)){write++;victims.push(old);event+='写回'}
   }
   line.push(b)
  }else if(policy==='LRU'){line.splice(idx,1);line.push(b)}
  if(w){
   if(back)dirty.add(b)
   else{write++;event+='直写'}
  }
  events.push(event||'无')
 }
 return {trace:trace.join(''),miss:count(trace,'M'),hits:count(trace,'H'),write,loads,dirty:[...dirty].sort(asc),events,replaced,victims,lines}
}
arch('缓存地址映射',19,[
 ['直接映射',16,1024,16,1,0x33F2,8],['两路组相联',24,4096,32,2,0x1C4D1,4],
 ['全相联',16,512,32,16,0x5ff,2],['四路边界',32,8192,64,4,0x5601FB,8],['首行对齐',20,2048,64,2,0x400,64]
].map(([name,bits,C,B,W,x,n])=>{
 const rows=C/B,sets=rows/W,offset=Math.log2(B),idx=Math.log2(sets),tag=bits-offset-idx,block=Math.floor(x/B)
 const last=Math.floor((x+n-1)/B)
 return [name,bits+' 位字节地址，数据容量 '+C+' B，行长 '+B+' B，'+W+' 路组相联，低位取组号。从地址 '+hex(x)+' 开始连续读取 '+n+' B。',
  '共 '+rows+' 行，'+sets+' 组','标记、组号、偏移位数 '+v([tag,idx,offset]),
  '块号 '+block+'，标记 '+hex(Math.floor(block/sets))+'，组 '+block%sets+'，偏移 '+x%B,
  '同组下一块首址 '+hex((block+sets)*B)+'，块首相距 '+sets*B+' B',
  '涉及块 '+v(range(last-block+1).map(i=>i+block))+'，冷填充 '+(last-block+1)*B+' B']
}),[
 ['组织参数','总共有多少个数据行和多少个组？','容量不包含元数据。｜总行数为容量除以行长，每组容纳路数个数据行。',1],
 ['地址分段','按高位到低位写出 tag、index、offset 各有多少位。','offset 选择行内字节，index 选择组。｜各自取行长与组数的二进制对数，其余全为标记。全相联时组号宽度为零。'],
 ['解析访存','首字节所在内存块号、十六进制标记、组号及块内偏移各是什么？','先除以行长取商和余数。｜商是块号，再除以组数，商作标记，余数为组号。第一次的余数是块内偏移。'],
 ['同组冲突步长','首字节所在块之后，同组的下一个不同内存块从哪个地址开始？两个块首址相距多少？','去掉原始行内偏移。｜组数个连续内存块走完一轮组索引，所以组数乘行长才是同组间距。'],
 ['跨行填充','初始空且无预取，列出此次读取涉及的块号，按整行填充从下级读多少字节？','最后一字节是起始地址加长度减一。｜从首块到末块每个块首次接触都要完整装入，即使只请求其中一个字节也一样。',3]
])
const traces=[
 ['频繁复用',[0,0,1,0,1,0,1,1]],['直接映射冲突',[0,4,0,4,0,4,0]],['组内轮换',[0,2,0,4,2,0,4,2]],['工作集过大',[0,1,2,3,4,0,1,2,3,4]],['热点混合',[1,3,5,1,0,2,1,2,5,0]]
]
const layout=lines=>lines.map((l,i)=>i+' 组 '+v(l)).join('，')
arch('替换与缺失分类',20,traces.map(([name,a])=>{
 const d=simulateCache(a,4,1),t=simulateCache(a,2,2),f=simulateCache(a,1,4),q=simulateCache(a,2,2,{policy:'FIFO'})
 const types=a.map((x,i)=>t.trace[i]==='H'?'命中':a.indexOf(x)===i?'首次':f.trace[i]==='M'?'容量':'冲突')
 return [name,'读内存块号 '+v(a)+'，初始空，总共 4 行。组号为块号对组数取余。默认精确 LRU，H 表示命中，M 表示未命中。',
 d.trace+'，命中 '+d.hits+' 次。'+layout(d.lines),
 t.trace+'，替换块 '+v(t.replaced)+'，'+layout(t.lines),
 f.trace+'，未命中 '+f.miss+' 次，末态 '+v(f.lines[0]),
 'FIFO 为 '+q.trace+'，LRU 为 '+t.trace+'，FIFO 多 '+(q.miss-t.miss)+' 次缺失',
 '各次 '+types.join('、')+'，首次、容量、冲突各 '+v(['首次','容量','冲突'].map(x=>count(types,x)))+' 次']
}),[
 ['直接映射轨迹','直接映射时，写出逐次命中串与最终各组中的块。','每组仅容一个块。｜同组不同块会直接覆盖，其他组即使还有空位也不能借用。'],
 ['两路 LRU','若为两路组相联，给出命中串、被逐出的块及最终各组从旧到新的次序。','每组独立维护最近使用次序。｜命中也会刷新最近位置，缺失时先用空路，没有空路才淘汰最久未访问项。',3],
 ['全相联基线','若为全相联，给出逐次命中串、缺失次数和最后从旧到新的内容。','把四行合成一个组。｜全相联不再受组号限制，但工作集大于四行时仍可能丢失近期用过的块。'],
 ['先进先出对照','保持两路组相联，改 FIFO 后的命中串与 LRU 有何不同？比较缺失数。','FIFO 是否在命中时调整顺序？｜FIFO 淘汰最早装入的块，反复访问热门块也不会让它推迟离开。',3],
 ['三类缺失','使用两路 LRU，把各次访问按命中、首次、容量、冲突分类。容量缺失以等容量全相联 LRU 未命中为判据。','并行回放一份四行全相联缓存。｜实际未命中先查是否从未接触过该块。若非首次，理想全相联仍失效就归容量，否则归冲突。',3]
])
arch('写策略',21,[
 ['反复写同块','W0 W0 W0 R0'],['读后修改','R0 W0 R1 W1 R2 R3'],['冷写串流','W0 W2 W4 W1 W3'],['脏块复用','W0 R2 R0 W0 W2 R0'],['读写交叉','R1 W3 R1 W1 W2 R3 R2']
].map(([name,s])=>{
 const ops=s.split(' ').map(x=>x[0]),nums=s.split(' ').map(x=>Number(x[1]))
 const a=simulateCache(nums,2,1,{ops}),b=simulateCache(nums,2,1,{ops,back:false}),c=simulateCache(nums,2,1,{ops,back:false,allocate:false})
 return [name,'空的直接映射 Cache 共两行，每行 16 B。访问顺序 '+s+'，R 读、W 写，数字是块号，按奇偶映射。每次只写 4 B，分配新行读整块，无写合并。除特别说明，不冲刷末态。',
 '被写回块 '+v(a.victims)+'，尚脏 '+v(a.dirty),
 '读 '+16*a.loads+' B，写 '+16*a.write+' B',
 '读 '+16*b.loads+' B，写 '+4*b.write+' B，命中串 '+b.trace,
 '读 '+16*c.loads+' B，写 '+4*c.write+' B，命中串 '+c.trace,
 '额外写 '+16*a.dirty.length+' B，总写 '+16*(a.write+a.dirty.length)+' B']
}),[
 ['脏位追踪','采用写回、写分配，哪些块被逐出时写回？结束时还剩哪些脏块？','读缺失也能逐出脏块。｜写使当前块标脏，读命中不会清脏。只有脏块被替换或主动冲刷才写回。'],
 ['写回流量','写回配写分配，统计下一级读入与写出字节总量。','每次缺失先调入一整块。｜写回策略的下行流量按被逐出的脏块数乘行大小统计，不能按每次写指令计。'],
 ['写穿分配','改用写直达、写分配，分别求读写下级字节数和命中串。H 表命中，M 表缺失。','缺失仍需获取整行。｜每次写都立即传送被修改的 4 B，不发生额外的脏块逐出写回。'],
 ['写穿旁路','若写直达且写不分配，给出读写下级字节数和命中串。H 表命中，M 表缺失。','新来的冷写是否进入缓存？｜写缺失直接下传，不替换原行。读缺失才调入整块，写命中仍更新缓存与下级。',3],
 ['最终冲刷','采用写回与写分配，序列结束时再将所有脏块写回，额外与累计写出字节数各多少？','检查最终仍驻留的脏位。｜若同一块写回后又被装入和修改，最后冲刷应再计一次。']
])
arch('多级存储开销',18,[
 ['一级热点','111111211M'],['二级兜底','12221222'],['主存密集','1MMM2M1M'],['全部一级命中','111111'],['无一级命中','22M2MM']
].map(([name,s])=>{
 const n=s.length,c=[...'12M'].map(x=>count([...s],x)),l2=c[1]+c[2],r=c[2]
 const total=n+4*l2+60*r
 return [name,'串行 L1、L2、主存依次追加 1、4、60 ns，忽略重叠和带宽竞争。访问最终命中层依次为 '+s+'，1 代表 L1，2 代表 L2，M 代表主存。',
 'L1 '+n+' 次，L2 '+l2+' 次，主存 '+r+' 次',
 'L2 局部 '+(l2?round(r/l2*100)+'%':'分母为零，未定义')+'，全局 '+round(r/n*100)+'%',
 '总计 '+total+' ns，平均 '+round(total/n)+' ns',
 '主存节省 '+30*r+' ns，L2 节省 '+2*l2+' ns，'+(30*r>2*l2?'优先主存':30*r<2*l2?'优先 L2':'两者等效'),
 '全程新增 '+n+' ns，减少 '+4*c[1]+' ns，净耗时变化 '+(n-4*c[1])+' ns']
}),[
 ['逐层请求数','三个层级分别接收了多少次访问？','最终去主存的请求也经过前两级。｜第一级处理全部访问，第二级只处理第一级未解决的请求。'],
 ['局部与全局','求 L2 局部未命中率和以总请求为分母的全局 L2 未命中率。','没有任何请求到达 L2 时局部比例不能直接算零。｜局部的分母是实际访问 L2 的请求数，全局的分母则是原始总访问数。'],
 ['AMAT 回放','整段总用时和平均每次访问时间各是多少？','延迟是逐层追加的。｜总时间等于每层访问次数乘该层增量成本后求和，再除以原访问数得到平均。'],
 ['延迟优化','只能将主存或 L2 的增量延迟减半，哪种节省更多？给出两种方案的节省时间。','每次主存访问也会使用 L2。｜每级优化只按该级实际请求数获得收益，不影响其他级的访问概率。'],
 ['更大 L1 的代价','若把原本 L2 命中的访问全部变为 L1 命中，主存请求不变，但每次 L1 查询增加 1 ns，净耗时改变多少？','每个请求都要承受新 L1 开销。｜只有原来停在 L2 的请求能免掉一次 L2 延迟。原本去主存者仍经过全部层级。',3]
])
const addresses=[
 ['页内读','R',0x0123,4],['跨到只读页','W',0x1ffe,4],['取指权限','X',0x2000,4],['跨入空洞','R',0x2ffb,8],['别名映射','W',0x4001,16]
]
const mapTable=[['RW',9],['RWX',3],['R',12],null,['RW',9]]
arch('虚拟地址翻译',23,addresses.map(([tag,mode,x,n])=>{
 const i=x>>12,off=x%4096,end=(x+n-1)>>12
 const first=(mapTable[i][1]<<12)+off,pages=range(end-i+1).map(j=>i+j)
 const invalid=pages.find(p=>!mapTable[p]?.[0].includes(mode))
 const phys=pages.map(j=>mapTable[j]?hex(mapTable[j][1]*4096+(j===i?off:0)):'无映射')
 const aliases=mapTable.flatMap((t,k)=>t&&k!==i&&t[1]===mapTable[i][1]?[hex(k*4096+off,4)]:[])
 return [tag,'16 位虚拟地址，4 KiB 页。VPN 0、1、2、3、4 依次映射到页框 9(RW)、3(RWX)、12(R)、无、9(RW)，其余均无映射。访问 '+hex(x,4)+' 起的 '+n+' 字节，操作为 '+mode+'（R 读，W 写，X 取指）。只讨论翻译和权限。',
 '首 VPN '+i+'，偏移 '+hex(off,3)+'，首物理地址 '+hex(first,4),
 '共 '+pages.length+' 页，VPN '+v(pages)+'，各段首地址 '+v(phys),
 invalid==null?'所有页均允许此次 '+mode+' 操作。':'VPN '+invalid+' '+(mapTable[invalid]?'权限不足':'缺页，当前无映射'),
 '起始页还可覆盖 '+(4096-off)+' 字节，本次有 '+Math.max(0,n+off-4096)+' 字节位于下一页',
 '其他别名 '+v(aliases)+'，共享页框 '+mapTable[i][1]]
}),[
 ['首字节翻译','忽略权限，首字节的虚页号、页内偏移、物理地址各是什么？','4 KiB 页内地址需要 12 位。｜翻译只替换虚页号部分，偏移保持。物理地址为页框号乘 4096 加原偏移。'],
 ['分段地址','忽略权限，涉及哪些虚页？每个页内片段的物理起始地址是什么？无映射需注明。','跨页时重新查表。｜虚拟连续不要求物理连续，后续整页开头的页内偏移为 0。'],
 ['访问许可','假设每页都单独检查，整段操作能否直接完成？若不能，首个有问题的 VPN 和原因是什么？','有映射与有权限分别验证。｜每个覆盖页都必须有效且允许该操作，无映射与已映射但权限不足是两种不同障碍。'],
 ['边界字节','从起始地址到本页结束还可容纳多少字节？原操作中多少字节落在下一页？','算可用字节时包含起点。｜容量减首偏移是起始页可用长度，操作超出的部分才需要下一页。'],
 ['虚拟别名','忽略权限，哪些其他虚拟地址映射到首字节的同一物理位置？','查找同页框，再拼回原偏移。｜虚页号可以不同，只要页框号和页内偏移同时一致，访问的物理字节就相同。',3]
])
arch('TLB 与页表',23,traces.map(([tag,pages])=>{
 const x=simulateCache(pages,1,3),dir=simulateCache(pages,2,1),assoc=simulateCache(pages,1,2)
 const groups=pages.map(p=>p>>1),huge=simulateCache(groups,1,3)
 const times=pages.length*51+150*x.miss
 return [tag,'单进程依次读取虚拟页 '+v(pages)+'，所有页都驻留，数据访问不跨页。初始空的 TLB 默认 3 项全相联 LRU，页表 3 级，未命中完整走表。H 为翻译命中，M 为翻译缺失。',
 x.trace+'，末态从旧到新 '+v(x.lines[0]),
 'TLB 缺失 '+x.miss+' 次，页表读取 '+x.miss*3+' 次，真正缺页 0 次',
 '总计 '+times+' ns，平均 '+round(times/pages.length)+' ns',
 '直接映射 '+dir.trace+'，全相联 '+assoc.trace+'，减少 '+(dir.miss-assoc.miss)+' 次翻译缺失',
 '大页号 '+v(groups)+'，命中串 '+huge.trace+'，仍需 '+huge.miss+' 次走表']
}),[
 ['翻译复用','给出 TLB 逐次命中串及末态，从最久未用排到最近使用。','同页内的不同字节共享翻译。｜TLB 条目保存页粒度映射，已在表中的页再次出现就命中并刷新次序。'],
 ['页表流量','发生多少次 TLB 缺失、多少次页表项内存读取、多少次真正缺页？','所有页均驻留。｜TLB 不命中只表明翻译缓存缺项，三级页表每次完整遍历要访问三个页表项。'],
 ['串行翻译延迟','查 TLB 1 ns，每次主存读取 50 ns，页表和数据都从主存读。无重叠时整段和平均延迟是多少？','每个请求最终还要读取数据。｜每次固定成本为 TLB 查询加一次数据读取，缺失时再追加三级走表成本。',3],
 ['组冲突对比','仅对本问改成 2 项直接映射（虚页号取模 2）和 2 项全相联 LRU。分别求命中串和全相联减少的缺失数。','不同 TLB 要分别从空表回放。｜直接映射只能使用唯一槽位，等容量全相联则按全局最近性替换。'],
 ['大页覆盖','物理连续且对齐，若每对编号 2i 与 2i+1 的小页合成一个大页 i，仍用 3 项 TLB。写出大页号序列与命中串。','小页号最低位归入新页内偏移。｜每项覆盖大小翻倍，按原顺序把页号除以 2 向下取整再模拟。',3]
])

arch('向量并行',24,[
 ['完整向量',[2,-3,4,1,0,2,6,-1]],['短尾处理',[-2,0,1,3,5,7]],['完全失活',[-1,0,-2]],['正负交错',[1,-1,2,-2,3,-3,4,-4,5]],['分组分歧',[1,2,3,4,-1,-2,-3,-4]]
].map(([name,a])=>{
 const n=a.length,groups=range(Math.ceil(n/4)).map(i=>a.slice(i*4,i*4+4))
 const masks=groups.map(xs=>xs.map(x=>x>0?1:0).join('').padEnd(4,'0')),active=a.filter(x=>x>0).length
 const both=groups.filter(xs=>xs.some(x=>x>0)&&xs.some(x=>x<=0)).length,steps=groups.length+both
 return [name,'一条 4 路 SIMD 指令并行处理 4 个 32 位整数，按原顺序分组 '+v(a)+'，尾组越界通道全部屏蔽。条件为 x>0。',
 '向量组数 '+groups.length+'，尾组有效 '+groups.at(-1).length+' 路，未使用 '+(4*groups.length-n)+' 路',
 '掩码 '+v(masks)+'，真通道 '+active+' 个',
 v(a.map(x=>x>0?2*x:x)),
 '分歧组 '+both+'，发射 '+steps+' 次，有效槽占比 '+round(n/(4*steps)*100)+'%',
 '局部和 '+v(groups.map(g=>sum(g.filter(x=>x>0))))+'，规约值 '+sum(a.filter(x=>x>0))]
}),[
 ['尾组通道','完成一次逐元素映射至少要几个向量组？尾组有效与空置通道分别是多少？','总组数向上取整。｜最后不足四个元素也需要一组。专门处理尾部可以避免读取越界数据。',1],
 ['掩码生成','按输入顺序从左到右写出每组 4 位掩码，满足条件记 1，其他记 0。累计几个 1？','零不满足严格大于。｜有效掩码是边界掩码与条件掩码的交集，尾组未使用通道不能参与。'],
 ['条件写回','满足条件时把该元素乘 2，否则保留旧值。输出完整数组。','未命中的通道保持原值。｜带掩码更新只覆盖激活位，禁止把条件为假的原元素清零。',1],
 ['控制分歧','真、假两支各需一条不同指令，空分支可跳过，混合组要串行发两条。共有几个分歧组、几次发射？有效操作占全部发射通道的百分比是多少？','尾部越界不属于任何分支。｜每组至少发射一次，组内同时有两类有效元素才需额外一次。有效操作总数等于元素总数。',3],
 ['掩码规约','只对满足条件者求和。各组局部和以及最后总和是多少？','非激活通道用加法单位元填充。｜可先在各组内做水平规约，再合并各组结果。此处整数足够小，不涉及溢出。']
])
const coherence=[
 ['共享只读','AR BR AR BR'],['独占升级','AR AW AW BR'],['来回写','AW BW AW BW'],['读取脏行','BW AR AW BR'],['共享转独占','BR AR BW BR AW']
]
arch('缓存一致性',25,coherence.map(([name,raw])=>{
 const events=raw.split(' '),state=['I','I'],pairs=[],inv=[],requests=[],dirtyRead=[]
 for(const [i,e] of events.entries()){
  let u=e[0]==='A'?0:1,o=1-u,write=e[1]==='W'
  if(state[u]==='I')requests.push(i+1)
  if(state[o]==='M'&&state[u]==='I')dirtyRead.push(i+1)
  if(write){
   if(state[o]!=='I')inv.push(i+1)
   state[o]='I';state[u]='M'
  }else if(state[u]==='I'){
   if(state[o]==='I')state[u]='E'
   else state[o]=state[u]='S'
  }
  pairs.push(state.join(''))
 }
 return [name,'两个核 A 与 B 采用简化 MESI，初态 I/I。只访问同一缓存行，不发生容量替换。执行 '+raw+'，首字母是核，R 读、W 写。无其他持有者时读入 E，写后为 M，读到他核的 M 时两者变 S。',
  '逐步状态 '+v(pairs),'失效发生在第 '+v(inv)+' 步，共 '+inv.length+' 次',
  '缺行请求 '+v(requests)+'，共 '+requests.length+' 次',
  '取得他核脏数据的步骤 '+v(dirtyRead),
  '末态 '+pairs.at(-1)+'，'+(state.includes('M')?['A','B'][state.indexOf('M')]+' 持有唯一修改副本':'没有 M 持有者，两核均能本地读')]
}),[
 ['双核状态机','每步后分别写出 A 和 B 的状态对，不加分隔符，如初态 II。','S 可以共享，E 与 M 要独占。｜首次读若另一核已有副本，双方共享。写操作必须先取得唯一有效副本。'],
 ['写失效','哪些步骤会把另一核原本有效的副本变成 I？按 1 起算。','只有写入能在本模型中使别核失效。｜本来独占的再次写入不必使别人失效，因为另一核本来就没有有效副本。'],
 ['缺行流量','哪些步骤开始时访问者的行处于 I，必须请求行数据？按 1 起算，不把 S 升级请求计作缺行。','区分缺数据与缺写权限。｜S 状态已经拥有数据，写时需排除其他副本。I 状态则须从别处获取整行。'],
 ['脏数据转移','哪些步骤开始时另一个核处于 M，需要请求最新脏数据？从 1 起算，写操作也按普通字写分配。','M 持有唯一的最新值。｜他核对该行的读或普通局部写必须获取最新行数据，旧主存内容不足以直接供给。',3],
 ['最终所有者','给出末态并指出哪个核拥有修改过的独占副本，若无则说明。','最后一次写后是否又有跨核读？｜M 表示修改且独占，另一个核的读可让它降级并按题设转成共享。']
])
arch('矩阵访问与局部性',22,[
 ['整行一块',4,4,4],['短行共享',4,2,4],['两行冲突',4,8,4],['奇数跨度',3,5,4],['非方形窄表',6,3,2]
].map(([name,m,n,rows])=>{
 const block=(i,j)=>Math.floor((i*n+j)/4)
 const indices=range(m).flatMap(i=>range(n).map(j=>[i,j]))
 const ordered=indices.map(([i,j])=>block(i,j))
 const columns=range(n).flatMap(j=>range(m).map(i=>block(i,j)))
 const tiles=range(Math.ceil(m/2)).flatMap(I=>range(Math.ceil(n/2)).flatMap(J=>indices.filter(([i,j])=>i>>1===I&&j>>1===J).map(([i,j])=>block(i,j))))
 assert.equal(tiles.length,m*n)
 const a=simulateCache(ordered,rows,1),b=simulateCache(columns,rows,1),c=simulateCache(tiles,rows,1),f=simulateCache(columns,1,rows)
 return [name,'矩阵 '+m+'×'+n+' 按行紧密存放，从字节地址 0 开始，每项 4 B，行长 16 B 的直接映射缓存有 '+rows+' 行，块号对行数取余选槽。每种遍历从空缓存开始，只读一次每个元素，无预取。',
  '逐行首个元素所在块 '+v(range(m).map(i=>block(i,0)))+'，不同块 '+new Set(ordered).size+' 个',
  '逐行缺失 '+a.miss+' 次，命中 '+a.hits+' 次，'+a.trace,
  '逐列块号 '+v(columns)+'，缺失 '+b.miss+' 次',
  '块号 '+v(tiles)+'，分块缺失 '+c.miss+' 次，比分列少 '+(b.miss-c.miss)+' 次',
  '直接映射 '+b.miss+' 次，全相联 '+f.miss+' 次，变化 '+(f.miss-b.miss)+' 次']
}),[
 ['行首落点','逐行列出每一行首元素的块号，整张矩阵实际占几个不同内存块？','每个缓存块可放四项，矩阵行尾不补齐。｜第 i 行首元素下标为 i 乘列数，除以每块元素数并向下取整就得到块号。'],
 ['逐行扫描','外层行、内层列，求缺失数、命中数及命中串，H 为命中，M 为缺失。','同一块内的连续访问可复用刚装入的数据。｜顺序访问不回头，只要每个新块首次读取一次，此后块内访问都会命中。'],
 ['逐列扫描','外层列、内层行，依次访问哪些内存块？一共多少次缺失？','行间跨度由矩阵列数决定。｜按 i×列数+j 求线性下标，再取商得块号。完整模拟每个槽的变化，不能把同块重复都算命中。',3],
 ['局部分块','按 2×2 小块访问，块先按行排列，每块内也先行后列，残块只读有效项。列出访问块号和缺失数，比逐列少几次？','先枚举块的左上角。｜分块缩短同一行相邻元素的访问间隔，但收益仍取决于缓存容量和映射冲突。',3],
 ['相联度试验','保持逐列顺序，改为相同总行数的全相联 LRU。比较两种组织的缺失次数。','全相联取消固定槽位，容量不变。｜在直接映射中不同块只可能替换对应槽位，全相联则淘汰全局最久未用块，要分别模拟。',3]
])

const reading={
 rv,stack:cp('data_structures/stack_queue_modification'),
 bfs:cp('graph/breadth-first-search'),zero:cp('graph/01_bfs'),bellman:cp('graph/bellman_ford'),
 topo:cp('graph/topological-sort'),scc:cp('graph/strongly-connected-components'),bridge:cp('graph/bridge-searching'),
 mst:cp('graph/mst_kruskal'),aho:cp('string/aho_corasick'),hash:cp('string/string-hashing'),
 segment:cp('data_structures/segment_tree'),fenwick:cp('data_structures/fenwick')
}
for(const subject of ['ds','arch']){
 const lines=readFileSync(new URL('algorithms-'+subject+'.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
 for(const [i,row] of lines.entries()){
  const fields=row.split('|')
  assert.equal(fields.length,8)
  const [topic,link,level,title,q,answer,explain,hint]=fields
  const url=reading[link]||base.find(c=>c.id===subject+'-'+link).url
  bank.push({id:subject+'-'+(1501+i),subject,topic,title,q:q+'？',answer,hint,explain,level:Number(level),url})
 }
}
for(const subject of ['arch','ds']){
 const s=bank.filter(q=>q.subject===subject)
 assert.ok(s.length>=500)
 assert.ok(new Set(s.map(q=>q.topic)).size>=20)
}
const used=new Set([...base,...hot].map(q=>q.q))
const ids=new Set([...base,...hot].map(q=>q.id))
const titles=new Set()
for(const c of bank){
 assert.ok(!used.has(c.q),c.q)
 assert.ok(!ids.has(c.id),c.id)
 assert.ok(!titles.has(c.title),c.title)
 used.add(c.q);ids.add(c.id);titles.add(c.title)
 for(const k of ['topic','title','q','answer','hint','explain','url']){
  assert.ok(typeof c[k]==='string'&&c[k].trim()&&!/NaN|undefined|\ufffd/.test(c[k]),c.id+' '+k)
 }
 assert.ok(c.url.startsWith('https://'))
 assert.ok([1,2,3].includes(c.level))
 if(c.subject==='hot')assert.ok(c.explain.includes('O(')&&c.code)
}
for(const c of hot)assert.equal(new Set(bank.filter(q=>q.parent===c.id).map(q=>q.kind)).size,4)
writeFileSync(new URL('../../bank/algorithms-extra.json',import.meta.url),JSON.stringify(bank,null,2)+'\n')
for(const subject of ['ds','arch','hot']){
 const s=bank.filter(c=>c.subject===subject)
 console.log(subject,s.length,'cards,',new Set(s.map(c=>c.topic)).size,'topics, levels:',[1,2,3].map(i=>s.filter(c=>c.level===i).length))
}
