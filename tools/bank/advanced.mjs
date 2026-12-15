import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const ref=[
 "https://en.cppreference.com/w/cpp/language.html",
 "https://en.cppreference.com/w/cpp/container.html",
 "https://en.cppreference.com/w/cpp/algorithm.html",
 "https://en.cppreference.com/w/cpp/thread.html",
 "https://en.cppreference.com/w/cpp/memory.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html",
 "https://docs.oracle.com/javase/specs/jls/se21/html/index.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/package-summary.html",
 null,
 null,
 null,
 "https://scikit-learn.org/stable/modules/model_evaluation.html",
 "https://zh.d2l.ai/",
 "https://spinningup.openai.com/en/latest/spinningup/rl_intro.html",
 "https://spinningup.openai.com/en/latest/spinningup/rl_intro2.html",
 "https://spinningup.openai.com/en/latest/algorithms/ppo.html",
 "https://spinningup.openai.com/en/latest/algorithms/sac.html",
 null,
 null,
 "https://en.cppreference.com/w/cpp/numeric.html",
 "https://en.cppreference.com/w/cpp/ranges.html",
 "https://en.cppreference.com/w/cpp/utility.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/package-summary.html",
 null,
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/package-summary.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html",
 null,
 "https://docs.oracle.com/javase/specs/jvms/se21/html/index.html",
 "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html",
 "https://en.cppreference.com/w/cpp/string/basic_string.html",
 "https://scikit-learn.org/stable/modules/preprocessing.html",
 "https://scikit-learn.org/stable/modules/cross_validation.html",
 "https://huggingface.co/docs/transformers/en/main_classes/text_generation",
 "https://huggingface.co/docs/transformers/en/tokenizer_summary",
 "https://spinningup.openai.com/en/latest/algorithms/td3.html",
 null,
 null,
 "https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/",
 "https://arxiv.org/abs/1506.02438",
 "https://arxiv.org/abs/2203.02155",
 null,
 null,
 "https://arxiv.org/abs/2106.09685",
 "https://scikit-learn.org/stable/modules/clustering.html",
 null,
 "https://scikit-learn.org/stable/modules/decomposition.html",
 "https://scikit-learn.org/stable/modules/feature_selection.html",
 "https://scikit-learn.org/stable/modules/calibration.html",
 "https://scikit-learn.org/stable/modules/linear_model.html",
 "https://scikit-learn.org/stable/modules/ensemble.html",
 "https://scikit-learn.org/stable/modules/svm.html",
 "https://scikit-learn.org/stable/modules/neighbors.html",
 "https://scikit-learn.org/stable/modules/outlier_detection.html",
 null,
 "https://scikit-learn.org/stable/modules/naive_bayes.html",
 null,
 null,
 "https://arxiv.org/abs/2005.01643",
 null,
 null,
 null,
 null,
 "https://arxiv.org/abs/1710.02298",
 null,
 null,
 null,
 null,
 "https://arxiv.org/abs/1706.03762",
 null,
 null,
 null,
 "https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html",
 null,
 null,
 null,
 null,
 null,
 null,
 "https://arxiv.org/abs/1707.01495",
 null,
 null,
 "https://arxiv.org/abs/2006.04779",
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null,
 null
]
const base=JSON.parse(fs.readFileSync(root+'bank/advanced.json','utf8'))
const cards=[],used=new Set(base.map(x=>x.q)),titles=new Set()
const names={cpp:'C++20',java:'Java 21',ai:'机器学习',rl:'强化学习'}
const serial={}
const repo='https://github.com/datawhalechina/easy-rl/blob/master/docs/'
function put(subject,topic,url,title,q,answer,explain,hint,level,options){
 const id=subject+'-'+(serial[subject]=(serial[subject]||1000)+1)
 const row={id,subject,topic,title,q,answer,explain,hint,level,url}
 if(options){
  const choices=[...options]
  for(let i=3;i>0;i--){const j=Math.floor(rand()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
  row.choices=choices
  row.correct=choices.indexOf(options[0])
  assert(choices.length===4&&new Set(choices).size===4&&choices.every(Boolean),id)
 }
 assert([topic,title,q,answer,explain,hint,url].every(v=>v?.trim())&&url.startsWith('https://'),id)
 assert(!used.has(q),q)
 assert(!titles.has(subject+title),title)
 used.add(q);titles.add(subject+title);cards.push(row)
}
let seed=35279
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=arr=>arr[Math.floor(rand()*arr.length)]
const practice=fs.readFileSync(root+'tools/bank/advanced-practice.txt','utf8').trim().split(/\r?\n/).filter(Boolean)
assert.equal(practice.length,320)
let caseNo=0
for(const subject of Object.keys(names)){
 const parts=fs.readFileSync(root+'tools/bank/advanced-'+subject+'.txt','utf8').trim().split(/\r?\n\s*\r?\n/)
 assert.equal(parts.length,20,subject)
 for(const group of parts){
  const [header,...lines]=group.split(/\r?\n/)
  const [topic,src,hint]=header.split('|')
  const url=src.startsWith('rl')?repo+'chapter'+src.slice(2)+'/chapter'+src.slice(2)+'.md':ref[src]
  const items=lines.map(line=>{
   const fields=line.trim().split('|')
   assert(fields.length===4&&fields.every(Boolean),line)
   const [term,task,why,error]=fields
   return {term,task,why,error}
  })
  assert.equal(items.length,4,topic)
  const label=names[subject]
  const options=items.map(i=>i.term)
  for(let i=0;i<4;i++){
   const {term,task,why,error}=items[i]
   const direct={'事后经验回放':83,'保守 Q 学习':86}
   const add=(...args)=>put(subject,topic,ref[direct[term]]||url,...args)
   const title=task.length<=20?task:task.slice(0,19)+'…'
   add(title,pick(['遇到以下需求或现象，哪个选项最贴切？','根据这条描述，应优先想到哪一项？','哪一项与这条线索直接对应？','在这四项中，哪项最符合题意？'])+' '+task+'。',term+'。'+why+'。','容易误判为“'+error+'”。核对问题中的约束，'+task+'，对应的是'+term+'。',hint,1,[term,...options.filter(v=>v!==term)])
   add(term+'辨析',pick(['请指出这句笔记里不准确的地方，并改正。','下列说法中的误区在哪里？请给出正确表述。','这条结论经不起推敲。依据是什么？','复核这段回答，给出具体纠正意见。'])+'「'+term+'：'+error+'。」',why+'。','联系具体情境理解。'+task+'，这正是'+term+'的典型线索。',hint,2)
   const [question,solution]=practice[caseNo++].split('|')
   add(term+'应用',question,solution,'相关原理：'+why+'。要避开“'+error+'”这一误区。',hint,3)
   // Mixed audit: for each quartet one accurate claim or one false claim.
   const bad=i%2===1
   const statements=[items[i],...items.filter((_,k)=>k!==i)].map((entry,j)=>entry.term+'：'+((bad===(j===0))?entry.error:entry.why))
   const focus=items[(i+2)%4].term
   add('核对'+focus+'等四项',label+' 的“'+topic+'”复习表中，有一组涉及 '+focus+' 等概念。找出唯一'+(bad?'有误':'正确')+'的表述。',bad?term+' 这项有误。'+why+'。':term+' 这项成立。'+why+'。',bad?'其余三项可保留。对照这一场景理解 '+term+' 的边界：'+task+'。':'其他三项应改为：'+items.filter((_,k)=>k!==i).map(x=>x.term+'，'+x.why).join('。')+'。',hint,2,statements)
  }
 }
}

// Each exercise joins two independently executable operations. Example values
// are fixed for reproducibility. A pair of operations is used at most once.
const cpp='cpp',java='java'
const fmt=x=>JSON.stringify(x)
const sorted=a=>[...a].sort((x,y)=>x-y)
const sum=a=>a.reduce((v,t)=>v+t,0)
const unique=a=>[...new Set(a)]
const rotate=(a,n)=>[...a.slice(n),...a.slice(0,n)]
function trace(s,topic,src,init,first,second,hint){
 const isCpp=s===cpp
 for(let i=0;i<first.length;i++){
  const [name,op,run,e]=first[i]
  for(let j=0;j<second.length;j++){
   const [title,expr,read,comment]=second[j]
   const [line,input]=init(i,j)
   const state=run(input),output=read(state)
   assert(output!==undefined&&fmt(output)!=='null',op)
   const q=names[s]+(isCpp?'，已引入所需标准头并使用 std 命名空间':'，已导入 java.util.* 与 java.util.stream.*')+'。依次执行下列语句，最后的表达式 '+expr+' 得到什么？\n'+line+'\n'+op
   const answer='结果为 '+fmt(output)+'。执行第一步操作后，中间值为 '+fmt(state)+'。'
   put(s,topic,ref[src],name+'后'+title,q,answer,e+'。'+comment+'。',hint,j>=3?3:2)
   cards.at(-1).code=line+'\n'+op+'\n'+(isCpp?'auto result = '+expr+';':'System.out.println('+expr+');')
  }
 }
}
const arrays=[[4,2,2,7,1,4],[2,5,3,3,1,4,2],[1,3,3,5,2,1],[5,2,2,6,4,1,2],[3,1,1,4,5,2,3]]
function vec(i,j){
 const a=arrays[(2*i+j)%arrays.length]
 return ['vector<int> v{'+a+'};',a]
}
trace(cpp,'序列算法实战',2,vec,[
 ['左旋','rotate(v.begin(),v.begin()+2,v.end());',x=>rotate(x,2),'把开头两个元素移到末尾，保持两段内部顺序'],
 ['相邻去重','v.erase(unique(v.begin(),v.end()),v.end());',x=>x.filter((v,i)=>v!==x[i-1]),'unique 合并连续重复项，erase 截去逻辑末端之后的区间'],
 ['移除指定值','erase(v,2);',x=>x.filter(t=>t!==2),'C++20 的非成员 erase 会实际缩短容器并删除所有等于 2 的项'],
 ['逆置中段','reverse(v.begin()+1,v.end()-1);',x=>[x[0],...x.slice(1,-1).reverse(),x.at(-1)],'两个端点都被留在反转范围之外'],
 ['求前缀和','partial_sum(v.begin(),v.end(),v.begin());',x=>x.map((_,k)=>sum(x.slice(0,k+1))),'前缀包含当前位置，结果覆盖原区间'],
 ['差分','adjacent_difference(v.begin(),v.end(),v.begin());',x=>x.map((v,k)=>k?v-x[k-1]:v),'首项保留，其余用当前原值减前一个原值'],
 ['奇偶稳定分组','stable_partition(v.begin(),v.end(),[](int x){return x%2==0;});',x=>[...x.filter(t=>!(t%2)),...x.filter(t=>t%2)],'偶数整体移到奇数之前，组内先后关系保持'],
 ['局部排序','sort(v.begin()+1,v.end());',x=>[x[0],...sorted(x.slice(1))],'下标零不参加升序排序']
],[
 ['读取反向位置','*(v.rbegin()+1)',x=>x.at(-2),'反向迭代器从最后一个元素出发，偏移一位就是倒数第二项'],
 ['求两端差','v.front()-v.back()',x=>x[0]-x.at(-1),'先定位新首项和末项，再用首项减末项'],
 ['找首个最大值','max_element(v.begin(),v.end())-v.begin()',x=>x.indexOf(Math.max(...x)),'最大值并列时取前面的迭代器，相减产生从零开始的下标'],
 ['累加内部区间','accumulate(v.begin()+1,v.end()-1,3)',x=>3+sum(x.slice(1,-1)),'排除首尾元素，以 3 为初值累加'],
 ['计算相邻内积','inner_product(v.begin(),v.end()-1,v.begin()+1,0)',x=>sum(x.slice(1).map((v,k)=>v*x[k])),'首区间少最后一项，第二个起点向右错一位，累加每对相邻项的积']
],'先完整写下修改后的序列，最后再处理迭代器指向的位置。')
const words=['abcbacab','cabbadab','bacacbab','bbacaabc','aabcbcba']
trace(cpp,'字符串实战',34,(i,j)=>{const x=words[(i+j)%5];return ['string s="'+x+'";',x]},[
 ['中间插入','s.insert(2,"xy");',s=>s.slice(0,2)+'xy'+s.slice(2),'从下标 2 之前插入两个字符'],
 ['指定删除','s.erase(1,3);',s=>s.slice(0,1)+s.slice(4),'第二个参数是删除长度，从下标 1 起删三个字符'],
 ['区间替换','s.replace(2,3,"a");',s=>s.slice(0,2)+'a'+s.slice(5),'从下标 2 开始的三个字符被单个 a 取代'],
 ['复制子串','s=s.substr(1,5);',s=>s.slice(1,6),'substr 的第二个参数是所需长度'],
 ['追加片段','s+=s.substr(0,3);',s=>s+s.slice(0,3),'先复制前三个字符再追加到原串末尾'],
 ['扩展字符串','s.resize(11,\'a\');',s=>s.padEnd(11,'a'),'扩到目标总长度，新增位置填充 a'],
 ['截断尾项','s.pop_back();',s=>s.slice(0,-1),'删除的是最后一个实际字符'],
 ['逆序构造','s=string(s.rbegin(),s.rend());',s=>[...s].reverse().join(''),'从反向迭代器构造临时串，然后赋回原串']
],[
 ['截取尾部','s.substr(s.size()-3)',s=>s.slice(-3),'起点等于总长减三，省略长度就取到结尾'],
 ['拼接两端','s.substr(0,2)+s.substr(s.size()-2)',s=>s.slice(0,2)+s.slice(-2),'分别取得新字符串的前两位和后两位，再拼接'],
 ['转为中间片段','s.substr(1,s.size()-2)',s=>s.slice(1,-1),'跳过首字符后再取总长减二个字符，最后一位被排除'],
 ['查最后匹配','s.find_last_of("bc")',s=>Math.max(s.lastIndexOf('b'),s.lastIndexOf('c')),'从右向左寻找 b 或 c 中任意一个，返回正向下标'],
 ['查匹配后的范围','s.substr(s.find_first_of("ac"),3)',s=>s.slice(s.search(/[ac]/),s.search(/[ac]/)+3),'先查 a 或 c 中首次出现者，再从那里截取至多三个字符']
],'在每个字符下标注零基下标，检查第二个参数表示长度还是位置。')
function integer(i,j){
 const n=[37,46,23,29,51,26,19,43,57,35,38,41][(3*i+j)%12]
 return ['int x='+n+';',n]
}
trace(cpp,'整数表达式',0,integer,[
 ['整数除法','x=x/4;',x=>Math.trunc(x/4),'两个 int 相除的商向零截断'],
 ['幂次取模','x%=16;',x=>x%16,'正整数对 16 取余会保留最低四个二进制位的值'],
 ['清零最低置位','x&=x-1;',x=>x&(x-1),'减一时最低的 1 变成 0，按位与保留其余高位'],
 ['翻转部分位','x^=13;',x=>x^13,'十进制 13 的二进制为 1101，异或翻转对应位置'],
 ['左移','x<<=2;',x=>x<<2,'当前正数左移两位且没有溢出，数值乘四'],
 ['前置自增','x=2*(++x);',x=>2*(x+1),'先加一再取新值乘二，C++20 中右侧先完成求值'],
 ['三目选择','x=x%2 ? 3*x+1 : x/2;',x=>x%2?3*x+1:x/2,'非零余数为真，奇数走第一个分支'],
 ['位运算赋值','x=(x>>1)^x;',x=>(x>>1)^x,'先算右移再与原值逐位异或']
],[
 ['取商与余数','x/3+x%3',x=>Math.trunc(x/3)+x%3,'乘除和取余先于加法，商和余数都按整数计算'],
 ['判断位掩码','(x&6)==2',x=>(x&6)===2,'掩码 6 对应 110，要保留位为 010 才为真'],
 ['看移位优先级','x+1>>2',x=>(x+1)>>2,'加法的优先级高于移位，因此先加一再右移'],
 ['判断短路结果','x%5==0 || x%3==1',x=>x%5===0||x%3===1,'左侧已为真时右侧无需再算，结果类型为 bool'],
 ['追踪条件分支','x>24 ? x/6 : 24-x',x=>x>24?Math.trunc(x/6):24-x,'条件表达式只对选中分支求值，除法分支得到整数商']
],'计算修改后的十进制值，再按运算符优先级处理。必要时把低位写成二进制。')
trace(cpp,'有序容器实战',1,(i,j)=>{
 const values=[[1,2,2,5,7,9],[1,2,3,4,7,8],[2,3,3,4,7,9],[1,2,2,4,6,9],[1,2,3,5,6,8]][(i+j)%5]
 return ['multiset<int> s{'+values+'};',values]
},[
 ['按键删除','s.erase(2);',a=>a.filter(v=>v!==2),'按键删除会移除所有等价项'],
 ['按位置删除','s.erase(s.find(2));',a=>{const b=[...a];b.splice(b.indexOf(2),1);return b},'按迭代器只删除指定的一项'],
 ['范围清理','s.erase(s.lower_bound(3),s.upper_bound(6));',a=>a.filter(x=>x<3||x>6),'左闭右开的迭代器范围覆盖数值 3 至 6，含两端'],
 ['批量插入','s.insert({4,4,7});',a=>sorted([...a,4,4,7]),'重复键不会被覆盖，迭代顺序按键非降排列'],
 ['去掉最小值','s.erase(s.begin());',a=>a.slice(1),'首迭代器指向最小的一项，只删除该项'],
 ['去掉最大值','s.erase(prev(s.end()));',a=>a.slice(0,-1),'从尾后哨兵回退一步可取得最大元素的迭代器'],
 ['复制最小键','s.insert(*s.begin());',a=>[a[0],...a],'插入同一个键会额外增加一次出现'],
 ['删去偶数','erase_if(s,[](int n){return n%2==0;});',a=>a.filter(x=>x%2),'C++20 非成员 erase_if 删除使谓词为真的每一项']
],[
 ['算首尾和','*s.begin()+*s.rbegin()',a=>a[0]+a.at(-1),'反向起点读最大项，正向起点读最小项'],
 ['找倒数第二项','*prev(s.end(),2)',a=>a.at(-2),'从尾后哨兵后退两次，重复键也分别占位'],
 ['统计前半段','distance(s.begin(),s.lower_bound(5))',a=>a.filter(x=>x<5).length,'lower_bound 指向第一个不小于 5 的位置，因此数严格小于 5 的项'],
 ['数闭区间','distance(s.lower_bound(2),s.upper_bound(6))',a=>a.filter(x=>x>=2&&x<=6).length,'半开迭代器区间实际包含值 2 和 6，重复值逐个计数'],
 ['求首组三项和','accumulate(s.begin(),next(s.begin(),3),0)',a=>sum(a.slice(0,3)),'对排好序的前三项求和，右边界迭代器本身不参加']
],'先按升序写下含重复键的完整容器，再执行具体的插入或删除。')

// Java snippets are valid on Java 21, including stream short circuiting.
trace(java,'Stream 管线追踪',23,(i,j)=>{
 const a=arrays[(i+2*j)%5]
 return ['IntStream src=IntStream.of('+a+');',a]
},[
 ['筛选奇数','IntStream t=src.filter(x->x%2==1);',a=>a.filter(x=>x%2),'保留与 2 取余为 1 的所有正整数，顺序不变'],
 ['映射平方','IntStream t=src.map(x->x*x);',a=>a.map(x=>x*x),'一个元素进来，输出该元素的平方'],
 ['全局去重','IntStream t=src.distinct();',a=>unique(a),'有序流保留每个值第一次出现的位置，后续重复全部丢弃'],
 ['排序后截断','IntStream t=src.sorted().limit(4);',a=>sorted(a).slice(0,4),'先从小到大排序，再取前四项，重复值也占位置'],
 ['跳过后截断','IntStream t=src.skip(2).limit(3);',a=>a.slice(2,5),'跳过前两项，再从剩余元素中取最多三项'],
 ['逐项展开','IntStream t=src.flatMap(n->IntStream.of(n,n+1));',a=>a.flatMap(x=>[x,x+1]),'将每个输入扩展为自身与下一个整数，再按原始顺序连接'],
 ['先取后滤','IntStream t=src.limit(4).filter(x->x>1);',a=>a.slice(0,4).filter(x=>x>1),'先截取原流前四项再过滤，不会从后面补足四个'],
 ['平移后取余','IntStream t=src.map(x->(x+2)%5);',a=>a.map(x=>(x+2)%5),'先加二再求余，可能使原本不同的输入映射为同一个值']
],[
 ['取第二项','t.skip(1).findFirst().orElse(-1)',a=>a[1]??-1,'跳过一项后取首个元素，没有则用默认值'],
 ['统计平方和','t.map(x->x*x).sum()',a=>sum(a.map(x=>x*x)),'第二次映射逐项求平方，再把结果相加'],
 ['统计阈值以上','t.filter(x->x>=3).count()',a=>a.filter(x=>x>=3).length,'计数对象是通过新条件的元素，重复项仍可多次贡献'],
 ['取去重总和','t.distinct().sum()',a=>sum(unique(a)),'先按值消除重复项，每个不同的值只参与一次加法'],
 ['带初值归约','t.reduce(0,(a,b)->a^b)',a=>a.reduce((m,v)=>m^v,0),'异或的单位元为零，成对出现的相同二进制值可以互相抵消']
],'按链式调用的先后顺序写出实际经过的值。中间操作是惰性的，末端操作触发遍历。')
trace(java,'文本 API 实战',33,(i,j)=>{
 const value=words[(3*i+j)%5]
 return ['String s="'+value+'";',value]
},[
 ['截取中段','String t=s.substring(1,6);',s=>s.slice(1,6),'末参数是右开边界下标，实际留下下标 1 到 5'],
 ['字面量替换','String t=s.replace("ab","xy");',s=>s.replaceAll('ab','xy'),'replace 会从左到右替换不重叠的字面片段，原字符串不变'],
 ['正则替换','String t=s.replaceAll("[ab]+","x");',s=>s.replace(/[ab]+/g,'x'),'由 a 或 b 构成的每个极大连续段整体被单个 x 替代'],
 ['逆序后截取','String t=new StringBuilder(s).reverse().substring(2);',s=>[...s].reverse().join('').slice(2),'先把字符序列反转，再从新下标 2 取到末尾'],
 ['字符删除','String t=new StringBuilder(s).delete(2,5).toString();',s=>s.slice(0,2)+s.slice(5),'删除从下标 2 开始到 5 之前的三个字符'],
 ['首项替换','String t=s.replaceFirst("b.","ac");',s=>s.replace(/b./,'ac'),'点号匹配后续一个普通字符，只有第一个匹配片段会被替换'],
 ['复制首尾','String t=s.substring(0,3)+s.substring(5);',s=>s.slice(0,3)+s.slice(5),'原串下标 3 与 4 被排除在两个子串之外'],
 ['定点插入','String t=new StringBuilder(s).insert(2,"ca").toString();',s=>s.slice(0,2)+'ca'+s.slice(2),'插入位于原下标 2 的字符之前，后面字符整体右移两位']
],[
 ['查中段','t.substring(1,t.length()-1)',s=>s.slice(1,-1),'左边跳过一个字符，右边在末字符下标之前截止'],
 ['查首尾距离','t.lastIndexOf("a")-t.indexOf("a")',s=>s.lastIndexOf('a')-s.indexOf('a'),'首末匹配下标相减。没找到时两个方法都返回 −1'],
 ['保留空段切分','t.split("c",-1).length',s=>s.split('c').length,'负 limit 保留尾部空段，分段数等于分隔字符数加一'],
 ['统计不同字符','t.chars().distinct().count()',s=>new Set(s).size,'chars 按 UTF-16 单元产生整数流，此处均为 ASCII 字符'],
 ['检查字典序','t.compareTo("bac")<0',s=>s<'bac','逐个对照首个不同的 UTF-16 单元。公共前缀相同时更短者在前']
],'先写出临时变量 t 的内容，再做查询。下标从零开始，区间通常右开。')
trace(java,'位运算与装箱',7,integer,[
 ['字节窄化','int y=(byte)(x*7);',x=>(x*7<<24)>>24,'保留低八位，按有符号 byte 解释后再扩展到 int'],
 ['无符号提取','int y=Byte.toUnsignedInt((byte)(x*9));',x=>(x*9)&255,'先截去第八位以上的部分，再将低八位解释成非负整数'],
 ['带符号右移','int y=(-x)>>2;',x=>(-x)>>2,'高位补符号位，结果相当于向下取整的负数除以四'],
 ['零填充右移','int y=(-x)>>>2;',x=>(-x)>>>2,'右移补零，将原本的负数变成高两位为零的正整数'],
 ['二补数取反','int y=~x;',x=>~x,'逐位取反的结果等于负的原数再减一'],
 ['循环左移','int y=Integer.rotateLeft(x,28);',x=>(x<<28)|(x>>>4),'循环左移二十八位相当于循环右移四位，移出的低位绕回顶部'],
 ['装箱再拆箱','Integer boxed=x; int y=boxed-40;',x=>x-40,'减法运算把 Integer 自动拆箱成 int 后再相减'],
 ['取最低置位','int y=Integer.lowestOneBit(x);',x=>x&-x,'只保留从低位起第一个 1 对应的值']
],[
 ['读末四位','y&15',x=>x&15,'掩码 15 的最低四位都是一，结果在 0 到 15 之间'],
 ['整除取商','y/3',x=>Math.trunc(x/3),'Java int 除法向零截断，小负数可能得到零'],
 ['检查置位数','Integer.bitCount(y)',x=>(x>>>0).toString(2).split('1').length-1,'统计整个 32 位二补数中 1 的数量，负数的高位也要计入'],
 ['比较余数语义','Math.floorMod(y,7)-y%7',x=>((x%7)+7)%7-x%7,'正除数时 floorMod 总非负，而百分号的非零余数和被除数同号'],
 ['看低位异或','(y^(y>>>1))&31',x=>(x^(x>>>1))&31,'先让当前位和左边相邻的更高一位做异或，最后只取五位']
],'Java int 使用 32 位有符号二补数。窄化和移位先按固定位宽处理，再考虑其正负。')
trace(java,'List 操作实战',5,(i,j)=>{
 const a=arrays[(i+j)%5]
 return ['List<Integer> a=new ArrayList<>(Arrays.asList('+a+'));',a]
},[
 ['按下标删除','a.remove(2);',a=>a.filter((_,i)=>i!==2),'int 字面量匹配 remove(int)，所以删除下标 2 处的元素'],
 ['按值删除','a.remove(Integer.valueOf(2));',a=>{let x=a.slice();x.splice(x.indexOf(2),1);return x},'Integer 实参优先匹配 remove(Object)，只删除第一个等于 2 的元素'],
 ['交换首尾','Collections.swap(a,0,a.size()-1);',a=>[a.at(-1),...a.slice(1,-1),a[0]],'首尾元素的值互换，中间次序不变'],
 ['向右轮转','Collections.rotate(a,2);',a=>rotate(a,a.length-2),'正距离表示向右移动两位，末尾两个元素回到最前面'],
 ['清空区间','a.subList(1,3).clear();',a=>[a[0],...a.slice(3)],'视图清空同步影响原列表，删除的是下标 1 和 2'],
 ['映射全部元素','a.replaceAll(x->x%3);',a=>a.map(x=>x%3),'每个槽位替换为原值除三所得余数，长度不变'],
 ['插入多个元素','a.addAll(1,Arrays.asList(3,2));',a=>[a[0],3,2,...a.slice(1)],'两个元素在原下标 1 之前按给定次序插入'],
 ['删除一组值','a.removeAll(Arrays.asList(1,3));',a=>a.filter(x=>x!==1&&x!==3),'所有值为 1 或 3 的元素都被删掉，剩余项维持原有顺序']
],[
 ['从尾部定位','a.get(a.size()-2)',a=>a.at(-2),'最后一项在 size 减一处，因此倒数第二项的下标为 size 减二'],
 ['统计出现次数','Collections.frequency(a,2)',a=>a.filter(n=>n===2).length,'按值相等计数，不涉及删除方法的重载'],
 ['定位第一次出现','a.indexOf(3)',a=>a.indexOf(3),'从零开始查找，找不到时返回 −1'],
 ['统计不同值','new HashSet<>(a).size()',a=>new Set(a).size,'HashSet 依据整数的相等性合并重复值，size 统计不同值个数'],
 ['求子区间最大值','Collections.max(a.subList(1,a.size()))',a=>Math.max(...a.slice(1)),'跳过首项，比较余下全部 Integer 的自然顺序']
],'先判断方法是按下标还是按对象值操作，再把变化写回原列表。')

// A physical/statistical situation is evaluated once, then a downstream
// decision uses the intermediate value. Both stages and their units are shown.
const num=n=>String(+n.toFixed(5))
const dot=(a,b)=>sum(a.map((v,i)=>v*b[i]))
const avg=a=>sum(a)/a.length
const pretty=a=>'['+a.map(num).join(', ')+']'
function tasks(subject,topic,source,build,results,hint){
 for(let i=0;i<8;i++){
  for(let j=0;j<5;j++){
   const [name,setup,state,reason]=build(i,j)
   const [task,prompt,answer,details]=results[j](state,i)
   assert(!/undefined|NaN|Infinity/.test(setup+answer+details+reason))
   put(subject,topic,ref[source],name+' · '+task,setup+' '+prompt,answer,reason+'。'+details+'。',hint,2+Number(j>2))
  }
 }
}
const ai='ai',rl='rl'
tasks(ai,'分类器诊断',12,(i,j)=>{
 const base=[30+3*j,8+j,12+2*j,50-6*j]
 const [tp,fp,fn,tn]=base
 const [name,change,v]=[
  ['降低报警阈值','降低阈值后多报出 8 条，其中 5 条确实异常',[tp+5,fp+3,fn-5,tn-3]],
  ['提高报警阈值','提高阈值后不再报出原来的 6 条，其中 2 条确实异常',[tp-2,fp-4,fn+2,tn+4]],
  ['纠正错标','复核发现原先计为漏报的 3 条实际属于正常样本，模型输出不变',[tp,fp,fn-3,tn+3]],
  ['人工复审','人工准确撤销其中 4 条误报，并找出 2 条漏报，按复审后结果统计',[tp+2,fp-4,fn-2,tn+4]],
  ['删除重复记录','去重时删除 2 条正确报警记录和 5 条正确未报警记录',[tp-2,fp,fn,tn-5]],
  ['合并批次','再合并一批 15 条样本，新增正确报警 4 条、误报 2 条、漏报 1 条，其余均判断正常且判断正确',[tp+4,fp+2,fn+1,tn+8]],
  ['样本再加权','评估时每条真实异常记录权重变为 3，真实正常记录权重仍是 1',[tp*3,fp,fn*3,tn]],
  ['类别交换','改成预测“正常”为正类，真实标签和预测标签都对调',[tn,fn,fp,tp]]
 ][i]
 return [name,'起初以异常为正类，按 TP、FP、FN、TN 排列的计数为 '+pretty(base)+'。'+change+'。',v,'调整后按同样顺序重新统计得到 '+pretty(v)]
},[
 ([a,b,c,d])=>['阳性预测值','更新后的精确率是多少？','精确率约为 '+num(a/(a+b))+'。','预测为正的共 '+(a+b)+'，其中 '+a+' 份是真阳性，P = TP/(TP+FP)'],
 ([a,b,c,d])=>['漏检风险','求调整后的假阴性率，并说明它与召回率的关系。','假阴性率约为 '+num(c/(a+c))+'，等于 1 减召回率。','只在真实正类内部统计，FN/(TP+FN) = '+c+'/'+(a+c)],
 ([a,b,c,d])=>['负例识别','在新的正负类定义和统计口径下，特异度是多少？','特异度约为 '+num(d/(b+d))+'。','真实负类为 '+(b+d)+'，其中正确判负 '+d+'，应算 TN/(TN+FP)'],
 ([a,b,c,d])=>['偏重召回','更新后求 F₂ 分数。','F₂ 约为 '+num(5*a/(5*a+4*c+b))+'。','F₂ = 5TP/(5TP+4FN+FP)，代入得 '+5*a+'/'+(5*a+4*c+b)],
 ([a,b,c,d])=>['平衡准确率','新的平衡准确率是多少？请分别给出两类召回率。','平衡准确率约为 '+num(.5*(a/(a+c)+d/(d+b)))+'，正负类召回率分别约为 '+num(a/(a+c))+' 和 '+num(d/(d+b))+'。','先算 TP/(TP+FN) 和 TN/(TN+FP)，再等权平均，不按类别样本量加权']
],'先画出真实标签与预测标签的四格表。先更新计数，再考虑要用哪一行或哪一列作分母。')
tasks(ai,'特征与模型串联',35,(i,j)=>{
 const x=[[3,4],[2,5],[-2,3],[4,-3],[1,4]][(i+2*j)%5]
 const [a,b]=x
 const [name,op,z,why]=[
  ['逐列标准化','训练均值 [1,2]、标准差 [2,1] 下逐列标准化',[(a-1)/2,b-2],'每列先减均值再除以标准差'],
  ['缩放到单位区间','按训练最小值 [−4,−5]、最大值 [6,5] 做 MinMax 缩放',[(a+4)/10,(b+5)/10],'每列先减对应最小值再除以极差 10'],
  ['向量归一化','对样本做 L2 单位长度归一化',x.map(v=>v/Math.hypot(...x)),'每一项都除以向量的欧氏长度 '+num(Math.hypot(...x))],
  ['线性投影','用矩阵 [[1,−1],[0,2]] 左乘该列向量',[a-b,2*b],'输出是矩阵每一行与原向量的内积'],
  ['激活截断','逐元素计算 ReLU(x−2)',x.map(t=>Math.max(0,t-2)),'先减去 2，再把负数置零'],
  ['引入交互项','设原特征为 (a,b)，构造两个新特征 (a×b, a−b)',[a*b,a-b],'第一个新特征刻画乘积交互，第二个保留数值差'],
  ['平方特征','分别平方两个坐标，再将它们按原顺序拼成向量',[a*a,b*b],'变换后元素都非负，符号信息不再保留'],
  ['残差合并','令 F(a,b)=(−b,a)，计算 x + F(x)',[a-b,b+a],'残差捷径对同一位置逐元素相加']
 ][i]
 return [name,'原始输入 x = '+pretty(x)+'。'+op+'，结果记为 z。',z,why+'，所以 z ≈ '+pretty(z)]
},[
 ([a,b])=>['线性打分','权重为 [2,−1]，偏置为 0.5，求回归预测值。','预测值约为 '+num(2*a-b+.5)+'。','用 2z₁−z₂+0.5 计算，偏置只加一次'],
 ([a,b])=>['最近质心','按欧氏距离分到质心 A=[0,0] 或 B=[2,2]，哪个更近？','平方距离分别约为 '+num(a*a+b*b)+' 和 '+num((a-2)**2+(b-2)**2)+'，'+(Math.abs(a+b-2)<1e-9?'两者等距。':a+b<2?'选 A。':'选 B。'),'距离非负，可比较平方和。两项相减的分界条件为 z₁+z₂=2'],
 ([a,b])=>['铰链损失','分类器 f(z)=z₁−z₂，标签为 −1。求单位间隔的 hinge loss。','损失约为 '+num(Math.max(0,1+a-b))+'。','损失为 max(0,1−y f(z))，负类代入后是 max(0,1+z₁−z₂)'],
 ([a,b])=>['感知机更新','初始权重为零，真实标签 +1，得分为零按错误处理，无偏置。学习率 0.5 时更新后的权重是多少？','新权重约为 '+pretty([a/2,b/2])+'。','感知机误分类时用 w ← w + ηyz，变换后的每一维都乘以 0.5'],
 ([a,b])=>['softmax 竞争','把 z 当作二分类的两个 logits，第一类的概率是多少？','概率约为 '+num(1/(1+Math.exp(b-a)))+'。','两项都除以 exp(z₁)，得到 1/(1+exp(z₂−z₁))，差值约为 '+num(b-a)]
],'只使用题目给定的训练统计量。先保留完整精度求 z，再代入下游模型。')
tasks(ai,'卷积计算图',13,(i,j)=>{
 const [name,k,s,p,d,g,c]=[
  ['同尺寸卷积',3,1,1,1,1,12],
  ['步幅卷积',3,2,1,1,1,16],
  ['空洞卷积',3,1,0,2,1,16],
  ['逐点卷积',1,1,0,1,1,4],
  ['深度卷积',3,1,1,1,8,8],
  ['分组卷积',5,2,2,1,4,12],
  ['无填充卷积',5,1,0,1,1,8],
  ['扩张下采样',3,2,2,2,2,24]
 ][i]
 const n=[15,20,24,28,32][(i+j)%5]
 const m=Math.floor((n+2*p-d*(k-1)-1)/s+1),params=k*k*8/g*c,acts=c*m*m
 return [name,'单张输入 '+n+'×'+n+'×8（高×宽×通道）。二维卷积核 '+k+'×'+k+'，步幅 '+s+'，每边填充 '+p+'，膨胀率 '+d+'，分 '+g+' 组，输出通道 '+c+'，每输出通道有偏置。',{m,c,params,acts},'有效核边长为 '+(d*(k-1)+1)+'，输出边长按 ⌊(输入边长+两侧填充−有效核边长)/步幅⌋+1 得 '+m+'，每个核连接 '+8/g+' 个输入通道']
},[
 ({m,c,params})=>['参数账单','写出输出形状与卷积层总参数量。','形状 '+m+'×'+m+'×'+c+'，共 '+(params+c)+' 个参数。','同一组权重在各空间位置复用，权重数 '+params+' 再加 '+c+' 个偏置'],
 ({m,params})=>['乘加代价','按完整核计数，包含填充零值，不计偏置加法，一次前向需要多少 MAC？','需要 '+(m*m*params)+' 次乘加。','每个空间位置合计 '+params+' 个核权重与输入相乘，各权重在 '+m*m+' 个空间位置重复使用'],
 ({m,c,acts})=>['激活内存','仅保存这层 FP16 输出，批量为 4，需要多少字节？','需要 '+acts*8+' 字节。','单张输出有 '+m+'×'+m+'×'+c+'='+acts+' 个数，乘以四张，再按每个数两字节计算'],
 ({m,c})=>['接池化层','再接核 2×2、步幅 2、无填充的最大池化，向下取整。展平后接带偏置的 3 类全连接层，分类层有多少参数？','分类层共 '+(Math.floor(m/2)**2*c+1)*3+' 个参数。','池化后边长 '+Math.floor(m/2)+'，通道仍为 '+c+'。展平长度 '+Math.floor(m/2)**2*c+' 加一个偏置位置，再乘类别数三'],
 ({m,c,params,acts})=>['分离分类头','若用全局平均池化后接带偏置的 10 类线性层，两个有参层共多少参数？','合计 '+(params+c+10*(c+1))+' 个参数。','卷积层含偏置共 '+(params+c)+' 个。池化只保留 '+c+' 维且无新增参数，分类头需要 '+10*(c+1)+' 个']
],'先算有效核宽，再算每组输入通道。空间重复使用同一核，区分权重总数和激活总数。')
tasks(ai,'标量梯度实验',13,(i,j)=>{
 const w=[1.5,-.5,2,-1,.5][(i+j)%5]
 const [name,f,y,g,derivative]=[
  ['平方损失','L=(2w−3)²/2',(2*w-3)**2/2,2*(2*w-3),'链式法则给出 2(2w−3)'],
  ['带偏置的残差','L=(w+2)²',(w+2)**2,2*(w+2),'对平方项求导得到 2(w+2)'],
  ['权重惩罚','L=(w−1)²/2+w²/4',(w-1)**2/2+w*w/4,w-1+w/2,'数据项导数为 w−1，正则项导数为 w/2'],
  ['双支路共享','L=w²+(2w+1)²',w*w+(2*w+1)**2,2*w+4*(2*w+1),'两路导数相加，2w+4(2w+1)'],
  ['绝对值回归','L=abs(w−0.25)',Math.abs(w-.25),Math.sign(w-.25),'所有给定点均避开折点，梯度取 w−0.25 的符号'],
  ['非线性链式法则','L=(w²−2)²/2',(w*w-2)**2/2,2*w*(w*w-2),'内层 w² 的导数为 2w，乘外层残差得到 2w(w²−2)'],
  ['批次平均','L=((w−1)²+(w+2)²)/2',((w-1)**2+(w+2)**2)/2,2*w+1,'各样本平方损失的导数相加后除二，化简为 2w+1'],
  ['激活分支','L=ReLU(w+0.25)²+w*w/2',Math.max(0,w+.25)**2+w*w/2,2*Math.max(0,w+.25)+w,'激活支路仅在内积为正时贡献 2(w+0.25)，另一支路始终贡献 w']
 ][i]
 return [name,'标量参数 w='+w+'，损失 '+f+'。求当前梯度 g。',{w,g},derivative+'，代入当前 w 得 g='+num(g)+'，损失为 '+num(y)]
},[
 ({g,w})=>['随机梯度下降','再用学习率 0.1 做一次普通 SGD，w 变为多少？','g='+num(g)+'，更新后 w='+num(w-.1*g)+'。','最小化目标时沿负梯度移动，w新=w−0.1g'],
 ({g,w})=>['动量缓冲','上一步速度 v=1，采用 v新=0.8v+g 与 w新=w−0.1v新，求更新值。','g='+num(g)+'，新速度 '+num(.8+g)+'，新权重 '+num(w-.1*(.8+g))+'。','旧速度保留八成，先与梯度合成，再统一乘步长'],
 ({g,w})=>['梯度限幅','把梯度裁剪到 [−1,1] 后以 0.2 为步长下降，求新权重。','原梯度 '+num(g)+'，新权重 '+num(w-.2*Math.max(-1,Math.min(1,g)))+'。','先把梯度限幅到 '+num(Math.max(-1,Math.min(1,g)))+'，再按 w−0.2g裁剪 更新'],
 ({g,w})=>['累积平方','AdaGrad 旧累积量为 4，加入本次梯度平方后用学习率 0.5 更新。忽略 ε，求新权重。','g='+num(g)+'，新权重约为 '+num(w-.5*g/Math.sqrt(4+g*g))+'。','累积量 G新=4+g²='+num(4+g*g)+'，更新公式是 w−0.5g/√G新'],
 ({g,w})=>['异步批平均','另一台机器给出梯度 2，本机有三条等权样本，另一台只有一条。各机梯度都按本机均值计，学习率 0.1 时全局 SGD 结果如何？','本机 g='+num(g)+'，全局均值 '+num((3*g+2)/4)+'，新权重 '+num(w-.1*(3*g+2)/4)+'。','按样本量对梯度加权得到 (3g+2)/4，直接对两台机器取均值会给出错误的样本权重']
],'先只求损失对单个参数的导数，分支梯度相加。最后单独应用题目指定的更新规则。')

tasks(rl,'控制目标手算',67,(i,j)=>{
 const r=[2,1,-1,-2,3][(i+j)%5]
 const q=[4,3,6,2,5][(2*i+j)%5]
 const [name,desc,future,why]=[
  ['Q-learning','下一状态动作值依次为 [1,6,3]，用 Q-learning 备份',6,'取后继动作价值的最大值 6'],
  ['探索后 SARSA','下一状态动作值为 [4,2,7]，实际选择第二个动作，按 SARSA 更新',2,'取实际选中动作的估值 2，即使它不是最大值'],
  ['期望 SARSA','下一状态按 [0.7,0.3] 选择价值分别为 2 和 7 的动作，按 Expected SARSA 备份',3.5,'按策略计算 0.7×2+0.3×7=3.5'],
  ['Double DQN','下一状态在线网络估值 [7,4]，目标网络估值 [3,6]。采用 Double DQN',3,'在线网络选中第一项，再取目标网络第一项 3'],
  ['真正终止','这一步之后任务真正终止，目标网络却仍输出 [6,5]',0,'终止后没有后续回报，网络的非零估计不应参与目标'],
  ['采样截断','达到外部采样上限，任务本身未结束。用最后观测的策略估值 4，重置后新回合起点估值为 8',4,'只接续被截断的那段任务，因此使用 4，不能换成新回合起点的 8'],
  ['双评论员取小','使用 TD3，平滑后的下一动作在两套目标网络的估值为 7 与 5',5,'目标使用两个目标 Q 中较小的 5，限制过高估计'],
  ['两步目标','用两步回报。第二步奖励为 3，第二步之后尚未终止，自举估值为 4',6.2,'从第一步之后看，后续量为 3+0.8×4=6.2']
 ][i]
 const y=r+.8*future,d=y-q
 return [name,'当前所选动作估值 '+q+'，即时奖励 '+r+'，折扣 γ=0.8。'+desc+'。',{q,y,d},why+'。目标 y='+r+'+0.8×'+future+'='+num(y)+'，误差按 y−Q 得 '+num(d)]
},[
 ({y,d})=>['TD 残差','求备份目标和目标减当前估值的 TD 误差。','目标 '+num(y)+'，TD 误差 '+num(d)+'。','正误差表示当前估值低于这次备份目标，负误差表示高于目标'],
 ({q,d})=>['表格更新','若以 α=0.25 对当前标量估值做一次增量更新，新值是多少？','更新为 '+num(q+.25*d)+'。','旧值加上四分之一的目标差，即 '+q+' + 0.25×('+num(d)+')'],
 ({d})=>['回放优先级','优先级定义为 (|TD 误差|+0.01)^0.5，求该样本优先级。','优先级约为 '+num(Math.sqrt(Math.abs(d)+.01))+'。','绝对值忽略误差方向。先算 '+num(Math.abs(d))+'+0.01，再取平方根'],
 ({d})=>['Huber 目标','用阈值为 1 的 Huber 损失回归该目标，求损失及其对当前标量估值的导数，固定目标。','损失 '+num(Math.abs(d)<=1?d*d/2:Math.abs(d)-.5)+'，导数 '+num(-Math.max(-1,Math.min(1,d)))+'。','误差幅度不超过 1 用 δ²/2，超过则用 |δ|−0.5。对当前估值求导还需乘 −1'],
 ({q,y})=>['反求步长','希望一次更新后剩余目标差恰好等于原差的 40%，求所需 α 和更新后的值。','取 α=0.6，得到 '+num(.4*q+.6*y)+'。','固定目标下新误差为 (1−α) 倍旧误差，因此可将旧值权重设为 0.4，目标权重设为 0.6']
],'先辨认后继动作如何选择或任务为何停止。先求目标，再用目标与当前估值的差完成下一步。')
tasks(rl,'策略与优势手算',14,(i,j)=>{
 const [name,desc,p,why]=[
  ['均匀探索','在三个动作中均匀随机', [1/3,1/3,1/3],'概率均为三分之一'],
  ['含贪心项的探索','以 0.3 概率在全部动作中均匀探索，其余选择 A',[.8,.1,.1],'A 还可由探索分支选中，概率为 0.7+0.3/3'],
  ['排除贪心项的探索','以 0.3 概率在 B 和 C 中均匀探索，其余选 A',[.7,.15,.15],'探索概率只在 B 与 C 之间平分'],
  ['策略混合','以 0.6 选策略甲，否则选乙。甲必选 B，乙以相同概率选 A 或 C',[.2,.6,.2],'甲给 B 提供全部 0.6 概率，余下 0.4 在两端平分'],
  ['掩码重归一','原策略为 [0.3,0.4,0.3]，禁用 B 后按比例重分',[.5,0,.5],'剩余概率 0.6 按原比例归一化'],
  ['按访问次数选取','搜索树根节点各动作访问次数为 [2,3,5]，按访问次数直接归一化采样',[.2,.3,.5],'用各项次数除以总次数 10'],
  ['指数策略','温度为 1，取 logits [ln 2,0,ln 5] 的 softmax',[.25,.125,.625],'指数权重 [2,1,5] 的总和是 8'],
  ['分层随机','先抛公平硬币。正面选 A，反面再以 0.8 概率选 B，其余选 C',[.5,.4,.1],'条件分支概率要乘进入该分支的 0.5']
 ][i]
 const q=[[6,2,1],[3,5,-1],[1,4,8],[-2,3,5],[7,-1,2]][(i+j)%5]
 const v=dot(p,q)
 return [name,'状态 s 有 A、B、C 三个动作，给定策略下的 Qπ 估计按此顺序为 '+pretty(q)+'。策略规则如下。'+desc+'。',{q,p,v},why+'，最终概率为 '+pretty(p)]
},[
 ({q,p,v})=>['状态估值','按当前策略求 Vπ(s)。','状态估值约为 '+num(v)+'。','按动作概率求 Q 加权均值，即 '+p.map((p,k)=>num(p)+'×('+q[k]+')').join(' + ')],
 ({q,v})=>['基线比较','以 Vπ 为基线，动作 C 的优势是多少？','Aπ(s,C) 约为 '+num(q[2]-v)+'。','状态基线是 '+num(v)+'，从动作 C 的价值 '+q[2]+' 中减去它'],
 ({q,p,v})=>['动作价值方差','只考虑动作抽样，不考虑环境后续噪声，Qπ(s,a) 的方差是多少？','方差约为 '+num(dot(p,q.map(t=>t*t))-v*v)+'。','二阶矩约为 '+num(dot(p,q.map(t=>t*t)))+'，减去均值 '+num(v)+' 的平方'],
 ({q,p,v})=>['单步偏离','仅本次改为在可用动作中取最大 Q，之后照旧。期望回报比当前策略高多少？','提升约 '+num(Math.max(...q.filter((_,k)=>p[k]>0))-v)+'。','按题意屏蔽不可用动作。在可选项中最大 Q 为 '+Math.max(...q.filter((_,k)=>p[k]>0))+'，只比较当前这次动作选择与原基线 '+num(v)],
 ({q,p,v})=>['收益贡献','用精确优势作信号，随机选到 A 时才记优势，其余记 0。该信号的期望是多少？','期望约为 '+num(p[0]*(q[0]-v))+'。','动作 A 的优势为 '+num(q[0]-v)+'，乘以选择它的概率 '+num(p[0])+'。只保留一个动作后期望通常不再为零']
],'先把三条动作路径的概率归一化并检查总和。估值是在给定策略下的条件期望。')
tasks(rl,'轨迹信用分配',43,(i,j)=>{
 const [name,story,r,boot,extra]=[
  ['触达终点','沿途每次移动奖励 −1，第三步到达终点的奖励直接改为 8',[-1,-1,8],0,'第三步用 8 替换 −1，不另扣移动成本'],
  ['固定步数截断','采样三步的奖励是 [2,−1,1]，随后采样器截断。最后观测估值为 4',[2,-1,1],4,'外部截断要加入末端自举值 4'],
  ['时延成本','三步路径每步成本 2，最后一步额外得 9 后终止',[-2,-2,7],0,'最后一步净奖励为 −2+9=7'],
  ['中途惩罚','三步奖励本为 [0,3,6]，第二步因违规额外扣 5，第三步终止',[0,-2,6],0,'实际第二步奖励 3−5=−2'],
  ['奖励裁剪','三步原始奖励 [5,−3,0] 按元素裁剪到 [−1,1]，最后真正终止',[1,-1,0],0,'先逐步限幅，不能在累加后对总和限幅'],
  ['任务附加分','外在奖励 [0,0,8]，每步再加 0.5 倍的内在奖励 [2,4,0]。第三步终止',[1,2,8],0,'各步按外在奖励加半个内在奖励分别计算'],
  ['终点与时限重合','三步奖励 [1,−1,3]，最后恰好到达任务目标且耗尽外部预算，末观测网络值为 9',[1,-1,3],0,'任务已真正终止，不能额外再加网络的 9'],
  ['有偏初始估值','非终止片段的奖励依次是 [−2,0,1]，最后观测的网络估值为 −4',[-2,0,1],-4,'片段未结束任务，保留负的后继自举值']
 ][i]
 const g=[.5,.8,.9,1,.75][(i+j)%5]
 const v=[1,3,2,boot]
 const delta=r.map((t,k)=>t+g*v[k+1]-v[k])
 const target=r[0]+g*r[1]+g*g*r[2]+g**3*boot
 return [name,'轨迹 s₀→s₁→s₂→s₃，γ='+g+'，前三个状态估值依次为 [1,3,2]。'+story+'。',{g,v,r,delta,target},extra+'。用于学习的奖励为 '+pretty(r)+'，s₃ 后续值取 '+boot]
},[
 ({g,r,v,target})=>['起点回报','从 s₀ 计算含必要末端自举的三步目标。','三步目标为 '+num(target)+'。','先把后续量折回到 s₂ 得 '+num(r[2]+g*v[3])+'，再连续两次按 r+γV 递推回 s₀'],
 ({delta})=>['残差序列','逐步计算这三次转移的 TD(0) 误差，定义为目标减预测。','三项误差依次为 '+pretty(delta)+'。','第 t 步使用 δₜ=rₜ₊₁+γV(sₜ₊₁)−V(sₜ)，每项均用题设的旧价值'],
 ({r,g,v})=>['两步更新','只从 s₁ 做一次两步 TD 更新，步长为 0.2。新的 V(s₁) 是多少？','更新值为 '+num(.8*v[1]+.2*(r[1]+g*r[2]+g*g*v[3]))+'。','从 s₁ 起不再计第一步奖励。两步目标 '+num(r[1]+g*r[2]+g*g*v[3])+' 与原值 3 按 0.2 和 0.8 加权'],
 ({g,delta})=>['GAE 衰减','片段之外的优势估计置零，λ=0.5，求 s₀ 的广义优势估计。','GAE 约为 '+num(delta[0]+g*.5*delta[1]+(g*.5)**2*delta[2])+'。','先得残差序列 '+pretty(delta)+'，按权重 [1, γλ, (γλ)²] 加权求和，此处 γλ='+num(.5*g)],
 ({g,delta,target})=>['自举偏差','比较 s₀ 三步目标与一步自举目标，前者减后者是多少？','目标差值为 '+num(target-(1+delta[0]))+'。','三步目标为 '+num(target)+'，一步目标只用第一步奖励与 V(s₁)，为 '+num(1+delta[0])+'，也可用 γδ₁+γ²δ₂ 校验']
],'在四个状态旁标出三条边的实际奖励。终止时未来值为零，外部截断时则保留最后估计。')
tasks(rl,'策略更新诊断',16,(i,j)=>{
 const [name,story,p,t,why]=[
  ['提高样本动作概率','旧策略动作概率 0.2，新策略为 0.32',.2,.32,'两个概率来自同一状态下同一个动作'],
  ['降低错误动作概率','旧策略动作概率 0.5，新策略为 0.25',.5,.25,'新概率减半后，相对权重也减半'],
  ['从动作补集还原','二元动作中未被采样的另一动作概率由 0.6 变为 0.54',.4,.46,'先取补集，实际采样动作旧概率 0.4，新概率 0.46'],
  ['跨越负向边界','某动作旧概率 0.25，新概率是旧概率的 60%',.25,.15,'相对百分比直接给出新旧比为 0.6'],
  ['未归一权重','旧策略两动作权重 [2,3]，新权重 [6,4]，实际采样第一项',.4,.6,'分别归一化后取第一项，旧为 2/5，新为 6/10'],
  ['二元混合策略','旧策略选中该动作的概率是 0.8，新策略一半沿用旧策略，另一半在两个动作中均匀探索',.8,.65,'新概率为 0.5×0.8+0.5×0.5=0.65'],
  ['离散均匀策略','原策略在四个动作中均匀采样。新策略给该动作分配 0.35',.25,.35,'旧概率是 1/4，而新概率已经给出'],
  ['对数权重转概率','两动作 logits 由 [ln 3,0] 改为 [0,0]，softmax 后考察第一项',.75,.5,'原先指数权重为 3∶1，新旧两项都为 1，故概率从 0.75 变为 0.5']
 ][i]
 const ratio=t/p,bounds=Math.min(1.2,Math.max(.8,ratio))
 return [name,'PPO 单个旧策略动作样本。'+story+'。裁剪幅度 ε=0.2，不加熵或价值项。',{p,t,ratio,bounds},why+'。比值 r=新概率/旧概率≈'+num(ratio)+'，裁剪后约为 '+num(bounds)]
},[
 ({p,t,ratio})=>['对数差','计算该样本新旧动作对数概率之差，再指数还原为重要性比值。','对数差约 '+num(Math.log(ratio))+'，比值约 '+num(ratio)+'。','ln('+num(t)+')−ln('+num(p)+')=ln(r)，还原时取 exp，不能直接用两个对数相除'],
 ({ratio,bounds})=>['正优势平台','若优势为 3，裁剪代理目标要最大化的单样本值是多少？','代理目标约为 '+num(3*Math.min(ratio,bounds))+'。','正优势时比较 3r 与 3clip(r) 并取小值，只有高于上界时才截去增加的收益'],
 ({ratio,bounds})=>['负优势平台','若优势为 −2，裁剪前后两项中 PPO 选取的目标值为多少？','目标约为 '+num(-2*Math.max(ratio,bounds))+'。','负数乘法改变顺序，min(−2r,−2clip(r)) 等于 −2×max(r,clip(r))'],
 ({ratio,bounds})=>['双样本损失','本样本优势为 4，另一等权样本的 PPO 代理目标已算得 −1。最小化两个样本代理目标均值的相反数，损失是多少？','损失约为 '+num((1-4*Math.min(ratio,bounds))/2)+'。','本项裁剪目标约为 '+num(4*Math.min(ratio,bounds))+'，与 −1 求均值后取负号'],
 ({ratio,p,t})=>['局部梯度','优势固定为 −3。视新动作对数概率为单独自变量，求要最大化的裁剪代理目标对它的局部导数。','导数约为 '+num(ratio<.8?0:-3*ratio)+'。',ratio<.8?'负优势且 r 低于 0.8，取到平台常数项，局部导数为零':'负优势且 r 高于 0.8，取到 −3r 活跃项，r 对新对数概率的导数仍是 r']
],'先还原同一个已选动作的两个概率，再除出比值。对目标取最小值时必须保留优势的正负号。')
for(const subject of Object.keys(names))assert.equal(serial[subject],1480)
ref.push(...["https://en.cppreference.com/w/cpp/language/reference.html","https://en.cppreference.com/w/cpp/language/template_argument_deduction.html","https://en.cppreference.com/w/cpp/language/value_category.html","https://en.cppreference.com/w/cpp/language/copy_elision.html","https://en.cppreference.com/w/cpp/language/lifetime.html","https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html","https://docs.oracle.com/en/java/javase/21/gctuning/garbage-collector-implementation.html","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html","https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/HashMap.java","https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java","https://huggingface.co/docs/transformers/kv_cache","https://huggingface.co/docs/transformers/en/llm_optims","https://huggingface.co/docs/transformers/en/perf_train_gpu_one","https://huggingface.co/docs/transformers/en/quantization/overview","https://arxiv.org/abs/2205.14135","https://arxiv.org/abs/2305.13245","https://arxiv.org/abs/2309.06180","https://arxiv.org/abs/2312.10997","https://arxiv.org/abs/2004.04906","https://arxiv.org/abs/2210.11416","https://arxiv.org/abs/1908.03265"])
const interviews=fs.readFileSync(root+'tools/bank/advanced-interview.txt','utf8').trim().split(/\r?\n\s*\r?\n/)
for(const section of interviews){
 const [head,...rows]=section.split(/\r?\n/)
 const [subject,topic,hint]=head.split('|')
 for(const row of rows){
  const [src,title,q,answer,explain]=row.split('|')
  put(subject,topic,ref[src],title,q,answer,explain,hint,3)
 }
}
for(const subject of Object.keys(names))assert.equal(serial[subject],subject==='rl'?1480:1500)
cards.sort((a,b)=>Object.keys(names).indexOf(a.subject)-Object.keys(names).indexOf(b.subject)||(+a.id.split('-')[1])-(+b.id.split('-')[1]))
for(const subject of Object.keys(names)){
 const rows=cards.filter(x=>x.subject===subject)
 console.log(subject,rows.length,'topics',new Set(rows.map(x=>x.topic)).size,'choice',rows.filter(x=>x.choices).length,'code',rows.filter(x=>x.code).length)
}
fs.writeFileSync(root+'bank/advanced-extra.json',JSON.stringify(cards,null,2)+'\n')
