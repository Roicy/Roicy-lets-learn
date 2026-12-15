// The packaged app only: integrate Android's keyboard, system speech and back gesture.
const Phone=(()=>{
 const app=window.ZhizhanApp,native=window.ZhizhanSpeech
 if(!app||!native)return null
 let next=1,recording=null,reading=null
 class Recognition{
  start(){this.id=next++;recording=this;native.listen(this.id)}
  stop(){if(recording===this)native.finishListening(this.id,false)}
  abort(){
   if(recording===this){recording=null;native.finishListening(this.id,true)}
  }
 }
 window.phoneSpeechEvent=(id,event,text)=>{
  if(reading?.id===id){
   const item=reading
   reading=null
   item.complete(event==='spoken')
   return
  }
  if(!recording||recording.id!==id)return
  const rec=recording
  if(event==='start')rec.onstart?.()
  else if(event==='result')rec.onresult?.({results:[[{transcript:text}]]})
  else if(event==='end'){recording=null;rec.onend?.()}
  else if(event==='error'){recording=null;rec.onerror?.({error:text})}
 }
 window.phoneBack=()=>{
  if($('dialog').open){closeModal();return true}
  if(page==='study'||page==='summary'){back();return true}
  if(page!=='home'||homeTab){go('home');return true}
  return false
 }
 function speak(text,complete){
  reading={id:next++,complete}
  native.speak(reading.id,text)
 }
 function quiet(){if(reading){reading=null;native.quiet()}}
 return {Recognition:native.canListen()?Recognition:null,speak,quiet}
})()
