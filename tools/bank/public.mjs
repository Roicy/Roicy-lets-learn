import {readFileSync} from 'node:fs'
import {bank,outline,original} from './exam-lib.mjs'
const {add,save,shuffle}=bank('public',1171)
const read=base=>readFileSync('tools/bank/'+base+'.txt','utf8').trim().split(/\r?\n/).map(s=>s.split('|'))
const groups=read('public')
function ref(topic,title){
 if(topic==='宪法常识')return original.find(q=>q.id==='public-1').url
 if(topic.startsWith('公文'))return original.find(q=>q.id==='public-5').url
 if(topic==='统计基础')return 'https://www.stats.gov.cn/zs/tjws/'
 if(title==='发展理念')return original.find(q=>q.id==='public-9').url
 return outline
}
for(let mode=0;mode<2;mode++){
 for(let k=0;k<4;k++){
  for(const [topic,title,...fields] of groups){
   const facts=fields.map(s=>s.split('/'))
   const [name,clue,context]=facts[k]
   const other=facts[(k+1)%4]
   const url=ref(topic,title)
   const hint='回忆“'+title+'”中各项的区别。先排除与“'+other[0]+'”对应的干扰信息。'
   const desc=name+'的识别线索是“'+clue+'”。'+context+'。'
   if(!mode) add(topic,title+' · '+clue.slice(0,12)+(clue.length>12?'…':''),'以下哪一项符合这条描述？\n'+clue+'。',name,hint,desc+'可比较'+other[0]+'，其特点是“'+other[1]+'”。',1,facts.map(f=>f[0]),url)
   else {
    const explain='判断依据是“'+clue+'”。\n'+[0,1,2,3].map(t=>facts[(t+k)%4]).map(([n,,x])=>n+'对应“'+x+'”。').join('\n')
    add(topic,title+' · '+name,'关于'+name+'，以下哪一项与其对应？',context,'先想起这一点，再核对选项是否错位。'+clue+'。',explain,2,facts.map(f=>f[2]),url)
   }
  }
 }
}
const places=read('cities'),link='https://github.com/modood/Administrative-divisions-of-China/blob/master/dist/pc.json'
for(const [p,a,b] of places){
 const seat=p.endsWith('自治区')?'首府':'省会'
 const others=shuffle(places.filter(x=>x[0]!==p))
 add('行政地理',p+' · 行政中心',p+'的'+seat+'是哪座城市？',a,'注意区分行政中心与经济影响力较大的其他城市。',p+'的'+seat+'是'+a+'。'+b+'也在'+p+'，但并非'+seat+'。',1,[b,...others.slice(0,2).map(x=>x[1])],link)
}
for(const [p,a,b] of places){
 const peers=shuffle(places.filter(x=>x[0]!==p)).slice(0,3)
 add('行政地理',b+' · 城市归属','考察团从'+b+'出发，以下哪座目的地城市与出发地属于同一个省级行政区？',a,'先确定出发城市所属的省或自治区，再对照目的地。',b+'和'+a+'均在'+p+'。其他选项中，'+peers.map(([x,y])=>y+'在'+x).join('，')+'。',2,peers.map(x=>x[1]),link)
}
// Each matching problem requires joining four separate clues, with one unique permutation.
for(const [topic,title,...fields] of groups){
 const facts=fields.map(f=>f.split('/')), mixed=shuffle(facts)
 const clues=mixed.map((f,i)=>'甲乙丙丁'[i]+'为“'+f[(i%2)+1]+'”')
 const names=mixed.map(f=>f[0]),join=a=>a.join('、')
 const swaps=[[0,1],[1,2],[0,3],[2,3],[1,3]].map(([i,j])=>{
  const order=[...names]
  ;[order[i],order[j]]=[order[j],order[i]]
  return join(order)
 })
 add(topic,title+' · 四项配对','请将以下四条线索逐一配对，按甲乙丙丁顺序选出正确组合。\n'+clues.join('。\n')+'。',join(names),'先确定最有把握的一项，再检查其余三项的顺序。',mixed.map(([n,a,b],i)=>'甲乙丙丁'[i]+'对应'+n+'，另一个识别特征是“'+(i%2?a:b)+'”。').join('\n'),3,swaps,ref(topic,title))
}
save()
