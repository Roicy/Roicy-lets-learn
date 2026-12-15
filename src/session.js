let pending=null
function randomize(items){
 const a=[...items]
 for(let i=a.length-1;i>0;i--){
   let j=Math.floor(Math.random()*(i+1))
   ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function startSession(list,title,force=false,interview=false){
 if(!list.length){toast('没有符合条件的题目');return}
 if(state.session&&!force){
   pending=()=>startSession(list,title,true,interview)
   modal('还有一组没学完',`<p>上次的「${esc(state.session.title)}」还有 ${state.session.ids.length-state.session.index} 题。换组会清除当前草稿，已评分的记录仍会保留。</p><div class="row end">${act('replace','换一组','outline')}${act('resume','继续上次','primary')}</div>`);return
 }
 state.session={ids:list.map(q=>q.id),title,index:0,items:[],xp:0,step:{},interview}
 save();resume()
}
function resume(){
 closeModal()
 if(!['study','summary'].includes(page)){origin=page;backScroll=window.scrollY}
 page='study';render(true)
}
function daily(){
 if(state.session)return resume()
 const remaining=plan(state,bank)
 const todo=remaining.goalLeft?remaining.queue:plan(state,bank,Date.now(),10).queue
 if(todo.length)startSession(todo,remaining.goalLeft?'今日计划':'加练一组')
 else startSession(randomize(bank.filter(q=>state.subjects.includes(q.subject))).slice(0,10),'自由练习')
}
function meta(q){
 return `<div class="row qmeta"><b>${nameOf(q)}</b><span>${esc(q.topic)}</span><i class="difficulty d${q.level}">${levelName(q)}</i>${q.choices?'<small>单选</small>':''}</div>`
}
function answer(q){
 const link=q.subject==='hot'?'在力扣查看原题':q.url.includes('jszzb.gov.cn')?'参考考试大纲':'阅读参考资料'
 return `<div class="answer"><h3>${ico('CircleCheck',19)}${q.subject==='hot'?'解题思路':'参考答案'}</h3>
 <p>${esc(q.answer)}</p>
 ${q.code?`<h3>${ico('CodeXml',19)}${q.subject==='hot'?'核心伪代码':'代码示例'}</h3><pre>${esc(q.code)}</pre>`:''}
 <h3>${ico('Lightbulb',19)}知识点讲解</h3><p>${esc(q.explain)}</p>
 ${q.points?`<h3>${ico('ListChecks',19)}对照采分点</h3><div class="points">${q.points.map((p,i)=>`<label><input type="checkbox" data-point="${i}" ${state.session?.step?.points?.includes(i)&&page==='study'?'checked':''}>${esc(p)}</label>`).join('')}</div>`:''}
 <a href="${esc(q.url)}" class="ref" rel="noreferrer" target="_blank">${ico('ExternalLink',15)}${link}</a>${Coach.explain(q)}</div>`
}
function note(q,open=false){
 return `<details class="notes" ${open?'open':''}><summary>${ico('NotebookPen',17)}我的笔记${state.notes[q.id]?' · 已记录':''}</summary>
 <textarea data-note="${q.id}" rows="3" maxlength="2500" placeholder="记下易错点或自己的理解，输入后自动保存">${esc(state.notes[q.id])}</textarea></details>`
}
function contextOf(q){
 if(!q.parent)return ''
 const base=bankById.get(q.parent)
 return `<details class="base-question"><summary>回看原题条件</summary><p>${esc(base.q)}</p></details>`
}
function detail(id){
 const q=bankById.get(id),rec=state.cards[id],series=seriesFor(q)
 modal(titleFor(q),`<div class="row between">${meta(q)}${bookmark(q)}</div>${contextOf(q)}<p class="prompt">${esc(q.q)}</p>
 ${q.choices?q.choices.map((c,i)=>`<p class="compact">${letter(i)}. ${esc(c)}</p>`).join(''):''}
 <details class="peek"><summary>${ico('Eye')}查看答案与讲解</summary>${q.choices?'<p>正确选项 '+letter(q.correct)+'</p>':''}${answer(q)}</details>
 ${note(q,page==='folder'&&folder==='notes')}
 ${series.length>1?act('series:'+id,ico('LibraryBig',16)+(q.subject==='hot'?'原题与专项一起练':'同材料练习')+'（'+series.length+' 题）','series-link'):''}
 ${rec?`<small>练习 ${rec.seen} 次　遗忘 ${rec.misses} 次　${isDue(q)?'已到复习时间':'下次 '+stamp(rec.due)}</small>`:''}
 <div class="row detailfoot">${act('one:'+id,'只练这题','outline')}${act('from:'+id,ico('Play',16)+'从这题开始','primary')}</div>`,'viewer')
}
const letter=i=>'ABCD'[i]
function options(q,step){
 return `<div class="options">${q.choices.map((c,i)=>{
 const selected=step.pick===i,correct=q.correct===i
 const mark=step.shown?(correct?'right':selected?'wrong':''):''
 return act('pick:'+i,'<b>'+letter(i)+'</b><span class="grow">'+esc(c)+'</span>'+(mark?ico(correct?'Check':'X'):''),'option '+mark,'',step.shown)
 }).join('')}</div>`
}
function rehearsal(q,step){
 return `<details class="work" ${step.write===false?'':'open'}><summary>${ico('SquarePen',17)}${q.subject==='hot'?'复述思路或默写代码':q.points?'写下答案':'口述或写下你的回答'}</summary>
 <textarea id="draft" aria-label="练习草稿" maxlength="10000" spellcheck="false" rows="${q.subject==='hot'?6:4}" placeholder="${q.subject==='hot'?'写下关键步骤、边界和复杂度。仅用于对照，不执行代码。':'试着用自己的话回答，再对照参考答案。'}">${esc(step.draft)}</textarea>
 <small id="counter">${step.draft?.length||0} 字 · 草稿仅保留到本题评分</small>
 ${Coach.inputs('draft')}</details>`
}
function scorePanel(q,step){
 if(q.choices){
 const ok=step.pick===q.correct,score=ok?(step.hint?1:2):0
 return `<div class="choiceNext row between"><span>${ok?(step.hint?'提示后答对':'回答正确'):'已答错，评分后加入错题本'}<small>${nextLabel(q,score)}</small></span>${act('score:'+score,(state.session.index===state.session.ids.length-1?'查看小结':'下一题')+ico('ArrowRight'),'primary')}</div>`
 }
 return `<div class="row between how"><b>刚才记得怎么样？</b>${q.points?'<small id="point-count">命中 '+(step.points?.length||0)+' / '+q.points.length+' 点</small>':'<small>按 1 – 4 自评</small>'}</div><div class="scores">
 ${labels.map((v,i)=>act('score:'+i,`<strong>${v}</strong><small>${nextLabel(q,i)}</small>`,'score s'+i)).join('')}</div>`
}
function nextLabel(q,i){
 const rec=state.cards[q.id]
 return rec?.due>Date.now()&&i>1?'保留原计划':interval(rec,i).label
}
function current(){
 const s=state.session
 return bankById.get(s.ids[s.index])
}
function study(){
 const s=state.session,q=current(),step=s.step
 const feedback=q.choices&&step.shown?`<p class="feedback ${q.correct===step.pick?'ok':'bad'}">${q.correct===step.pick?'答对了！':'正确选项为 '+letter(q.correct)+'。'}${step.hint?' 本题使用了提示。':''}</p>`:''
 return `<section class="study">
 <div class="row between studyTop">${act('exit',ico('ChevronLeft')+'暂停退出','simple')}<b>${esc(s.title)}</b><span>${s.index+1} / ${s.ids.length}</span></div>
 ${meter(s.index+(step.shown?1:0),s.ids.length)}
 <article class="surface card">
 <div class="row between">${meta(q)}<div class="row topic-tools">${Coach.listen()}${bookmark(q)}</div></div>
 ${q.subject==='hot'?'<h2 class="hotname">'+titleFor(q)+'</h2>':''}
 ${contextOf(q)}
 <h2 class="prompt${q.kind==='代码填空'||q.kind==='复杂度'?' trace':''}">${esc(q.q)}</h2>
 ${!step.shown?(s.interview?'<div class="interview-time">'+ico('Timer',16)+' 作答计时 <b id="talk-time">00:00</b></div>':act('hint',ico('Lightbulb',17)+(step.showHint?'收起提示':'给我提示'),'hintBtn')):''}
 ${step.showHint?'<p class="hint">'+esc(q.hint)+'</p>':''}
 ${q.choices?options(q,step):!step.shown?rehearsal(q,step):step.draft?'<details class="mydraft" open><summary>我的回答</summary><pre>'+esc(step.draft)+'</pre></details>':''}
 ${feedback}
 ${step.shown?Coach.assessments(q,step)+(step.review?'<details class="reference"><summary>查看参考答案与知识点讲解</summary>'+answer(q)+'</details>':answer(q))+note(q)+scorePanel(q,step):!q.choices?Coach.buttons(q,step):''}
 </article>
 <div class="footHint">${ico('Keyboard',17)}${step.shown?(q.choices?'回车继续':'数字键 1 – 4 评分'):(q.choices?'按 A – D 选择答案':'空格查看答案，Ctrl + 回车评估')}　·　自动保存进度</div>
 </section>`
}
function reveal(pick){
 if(Voice.active()||Recorder.active()||Coach.busy()){toast('请先结束语音或等待本次请求完成');return}
 const q=current(),s=state.session
 if(s.step.shown||!!q.choices!==(pick!=null))return
 Coach.stopClock()
 s.step.shown=true
 if(q.choices)s.step.pick=pick
 save();render()
 if(q.choices||s.step.draft){
  const where=$(q.choices?'.feedback':'.answer')
  if(where.getBoundingClientRect().top>innerHeight*.65)where.scrollIntoView({block:'center'})
 }
}
function score(value){
 if(Voice.active()||Recorder.active()||Coach.busy()){toast('请先结束语音或等待本次请求完成');return}
 const q=current(),s=state.session
 if(!s.step.shown||![0,1,2,3].includes(value))return
 const ok=q.choices?s.step.pick===q.correct:null
 if(q.choices)value=ok?(s.step.hint?1:2):0
 const xp=grade(state,q.id,value,Date.now(),ok)
 const review=s.step.review
 s.items.push({id:q.id,value,ok,...(review?{ai:review.score,follow:s.step.follow?.score??null,advice:s.step.follow?.advice||review.advice}:{})})
 s.index++;s.step={};s.xp+=xp
 if(s.index>=s.ids.length){
  result=s;state.session=null;page='summary'
 }else toast((xp?'+'+xp+' XP　':'')+'下次复习 '+stamp(state.cards[q.id].due))
 save();render(true)
}
function summary(){
 const s=result,weak=s.items.filter(r=>r.value<2),mc=s.items.filter(r=>r.ok!==null)
 return `<section class="summary surface">
 <div class="prize">${ico('Trophy',40)}</div><h1>${weak.length?'这一组学完了！':'这一组全部记住了！'}</h1>
 <p>${weak.length?weak.length+' 题需要巩固，已安排下次复习。':'已安排下次复习，趁记忆清晰休息一下吧。'}</p>
 <div class="summaryGrid"><div><strong>${s.ids.length}</strong><small>完成题数</small></div><div><strong>${s.ids.length-weak.length}</strong><small>记得或熟练</small></div>${mc.length?'<div><strong>'+mc.filter(r=>r.ok).length+'/'+mc.length+'</strong><small>单选答对</small></div>':''}<div><strong>+${s.xp}</strong><small>本组 XP</small></div></div>
 ${Coach.summary(s)}
 <div class="row center">${act('back','完成','primary')}${weak.length?act('retry',ico('RotateCw',17)+'重练薄弱题','outline'):act(s.interview?'aiInterview':'daily','再练一组','outline')}</div>
 <div class="reviewList">${s.items.map(({id,value})=>act('detail:'+id,`<span>${esc(bankById.get(id).title)}</span><small>${labels[value]}　${stamp(state.cards[id].due)} 复习</small>`,'row between')).join('')}</div>
 </section>`
}
