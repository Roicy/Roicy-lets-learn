import {readFileSync} from 'node:fs'
import {seq,bank,outline} from './exam-lib.mjs'
const {add,int,pick,shuffle,rows,save}=bank('apt',889)
const read=f=>readFileSync('tools/bank/'+f+'.txt','utf8').trim().split(/\r?\n/).map(s=>s.split('|'))
const words=read('idioms')
for(let n=0;n<4;n++)for(const group of words){
 const choices=group.map(x=>x.split('/')), [key,sentence,ex]=choices[n]
 add('逻辑填空',sentence.split('，')[0].replace('____','…').slice(0,13),'填入横线处最恰当的是哪一项？\n'+sentence+'。',key,'提取句子中表示评价态度、时间先后和程度的词。',key+'指'+ex+'。\n其他选项中，'+choices.filter(t=>t[0]!==key).map(([k,,e])=>k+'指'+e).join('，')+'。',n%2?2:1,choices.map(c=>c[0]))
}
const cases=read('cases')
for(let i=0;i<100;i++){
 const [theme,title,issue,cause,a,b,m]=cases[i]
 if(i%2===0){
  const distractors=cases.filter(([t,topic])=>t===theme&&topic!==title).map(row=>row[4])
  const choices=shuffle(distractors).slice(0,2).concat('在不改变现有做法的情况下多发几次工作通报','暂不调整服务，只提高活动宣传频率','只将“'+m+'”列入年度总结').slice(0,3)
  add('意图判断',title+' · 针对性措施','调研发现，'+issue+'。工作人员进一步查明，'+cause+'。基于这段材料，以下哪项建议最能直接解决所述问题？',a,'看哪一项能实际改变原因所对应的环节。','症结是“'+cause+'”，因此“'+a+'”直接针对材料中的障碍。还可以'+b+'，用'+m+'检查结果。',1,choices)
 }else{
  const peers=shuffle(cases.filter(([t,s])=>t===theme&&s!==title))
  const newInfo=(peers[0]||cases[(i+3)%cases.length])[4]
  add('细节理解',title+' · 事实与推断','针对“'+issue+'”的情况，试点组提出两项安排，分别是'+a+'和'+b+'。将来会跟踪'+m+'。仅依据材料，可以确定哪一点？',pick(['已经提出的做法包括“'+b+'”','拟观察的指标是'+m,'“'+a+'”属于试点建议之一']),'区分过去的问题、准备实施的做法和已取得的成效。','“提出”和“将来”都不能说明成效已经出现。材料只交代了两项安排，未提及“'+newInfo+'”，也没有证明其他原因均可排除。',2,['上述措施已经让所有相关问题消失','试点组还明确提出要'+newInfo,'调研已经证实造成该情况的原因只有一个'])
 }
}
const pairs=`纸张 印刷品 木料 家具 棉花 棉布 小麦 面粉 原料与制品
剪刀 裁剪 天平 称量 钢笔 书写 温度计 测温 工具与主要用途
花瓣 花朵 车轮 汽车 琴键 钢琴 书页 书籍 组成部分与整体
麻雀 鸟类 鲫鱼 鱼类 松树 植物 蚂蚁 昆虫 具体种类与上位类别
寒冷 炎热 勤奋 懒惰 稠密 稀疏 光明 黑暗 反义关系
幼苗 成树 蝌蚪 青蛙 蚕蛹 蚕蛾 幼狮 成狮 发育阶段由早到晚
医生 医院 馆员 图书馆 裁判 赛场 教师 学校 职业与典型工作场所
春季 夏季 清晨 正午 初一 初二 一月 二月 时间先后顺序
笔直 曲折 透明 不透明 开放 封闭 节约 浪费 语义相反
克 质量 米 长度 秒 时间 安培 电流 单位与物理量
导演 影片 画家 画作 诗人 诗作 作曲家 乐曲 创作者与作品
树木 森林 队员 队伍 星体 星系 船只 船队 个体与集合
梅花 兰花 铅笔 钢笔 诗歌 散文 苹果 香蕉 同一类别下的并列关系`.split('\n').map(row=>row.split(' '))
for(let i=0;i<4;i++)for(const [j,row] of pairs.entries()){
 const pair=(r,x)=>r[x*2]+' ∶ '+r[x*2+1],ex=row.at(-1),q=pair(row,i),right=pair(row,(i+1)%4)
 const wrong=shuffle(pairs.filter((v,k)=>k!==j&&![4,8].includes(k)&&![2,11].includes(k)&&!(j===12&&k===7)&&!(j===7&&k===5)&&!(j===5&&k===7)&&!(j===12&&k===3)))
  .filter(v=>j!==12||v!==pairs[5]).slice(0,3)
 add('类比推理',q,'“'+q+'”与下列哪一组词的关系最为接近？',right,'把前后两个词连成一句话，注意关系的方向。','题干和“'+right+'”都体现'+ex+'。其余三项分别侧重'+wrong.map(r=>r.at(-1)).join('、')+'。',1,wrong.map(r=>pair(r,int(4))))
}
const rules=`报名 通过审核 进入复赛
提交图纸 获得许可 开始施工
出示借阅证 办理借阅 带走图书
完成培训 考核合格 独立上岗
按时签到 参加会议 取得参会证明
购买门票 进入展厅 体验互动项目
完成注册 登录平台 保存个人设置
领取材料 制作成品 提交作品
提交申请 通过评审 获得资助
通过初试 参加复试 被正式录取
加入社团 完成排练 代表社团演出
获得邀请 完成预约 参加闭门交流
选修课程 完成作业 取得学分
到达候车区 通过检票 登上列车
购买课程 解锁习题 查看该课答案
进入面试名单 通过面试 收到聘书
领取号码 接受叫号 办完业务
实名登记 领取钥匙 使用工作室
取得入场券 通过验票 进入剧场
加入书友会 参加共读 提交共读心得`.split('\n').map(r=>r.split(' '))
for(const [a,b,c] of rules){
 add('条件推理',a+'与'+c,'规则规定，只有'+a+'才能'+b+'，只有'+b+'才能'+c+'。小周没有'+a+'。以下哪一项一定为真？','小周没有'+c,'把“只有甲才乙”写成乙推出甲。','若'+c+'，就必然'+b+'，进而必然'+a+'。对整条链取逆否命题，未'+a+'就不能'+c+'。',1,['小周已经'+b,'小周已经'+c,'无法判断小周是否'+c])
 add('论证辨析',c+'的条件','所有'+c+'的人都已'+b+'，并且所有'+b+'的人都已'+a+'。已知小林'+a+'。以下哪种判断符合逻辑？','不能仅据此认定小林'+b,'判断已知条件是在推理链的开头还是末尾。','题干给出“'+c+' ⇒ '+b+' ⇒ '+a+'”。末项为真并不保证前两项成立，也不能据此否定它们。',2,['小林肯定'+c,'小林肯定没有'+b,'小林一定没有'+c])
}
const boards=seq(512).map(v=>seq(9).map(k=>v>>k&1))
const grid=a=>[0,3,6].map(r=>a.slice(r,r+3).map(x=>x?'■':'□').join('')).join('\n')
const ops=[['异或叠加',(x,y)=>x^y,'恰有一个黑格时涂黑'],['交集叠加',(x,y)=>x&y,'都为黑格时才涂黑'],['并集叠加',(x,y)=>x|y,'至少一个为黑格时涂黑']]
for(let n=0;n<36;n++){
 const [kind,f,rule]=ops[n%3], [a,b]=shuffle(boards).filter(v=>v.filter(Boolean).length===4).slice(0,2)
 const result=a.map((x,i)=>f(x,b[i])),indices=z=>z.flatMap((x,i)=>x?[i+1]:[]).join('、')||'无'
 const distract=ops.map(([,fn])=>indices(a.map((x,i)=>fn(x,b[i])))).concat([indices(a),indices(b),indices(result.map(x=>1-x))])
 add('图形运算',kind+' · '+indices(a),'下方两幅 3×3 图按对应位置叠加，■ 为黑，□ 为白。对应位置'+rule+'，其余为白。按从左到右、从上到下编号 1 到 9，结果的黑格编号有哪些？\n'+grid(a)+'\n＋\n'+grid(b),indices(result),'先把两幅图的黑格转成编号集合。','黑格分别在 '+indices(a)+' 和 '+indices(b)+'。按'+kind+'规则，'+rule+'，得到\n'+grid(result)+'。',2,distract)
}

const rowsInfo=`图书馆 借书 册
文化馆 接待 人次
快递站 收件 件
公交线 载客 人次
服务站 咨询 人次
商场 销售 台
美术馆 展出作品 件
培训班 结业 人
园区 签约企业 家
学校 征集作品 件
停车场 服务车辆 辆次
电商站 发货 单
社区中心 举办活动 场
体育馆 接待 人次
小剧场 售票 张
档案馆 查档 人次
回收站 回收废纸 千克
工厂 生产 台
书店 售书 册
政务大厅 办结业务 件`.split('\n').map(x=>x.split(' '))
const round=x=>Math.round(x*10)/10
function options(n,unit='',extra=[]){
 const opts=seq(16).map(i=>round(n+(i%2?-1:1)*Math.ceil((i+1)/2)*(Number.isInteger(n)?1:0.5)))
 return [n+unit,[...new Set([...extra,...opts].filter(v=>n<0?v<=0:v>=0).map(v=>v+unit))]]
}
const at=rowsInfo.map(([site,work,unit])=>{
 const x=(6+int(25))*20,z=(8+int(25))*20,y=x/20*(21+int(5)),w=z/20*(18+int(7))
 return {site,work,unit,x,y,z,w,base:'某地'+site+'的两处统计样本中，'+work+'数量如下（单位为'+unit+'）。\n甲点去年 '+x+'，今年 '+y+'。\n乙点去年 '+z+'，今年 '+w+'。\n'}
})
for(let j=0;j<5;j++)for(const [t,{site,work,unit,x,y,z,w,base}] of at.entries()){
 const a=x+z,b=y+w,d=b-a
 const [topic,ask,v,u,h,e]=[
  ['资料分析·增长率','甲点今年同比增长了百分之几？',round((y-x)*100/x),'%','用上年作分母。','增长率为 ('+y+'−'+x+') ÷ '+x+' × 100%。'],
  ['资料分析·比重','今年甲点占两点合计的百分之几？',round(y/b*100),'%','上下项必须是同一年度。','合计为 '+b+'，甲点所占比例为 '+y+' ÷ '+b+' × 100%。'],
  ['资料分析·增量','两点合计今年比去年净增多少？减少记负数。',d,unit,'先算各年的总量，再把去年合计扣掉。','今年合计 '+b+'，去年合计 '+a+'，相减得 '+d+'。分点增量 '+(y-x)+' 与 '+(w-z)+' 之和也应相同。'],
  ['资料分析·平均数','两个点两年共四个观测值的算术平均数是多少？',round((a+b)/4),unit,'明确单位是每个点每年。','把两年合计相加后除以 4，即 ('+a+'+'+b+') ÷ 4。'],
  ['资料分析·比重变化','乙点在两点合计中所占比重比去年改变了多少个百分点？上升为正，下降为负。',round((w/b-z/a)*100),' 个百分点','分别求两年比重，先作差再舍入。','今年比重为 '+w+'/'+b+'，去年为 '+z+'/'+a+'。差值乘 100 后约为 '+round((w/b-z/a)*100)+' 个百分点。']
 ][j]
 const [key,wrong]=options(v,u,[round(-v),round(w/z*100-100),round(x/a*100),round(x/y*100),round(v*1.2)])
 add(topic,site+' · '+topic.split('·')[1],base+ask+(j===2?'':'如有需要，四舍五入到一位小数。'),key,h,e+' 结果为 '+key+'。',j===4?3:2,wrong,outline,{caseId:'data-'+t})
}
function math(topic,title,q,v,unit,h,e,level=2){
 const [key,wrong]=options(v,unit,[Math.round(v*1.1),Math.round(v*0.75),Math.round(v*1.5)])
 add(topic,title+' · '+(q.match(/\d+/g)||[]).slice(0,2).join(' 与 '),q,key,h,e,level,wrong)
}
const gcd=(x,y)=>y?gcd(y,x%y):x
for(let i=0;i<12;i++){
 const a=2+i%4,b=a+1+Math.floor(i/4),u=2+int(5),v=u+int(6)+1,p=4+i
 const slow=a*(a+b),fast=b*(a+b)
 math('工程问题','合作与单独收尾','甲乙单独完成某工程各需 '+slow+' 天和 '+fast+' 天。两人合作 '+(a*b-2)+' 天后乙离开，甲独自完成剩余工作还需几天？如有需要四舍五入到一位小数。',round(2*slow/(a*b)),' 天','用完成一个工程所需时间的倒数表示效率。','两人合作每天完成 1/'+slow+' + 1/'+fast+' = 1/'+(a*b)+'。还差合做两天的量，除以甲的效率得 2×'+slow+'÷'+(a*b)+' 天。')
 const km=60+i*5,speed=km+10+(i%3)*5,delay=2+int(4)
 math('行程问题','同向追及','慢车以每小时 '+km+' 千米先行 '+delay+' 小时，快车再从同地以每小时 '+speed+' 千米同向追赶。两车匀速不停，快车出发几小时后追上？如有需要保留一位小数。',round(km*delay/(speed-km)),' 小时','追赶时间从快车出发起算。','已有距离 '+km*delay+' 千米，速度差 '+(speed-km)+' 千米每小时。用距离差除以速度差得到时间。')
 const n=80+20*i,k=3+int(5),l=2+int(4)
 math('利润与折扣','促销定价','一件商品成本 '+n+' 元，先加价 '+(k*10)+'% 标价，再打 '+(10-l)+' 折出售。忽略其他费用，实际利润为多少元？亏损请用负数。',round(n*(10+k)*(10-l)/100-n),' 元','先按成本计算标价，再对标价打折。','实收为 '+n+'×'+(10+k)/10+'×'+(10-l)/10+' 元，再减去成本 '+n+' 元。')
 const amount=(10+i)*10
 math('浓度混合','等量置换','有 '+amount+' 克质量分数为 '+(5*p)+'% 的均匀糖水，取出 '+amount/5+' 克后补入同质量的水。混匀后再重复一次，最终浓度为多少？四舍五入到一位小数。',round(5*p*.64),'%','每次取走的既有糖又有水，操作后总质量不变。','每轮保留原有糖量的 4/5。两轮后质量分数为 '+5*p+'% × 0.8 × 0.8。')
 const first=8+i,second=5+i%4,more=2+i%3,g=gcd(first,second),period=first*second/g
 math('周期问题','同步发车','两条线路从同一时刻起分别每 '+first+' 分钟、每 '+second+' 分钟发车一次。不含开始时刻，第 '+more+' 次同时发车距开始多少分钟？',period*more,' 分钟','共同周期取最小公倍数。','两个间隔的最大公约数为 '+g+'。最小公倍数为 '+first+'×'+second+'÷'+g+' = '+period+'，再乘 '+more+'。')
 const x=5+i,y=3+int(5)
 math('排列组合','小组代表','甲组 '+x+' 人，乙组 '+y+' 人。选三人小组，恰好两人来自甲组，不分职务。有多少种选法？',x*(x-1)/2*y,' 种','组内组合，不计先后。','两名甲组成员有 '+x+'×'+(x-1)+'÷2 种搭配，乙组有 '+y+' 种选法，乘起来即得总数。')
 const red=2+i,blue=2+int(6)
 math('概率问题','无放回抽取','袋里有 '+red+' 个红球和 '+blue+' 个蓝球，除颜色外完全相同。随机无放回取两球，颜色不同的概率是多少？按百分数保留一位小数。',round(200*red*blue/((red+blue)*(red+blue-1))),'%','先红后蓝、先蓝后红两种顺序都计入。','异色有序取法有 2×'+red+'×'+blue+' 种。全部有序取法有 '+(red+blue)+'×'+(red+blue-1)+' 种。两者相除后换成百分数。')
 const ab=7+int(8),onlyA=10+i*3,onlyB=14+int(12),neither=3+int(6)
 math('集合容斥','社团报名','共 '+(onlyA+onlyB+ab+neither)+' 人，报名书法的有 '+(onlyA+ab)+' 人，报名摄影的有 '+(onlyB+ab)+' 人，两项都没报的有 '+neither+' 人。只报摄影的有多少人？',onlyB,' 人','至少报一项的人中减去全部报书法的人。','至少报名一项的有 '+(onlyA+onlyB+ab)+' 人。减掉报书法的 '+(onlyA+ab)+' 人，自然也扣除了两项都报的人。',1)
 const len=13+2*i,w=8+int(5),edge=1+i%3
 math('几何计算','内侧铺路','长 '+len+' 米、宽 '+w+' 米的矩形园地沿四边内侧铺一圈等宽 '+edge+' 米的小路。小路面积多少平方米？',len*w-(len-2*edge)*(w-2*edge),' 平方米','用面积相减避免重复计算四个角。','外框 '+len+'×'+w+'，内框 '+(len-2*edge)+'×'+(w-2*edge)+'，二者面积之差即为道路面积。')
 const prev=u*10,after=v*10
 math('平均数问题','合并平均','甲队 '+a+' 人，人均完成 '+prev+' 件。乙队 '+b+' 人，人均完成 '+after+' 件。两队合并后人均多少件？如有需要保留一位小数。',round((prev*a+after*b)/(a+b)),' 件','不同人数不能直接平均两个平均数。','先求总量 '+a+'×'+prev+'+'+b+'×'+after+'，再除以总人数 '+(a+b)+'。')
}
save()
