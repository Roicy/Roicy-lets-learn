import {writeFileSync} from 'node:fs'
import cards from './cards.cjs'
const decks={os:'操作系统',ds:'数据结构',net:'计算机网络',db:'数据库',arch:'计算机系统结构',cpp:'C++',java:'Java',ai:'人工智能',rl:'强化学习',hot:'Hot 100',apt:'行测',logic:'智力题',public:'公共基础知识',essay:'申论'}
const out=['# 知栈题库覆盖表','',
 '应用内共 '+cards.length.toLocaleString('en-US')+' 道练习。专题按科目内的筛选标签计数。相同知识点可能设有不同形式的练习，部分推演题和写作题共用条件或材料。','',
 '| 科目 | 题数 | 专题 | 单选 | 问答与写作 | 基础 | 进阶 | 挑战 |',
 '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
const detail=[]
for(const [s,n] of Object.entries(decks)){
 const items=cards.filter(q=>q.subject===s)
 const topics=new Map()
 for(const q of items)topics.set(q.topic,(topics.get(q.topic)||0)+1)
 const mc=items.filter(q=>q.choices).length
 out.push('| '+[n,items.length,topics.size,mc,items.length-mc,...[1,2,3].map(i=>items.filter(q=>q.level===i).length)].join(' | ')+' |')
 detail.push('## '+n,'','共 '+items.length+' 题，'+topics.size+' 个专题。','')
 if(s==='hot')detail.push('原题单 100 道，另有推演、代码填空、变式、复杂度各 100 道。在搜索框输入 # 加原题编号可查看整组。','')
 if(s==='essay')detail.push('题型包含 100 组材料的分项训练及独立材料题。参考作答和采分点供自评使用。','')
 const sorted=Array.from(topics).sort((a,b)=>b[1]-a[1])
 for(let i=0;i<sorted.length;i+=5)detail.push('- '+sorted.slice(i,i+5).map(([t,k])=>t+'（'+k+'）').join('、'))
 detail.push('')
}
out.push('','Hot 100 的三个难度档在应用中显示为简单、中等、困难。打开相应科目后可按专题、难度、学习状态和题型筛选。','',...detail)
writeFileSync('COVERAGE.md',out.join('\n'))
