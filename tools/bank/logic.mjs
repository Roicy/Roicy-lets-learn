import {seq,bank} from './exam-lib.mjs'
const {add,int,pick,shuffle,save,rows}=bank('logic',719)
const perm=(a,n=a.length)=>n? a.flatMap(x=>perm(a.filter(y=>y!==x),n-1).map(b=>[x,...b])):[[]]
const people=[...'甲乙丙丁戊'],orders=perm(people),line=a=>a.join('→')
function series(topic,fn,count=25){
 const seen=new Set()
 for(let i=0;seen.size<count;i++){
  if(i>10000)throw Error(topic)
  const data=fn(seen.size,i)
  if(!data||seen.has(data[1]))continue
  seen.add(data[1]);add(topic,...data)
 }
}
const clues=[]
for(const [a,b] of perm(people,2)){
 const d=p=>p.indexOf(b)-p.indexOf(a)
 clues.push([a+'在'+b+'之前',p=>d(p)>0],[a+'紧接在'+b+'之后',p=>d(p)===-1],[a+'比'+b+'早两个位置',p=>d(p)===2])
 if(a<b)clues.push([a+'与'+b+'不相邻',p=>Math.abs(d(p))>1],[a+'与'+b+'相隔恰好两人',p=>Math.abs(d(p))===3])
}
function minimize(set,test){
 let remain=set
 const trace=[],used=[]
 for(const [clue,valid] of test){
  const next=remain.filter(valid)
  if(next.length===remain.length||!next.length)continue
  trace.push(next.length);used.push(clue);remain=next
  if(next.length===1)return [used,remain[0],trace]
 }
}
series('顺序约束',i=>{
 const goal=pick(orders)
 const [h,s,n]=minimize(orders,shuffle(clues.filter(c=>c[1](goal))))
 if(n.length<4)return
 return ['出场次序 · '+h[0],'甲乙丙丁戊各出场一次。'+h.join('，')+'。请排出从早到晚的完整次序。',line(s),'先连起固定间距的人，再把其他人插进空位。','五个人共 120 种顺序。依次用每条线索筛选，剩余排列数为 '+line(n)+'。最后只剩 '+line(s)+'。',n.length>4?3:2,orders.map(line)]
})
const games=[
 ['工坊',[...'陶木印绣纸']],['柜子',[...'红橙蓝紫绿']],['书籍',[...'诗史画曲谱']],['展区',[...'东南西北中']],['花种',[...'梅兰竹菊荷']]]
series('配对推理',i=>{
 const [name,objects]=games[i%5],all=perm(objects),goal=pick(all)
 const pool=people.flatMap((a,j)=>objects.map(o=>[a+'未选'+o,p=>p[j]!==o])).concat(perm(people,2).map(([a,b])=>{
 const j=people.indexOf(a),k=people.indexOf(b),pair=shuffle([goal[j],goal[k]])
 return [a+'和'+b+'两人合选了'+pair.join('与'),p=>pair.includes(p[j])&&pair.includes(p[k])]
 }))
 const [h,s,n]=minimize(all,shuffle(pool.filter(c=>c[1](goal))))
 if(h.length>7||h.length<4)return
 return [name+'分配 · '+h[0],'甲乙丙丁戊各选一个不同的'+name+'，代号有'+objects.join('、')+'。'+h.join('，')+'。按甲到戊的顺序写出代号。',s.join(''),'交叉检查两人组合中重复出现的对象。','从一一对应的 120 种分配出发，依题意逐条排除后还剩 '+line(n)+' 种。对应关系为'+people.map((p,j)=>p+'选'+s[j]).join('，')+'。',3,all.map(p=>p.join(''))]
})
series('真假陈述',i=>{
 const a=people.slice(0,4+i%2),statements=a.map((speaker,j)=>{
 const [x,y]=shuffle(a)
 return pick([['是'+x,p=>p===x],['不是'+x,p=>p!==x],['是'+x+'或'+y,p=>[x,y].includes(p)],['既非'+x+'也非'+y,p=>p!==x&&p!==y]])
 })
 const tally=a.map(p=>statements.filter(s=>s[1](p)).length),n=pick(tally)
 if(tally.filter(x=>x===n).length!==1||!n||n===a.length)return
 const who=a[tally.indexOf(n)]
 return ['谁拿到了奖牌 · '+n+' 句为真',a.join('')+'中只有一人获奖。'+statements.map(([s],k)=>a[k]+'说“'+s+'”。').join('')+'恰好有 '+n+' 人说真话。谁获奖？',who,'逐个假设获奖者，不要默认获奖者说真话。','假设'+a.join('、')+'依次是获奖者，对应的真话数依次为 '+tally.join('、')+'。只有'+who+'符合。',2,a]
})
const codepool=perm(seq(6),3)
function match(x,y){const n=x.filter((a,j)=>a===y[j]).length;return [n,x.filter(a=>y.includes(a)).length-n]}
series('密码破译',()=>{
 const goal=pick(codepool)
 const [h,s,n]=minimize(codepool,shuffle(codepool).filter(p=>p!==goal).map(p=>{
  const [x,y]=match(p,goal)
  return [p.join('')+' 得 ('+x+','+y+')',t=>match(p,t).join()===[x,y].join()]
 }))
 if(h.length<3||n[0]===1)return
 return ['猜数 · '+h[0],'从 0 到 5 选三个不同数字排成一串，首位可以是 0。每次猜测的反馈为（数字和位置全对的个数，数字对但位置错的个数）。\n'+h.join('，')+'。找出原串。',s.join(''),'两项相加是命中数字的总数。先找能排除多个数字的反馈。','不重复排列共有 6×5×4 种。依次检查每次反馈，候选数依次降为 '+line(n)+'。把 '+s.join('')+' 代入可逐项得到上述反馈。',3]
})
const bin=n=>seq(1<<n).map(x=>seq(n).map(i=>(x>>i)&1)),sum=a=>a.reduce((x,y)=>x+y,0)
series('天平称量',()=>{
 const a=[...'ABCDEFGH'],possible=a.flatMap(x=>[x+'重',x+'轻']),goal=pick(possible)
 const tests=seq(30).map(()=>{
  const m=2+int(3),p=shuffle(a),l=p.slice(0,m),r=p.slice(m,m*2)
  const weigh=t=>(l.includes(t[0])?1:r.includes(t[0])?-1:0)*(t[1]==='重'?1:-1)
  return [l.join('')+' 对 '+r.join('')+'，'+['右重','平衡','左重'][weigh(goal)+1],t=>weigh(t)===weigh(goal)]
 })
 const result=minimize(possible,tests)
 if(!result||result[0].length!==3)return
 const [h,s,n]=result
 return ['假币定位 · '+h[0],'A 至 H 八枚硬币中恰有一枚质量异常，可能偏重或偏轻。其余等重。天平左盘对右盘的三次结果如下。\n'+h.join('。\n')+'。\n哪枚异常，偏重还是偏轻？',s,'平衡排除盘中所有硬币。倾斜意味着重币在重侧或轻币在轻侧。','先列出 16 种可能。三次称量后依次剩 '+line(n)+' 种。若为 '+s+'，每次只需看 '+s[0]+' 在哪一侧，就能复核盘面的变化。',3,possible]
})
series('相邻交换',()=>{
 const from=pick(orders),to=pick(orders),rank=from.map(x=>to.indexOf(x)+1),inv=rank.map((v,i)=>rank.slice(i+1).filter(x=>x<v).length),n=sum(inv)
 if(n<3)return
 return ['排队换位 · '+from.join(''),'队伍从 '+from.join('')+' 调整为 '+to.join('')+'。每次只能交换一对相邻的人，至少几次？',n,'先把每个人替换成目标队伍里的名次。','目标名次序列为 '+rank.join('、')+'。每项右边更小的数分别有 '+inv.join('、')+' 个。一次相邻交换至多修正一个逆序，反复交换相邻逆序恰好用 '+n+' 次。',2,seq(11)]
})
function bfs(start,goal,moves,key=x=>x.join(',')){
 const q=[[start,[]]],seen=new Set([key(start)])
 for(const [s,path] of q){
  if(goal(s))return path
  for(const [t,step] of moves(s))if(!seen.has(key(t))){seen.add(key(t));q.push([t,[...path,step]])}
 }
}
series('量水问题',()=>{
 const a=int(6)+3,b=a+1+int(6),v=1+int(b-1)
 const path=bfs([0,0],([x,y])=>x===v||y===v,([x,y])=>{
 const m=Math.min(x,b-y),n=Math.min(y,a-x)
 return [[a,y],[x,b],[0,y],[x,0],[x-m,y+m],[x+n,y-n]].map(p=>[p,'('+p.join(',')+')'])
 })
 if(!path||path.length<5||path.length>13)return
 return ['双壶取水 · '+a+' 与 '+b+' 升','两只无刻度空壶容量分别为 '+a+' 和 '+b+' 升。一次只可装满一壶、倒空一壶或互倒至一壶空或另一壶满。水源充足，最少几步能让某壶正好有 '+v+' 升？',path.length+' 步','用一对数字记两壶里的水量，按一步能到达的状态分层。','按容量从小到大记录余量。从 (0,0) 出发，枚举装、倒、互倒这六种操作，跳过已见状态。首次命中在第 '+path.length+' 层。一条最短路径为 '+line(path)+'。',3]
})
series('过桥调度',()=>{
 const times=shuffle(seq(16)).slice(0,4+int(2)).sort((a,b)=>a-b).map(x=>x+1),n=times.length
 const left=times.slice(),steps=[]
 while(left.length>3){
 const a=left[0],b=left[1],z=left.pop(),y=left.pop()
 if(a+2*b+z<2*a+y+z)steps.push([a,b],[-a],[y,z],[-b])
 else steps.push([a,z],[-a],[a,y],[-a])
 }
 const [a,b,c]=left
 if(c)steps.push([a,b],[-a],[a,c]);else steps.push([a,b])
 const costs=steps.map(s=>Math.abs(Math.max(...s))),best=sum(costs)
 return ['手电接力 · '+times.join(' / '),n+' 人同侧出发，独自过桥用时分别为 '+times.join('、')+' 分钟。每次一或两人持唯一的灯同行，按较慢者用时。所有人到对岸最少需几分钟？',best+' 分钟','比较最快者逐个护送和最慢两人结伴的代价。','以用时代表每人。每轮送走最慢两人，比较由最快者两次护送与由最快两人接力送灯的开销。可行最优顺序为 '+steps.map(s=>s[0]<0?-s[0]+'返':s.join('和')+'过').join('，')+'。共 '+costs.join('+')+' = '+best+' 分钟。',3]
})
series('网格路径',()=>{
 const side=4+int(3),ban=shuffle(seq(side*side).slice(1,-1)).slice(0,4+int(3))
 const grid=seq(side).map(()=>Array(side).fill(0))
 for(const r of seq(side))for(const c of seq(side))if(!ban.includes(r*side+c))grid[r][c]=r+c?(grid[r-1]?.[c]||0)+(grid[r][c-1]||0):1
 const n=grid.at(-1).at(-1)
 if(n<3)return
 const mat=grid.map((row,r)=>row.map((v,c)=>ban.includes(r*side+c)?'×':v).join('　')).join('\n')
 return ['避开障碍 · '+side+' 阶方格',side+'×'+side+' 的格子中从左上格到右下格，只走右或下的相邻格。行列从 1 起，不能进入 '+ban.map(i=>'('+[1+Math.floor(i/side),1+i%side]+')').join('、')+'，有多少条路径？',n,'从起点填 1，每格只可能从上面或左边走来。','障碍贡献为 0。每个普通格将上、左两格相加，越界也算 0。逐行结果为\n'+mat+'\n右下格即总数。',2]
})
series('开关翻转',()=>{
 const n=6,buttons=seq(n).map((_,j)=>shuffle(seq(n)).slice(0,2+int(2)).sort())
 if(new Set(buttons.map(b=>b.join())).size<n)return
 const output=p=>seq(n).map(k=>sum(p.map((v,j)=>buttons[j].includes(k)?v:0))%2).join('')
 const states=bin(n),goal=output(pick(states)),solutions=states.filter(s=>output(s)===goal).sort((a,b)=>sum(a)-sum(b))
 if(sum(solutions[0])<3)return
 const path=solutions[0].flatMap((v,j)=>v?[j]:[])
 return ['灯阵 · 目标 '+goal,'六盏灯起初全灭。按键 A 到 F 各翻转以下编号的灯。\n'+buttons.map((v,j)=>'ABCDEF'[j]+' 翻转 '+v.map(k=>k+1).join('、')).join('，')+'。\n从 1 到 6 按亮为 1、灭为 0 记，至少按几次得到 '+goal+'？给出一种按法。',path.length+' 次，例如 '+path.map(j=>'ABCDEF'[j]).join('、')+'。','同一按键按两次会抵消，顺序不影响结果。','每个键只需考虑按与不按，共 64 种组合，其中 '+solutions.length+' 种可达目标，最少按键数为 '+path.length+'。逐次状态为 '+line(['000000',...path.map((_,k)=>output(seq(6).map(i=>+path.slice(0,k+1).includes(i))))])+'。',3]
})
series('轮流取数',()=>{
 const piles=seq(6+int(3)).map(()=>int(17)+1)
 const memo=new Map()
 function play(l,r){
  if(r<l)return [0,[]]
  const key=l+','+r
  if(!memo.has(key)){
   const a=play(l+1,r),b=play(l,r-1)
   memo.set(key,[[piles[l]-a[0],[piles[l],...a[1]]],[piles[r]-b[0],[piles[r],...b[1]]]].sort((x,y)=>y[0]-x[0])[0])
  }
  return memo.get(key)
 }
 const [diff,steps]=play(0,piles.length-1)
 return ['两端取牌 · '+piles[0]+' 或 '+piles.at(-1),'一排牌从左到右为 '+piles.join('、')+'。两人交替拿走最左或最右一张，拿完为止，都要让自己的总分尽可能高。先手最多能保证多少分？',(sum(piles)+diff)/2,'面对一段牌，先算当前玩家能领先对方多少。','某端的得分减去对手在剩余区间的最优分差，就是取该端的净优势。空区间分差为 0，两端取较大值。最优分差为 '+diff+'。一种双方都最优的取法是 '+line(steps)+'，先手拿第奇数张。',3]
})
series('取石博弈',()=>{
 const moves=[1,...shuffle(seq(8).slice(2)).slice(0,2).sort()],n=int(21)+13
 const win=[false]
 for(let i=1;i<=n;i++)win.push(moves.some(x=>i>=x&&!win[i-x]))
 const ok=moves.filter(x=>!win[n-x])
 if(!ok.length)return
 return ['必胜首步 · 每次 '+moves.join('/')+' 颗','桌面有 '+n+' 颗石子，两人轮流从 '+moves.join('、')+' 中任选一个数取走对应数量，不能多取，取走最后一颗者胜。列出所有保证先手获胜的第一步。',ok.join(' 或 ')+' 颗','从 0 颗时轮到的人已经输了开始向上推。','能走到必败态的局面为必胜态，其余为必败态。到 '+n+' 为止的必败余量是 '+seq(n+1).filter(i=>!win[i]).join('、')+'。从 '+n+' 减去允许步长，能落入这些余量的取法即答案。',2]
})
series('资源分配',()=>{
 const weights=seq(6).map(()=>int(8)+2),values=seq(6).map(()=>int(17)+3),cap=10+int(10)
 const dot=(p,x)=>sum(x.map((v,j)=>v*p[j]))
 const feasible=bin(6).filter(p=>dot(p,weights)<=cap).sort((x,y)=>dot(y,values)-dot(x,values))
 const sol=feasible[0],best=dot(sol,values)
 if(dot(feasible[1],values)===best||sum(sol)<2)return
 const show=p=>p.flatMap((v,j)=>v?['ABCDEF'[j]]:[]).join('、')
 return ['背包取舍 · 容量 '+cap,'A 到 F 六件物品的（重量，分值）分别为 '+weights.map((w,j)=>'('+w+','+values[j]+')').join('、')+'，每件仅有一份且不能拆开。背包限重 '+cap+'，选哪些能使总分最高？',show(sol)+'，总分 '+best+'。','先按重量排除超载组合，再比较组合分值，单看分值与重量的比值可能出错。','每件取或不取，共有 64 个子集，其中 '+feasible.length+' 个未超重。最优组合重量 '+dot(sol,weights)+'，总分 '+best+'。次高的一种组合 '+show(feasible[1])+' 得 '+dot(feasible[1],values)+' 分。',2]
})
series('图上寻路',()=>{
 const nodes=[...'ABCDEF'],edges=shuffle(perm(nodes,2).filter(([u,v])=>u<v&&u+v!=='AF')).slice(0,8).map(([u,v])=>[u,v,1+int(9)])
 function visit(path,dist){
  const tail=path.at(-1)
  if(tail==='F')return [[path,dist]]
  return edges.flatMap(([u,v,w])=>{
   const to=tail===u?v:tail===v?u:null
   return !to||path.includes(to)?[]:visit([...path,to],dist+w)
  })
 }
 const all=visit(['A'],0).sort((a,b)=>a[1]-b[1])
 if(all.length<3||all[0][1]===all[1][1]||all[0][0].length<4)return
 const [p,d]=all[0]
 return ['最短路线 · '+edges[0].slice(0,2).join('')+' 段','小镇间的双向道路如下，括号内为里程。\n'+edges.map(([u,v,w])=>u+v+'('+w+')').join('，')+'。\n从 A 到 F 最短怎么走？总里程多少？',line(p)+'，共 '+d+'。','从 A 开始，每次扩展累计里程最小的未确定地点。','各段均为正数，最短路线不会绕圈。共有 '+all.length+' 条不重复经过同一地点的路线。最短三条为 '+all.slice(0,3).map(([path,len])=>line(path)+'（'+len+'）').join('、')+'。',2]
})
series('棋盘放置',()=>{
 const n=5,ban=shuffle(seq(25)).slice(0,5+int(4))
 const all=perm(seq(n)).filter(p=>p.every((v,r)=>!ban.includes(r*n+v)&&p.slice(0,r).every((x,j)=>Math.abs(x-v)!==r-j)))
 if(!all.length||all.length>4)return
 const show=p=>p.map(i=>i+1).join('')
 return ['错位排布 · '+ban.length+' 个禁格','5×5 的格子里每行放一个点，各点不能同列，也不能同斜线（两个对角方向均算）。禁用坐标为 '+ban.map(i=>'('+[1+Math.floor(i/5),1+i%5]+')').join('、')+'。行列从 1 起，有几种放法？',all.length,'将每行选中的列号排成 1 到 5 的一个排列。','只需枚举 120 个排列。先去掉触及禁格的情况，再检查任意两行之差的绝对值是否等于对应列差的绝对值，相等则淘汰。按每行列号顺序，所有可行解为 '+all.map(show).join('、')+'。',3,seq(7)]
})
series('折叠与镜像',()=>{
 const ops=shuffle(['沿竖直中线左右翻转','沿水平中线上下翻转','顺时针转 90°','沿左上到右下的对角线翻转','逆时针转 90°']).slice(0,3+int(3))
 const start=shuffle(seq(25)).slice(0,3)
 const transform=([r,c],op)=>op.startsWith('沿竖')?[r,6-c]:op.startsWith('沿水')?[6-r,c]:op.startsWith('顺')?[c,6-r]:op.startsWith('逆')?[6-c,r]:[c,r]
 const show=a=>a.map(p=>'('+p.join(',')+')').join(' ')
 let state=start.map(i=>[1+Math.floor(i/5),1+i%5])
 const initial=show(state),track=ops.map(o=>show(state=state.map(p=>transform(p,o))))
 if(track.at(-1)===initial)return
 return ['旋转追踪 · '+initial,'5×5 方格里红、黄、蓝点依次位于 '+initial+'。从左上起用（行,列）编号 1 至 5。每步均以当前画面为准，按顺序'+ops.join('，再')+'。按原颜色顺序写出最终坐标。',show(state),'只跟一个点走完整个过程，再复用坐标变换。','左右翻转令列变为 6−列，上下翻转令行变为 6−行，沿主对角线翻转交换行列。顺时针映到（列,6−行），逆时针映到（6−列,行）。逐步得到\n'+track.join('\n')+'。',2]
})
series('环形报数',()=>{
 const n=int(8)+7,m=int(5)+2,first=int(n),a=seq(n).map(i=>1+i)
 let j=first
 const gone=[]
 while(a.length>1){
  j=(j+m-1)%a.length;gone.push(...a.splice(j,1))
 }
 return ['围圈淘汰 · '+n+' 人报 '+m,'编号 1 到 '+n+' 的人按编号顺时针围成一圈。从 '+(first+1)+' 号报 1，顺时针数到 '+m+' 的人出圈。其下一位重新报 1。最后留下谁？',a[0]+' 号','当前起点本身报 1，所以向后移动的位数比报数少 1。','以剩余人数为模，当前位置加 '+(m-1)+' 得出圈下标。删除此人后，从原下标对应的下一人重报。出圈次序为 '+line(gone)+'，最后剩 '+a[0]+' 号。',2,seq(n).map(x=>x+1+' 号')]
})
series('算式构造',()=>{
 const numbers=shuffle(seq(9)).slice(0,4).map(x=>x+1).sort()
 function solve(a){
  if(a.length===1)return a[0].v===24?a[0].s:null
  for(const [x,y] of perm(a,2)){
   for(const [op,f] of [['+', (a,b)=>a+b],['−',(a,b)=>a-b],['×',(a,b)=>a*b],['÷',(a,b)=>a/b]]){
    const v=f(x.v,y.v)
    if(!Number.isInteger(v)||v<=0)continue
    const r=solve([...a.filter(e=>e!==x&&e!==y),{v,s:'('+x.s+op+y.s+')'}])
    if(r)return r
   }
  }
 }
 const s=solve(numbers.map(v=>({v,s:String(v)})))
 if(s)return ['巧算 24 · '+numbers.join('、'),'用 '+numbers.join('、')+' 各一次，允许加减乘除和括号，中间结果必须是正整数。怎样得到 24？',s+' = 24','先凑 3×8、4×6 或 24 的邻数。','先算最内层括号，再与剩余数字组合。'+s+' 中每个原数恰出现一次。系统搜索时每步选两个数合并，剔除非整数和非正结果，直至只剩 24。答案可不唯一。',2]
})
series('余数推理',()=>{
 const mods=shuffle([3,4,5,7,8,9,11]).slice(0,3),goal=int(78)+20
 const ok=x=>mods.every(m=>x%m===goal%m)
 const answers=seq(120).filter(x=>x>9&&ok(x))
 if(answers.length!==1||mods.some(m=>goal%m===0))return
 const show=m=>'除以 '+m+' 余 '+goal%m
 const cand=seq(120).filter(x=>x>9&&mods.slice(0,2).every(m=>x%m===goal%m))
 return ['余数筛选 · '+mods.join(' / '),'一个整数介于 10 和 119 之间（含两端），'+mods.map(show).join('，')+'。它是多少？',goal,'先满足第一个余数条件，按第一个除数等步长往上列。','先按 '+show(mods[0])+' 列候选，再用第二个条件筛选，得到 '+cand.join('、')+'。逐一检查 '+show(mods[2])+'，只剩 '+goal+'。',2]
})
series('任务依赖',()=>{
 const letters=[...'ABCDEF'],dur=seq(6).map(()=>int(6)+1),end=[],parents=[]
 const tasks=letters.map((x,j)=>{
  const pre=j?shuffle(seq(j)).slice(0,1+int(2)).sort():[]
  parents.push(pre)
  end.push(dur[j]+Math.max(0,...pre.map(k=>end[k])))
  return x+' 用 '+dur[j]+' 天'+(j?'，须等 '+pre.map(k=>letters[k]).join(' 和 ')+' 完成':'，可直接开始')
 })
 const time=Math.max(...end)
 if(sum(dur)===time)return
 return ['并行排期 · '+tasks[5],'六项工作的人手互不冲突，可以并行，依赖满足可立即开工。\n'+tasks.join('。\n')+'。\n全部完成最少需多少天？',time+' 天','一项工作要等其所有前置工作完成，取其中最晚的时间。','从时刻 0 开始，最早完成时间等于前置工作最晚完成时间加本项用时。依次为 '+end.map((v,j)=>letters[j]+' 第 '+v+' 天末').join('，')+'。取最大值即可。',2]
})
const short=`赛跑名次|赛跑途中你超过了当时的第二名。无人并列且这时没有其他名次变化。你现在第几名？|第二名。|想想你占据的是谁的位置。|前方原本有第一和第二，超过第二后你前方仍有第一。
排队人数|同一列队伍里，小林从前数第 9，从后数第 13。队伍共多少人？|21 人。|两次计数都包含谁？|前面 8 人，后面 12 人，加上小林，共 8+12+1 人。
时钟敲响|一口钟匀速敲 4 下，从第一响到第四响相隔 6 秒。敲 9 下从第一响到最后一响要几秒？|16 秒。|数间隔而非响声。|4 响之间有 3 个间隔，每个 2 秒。9 响有 8 个间隔。
小径栽树|长 60 米的直路从起点到终点每隔 5 米种一棵树，两端都种。若将同样长的路改成闭合圆环，等距种植会少几棵？|少 1 棵。|闭合后两端重合。|直路有 12 段、13 个端点。圆环仍为 12 段，首尾共用一个点，只有 12 个位置。
蜗牛爬井|井深 10 米，蜗牛每天白天上爬 3 米，未出井时夜间下滑 2 米。第几天出井？|第 8 天。|最后一次到达井口后不再下滑。|前 7 个昼夜净爬 7 米，第 8 天白天再爬 3 米便到井口。
荷叶翻倍|池中荷叶覆盖面积每天翻倍，第 30 天恰好铺满。哪天铺满四分之一？|第 28 天。|从满池向前倒推。|第 29 天是满池的一半，再退一天变为四分之一。
两父两子|两位父亲和两位儿子同行，每人恰吃一个苹果，总共吃了三个。怎样解释？|祖父、父亲和儿子三代同行。|一个人可以有两种身份。|中间一代既是老人的儿子，也是孩子的父亲。两个称呼对应的集合有交集。
握手邀请|聚会有 7 人，每两人恰好握手一次。主持人只数自己和别人握手的次数，会比总数少多少？|少 15 次。|漏掉的是其余人之间的握手。|另外 6 人每两人一组，共有 6×5÷2 = 15 次握手没有被数到。
抽屉里的手套|抽屉中有同一尺码同一颜色的 5 只左手套、5 只右手套。黑暗中至少取几只，才能保证配成一双？|6 只。|设想最不利的抽取顺序。|前 5 只可能全为同侧，第 6 只必能保证左右都有。
一笔连线|纸上正方形画了四条边，另画一条对角线 AC。每条线恰好走一次，不离纸，应该从哪两点之一出发？|从 A 或 C 出发。|数每个顶点连了几条线。|只有 A、C 连接三条线，必须是起点和终点。例如 A→B→C→D→A→C。
翻面奇偶|四枚硬币均为正面，每次必须翻转两枚不同的硬币，能否使恰好一枚为反面？|不能。|看反面数的奇偶性。|每次反面数改变 2、0 或 −2，初始为偶数，始终不可能成为奇数。
玫瑰分组|12 枝玫瑰均分给三人，每人 4 枝，同时要求原来的花篮里仍有 4 枝。怎样分？|给两人各 4 枝，第三人连篮拿走剩下的 4 枝。|分到花不一定要把花拿出篮子。|第三人的花放在原篮里。三份互不重叠，合计仍为 12 枝。
两面涂色|一张纸只有正面涂红。连续对折两次后完全展开，不考虑破损与颜色转移。涂红面积占原纸两面总面积的多少？|二分之一。|区分展开后的面积和折叠时可见的面积。|折叠不改变纸面已有颜色。红色覆盖一整面，总计有两面。
杯子排队|从左到右六个同样的杯子，前三杯满水，后三杯为空。只拿起一个杯子再放回原位，怎样让满杯与空杯交替排列？|把第二杯的水全部倒进第五杯，再把第二杯放回。|可以改变杯中内容。|目标为满空满空满空。只需让第二杯变空、第五杯变满，其他四杯保持不动。
平均速度|骑车去程每小时 12 千米，原路返回每小时 6 千米，中途不停。全程平均速度是多少？|每小时 8 千米。|等路程不等于等时间。|设单程 12 千米。去程 1 小时，回程 2 小时，全程 24 千米除以 3 小时。
方格计数|一个 3×3 的方格棋盘，沿现有格线可以找到多少个大小不限的正方形？|14 个。|别漏掉由小格拼成的较大正方形。|边长 1、2、3 格的正方形分别有 9、4、1 个。
纸带剪切|不折叠、不堆叠，一次只把一段纸带剪成两段。把一根纸带分成七段要剪几次？|6 次。|每一剪新增几段？|初始 1 段，每次净增 1 段，需增加 6 段。
数字出现次数|给 1 到 30 的房门写十进制号码，一共要写几次数字 2？|13 次。|十位和个位分别数。|个位是 2 的有 2、12、22。十位是 2 的有 20 至 29 共 10 个，22 应计两次。
生日星期|某人的生日是 3 月 1 日，某年当天是星期二，次年为闰年。次年的生日是星期几？|星期四。|确认这两个日期之间是否有 2 月 29 日。|从今年 3 月到次年 3 月跨过次年的闰日，相隔 366 天，除以 7 余 2。
反向读数|一个没有前导零的两位数，各位数字和为 9。把十位与个位互换，所得数比原数大 27。原数是多少？|36。|交换后差值是两位数字之差的 9 倍。|十位记作 a，个位为 b。由 b−a=3 且 a+b=9 得 a=3，b=6。`
for(const row of short.split('\n'))add('趣味推理',...row.split('|'),1)
save()
