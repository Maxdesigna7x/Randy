;(()=>{
 const pending=new Map()
 const failed=new WeakMap()
 let queue=[],direction=1,last=0,requested=false,inFlight=0
 const url=(key,level)=>{
  const path=level===2&&!key.startsWith('images/') ? key+'.webp'
   : 'levels/'+key+(level===1?'-520.avif':'-1440.avif')
  return path+'?v='+imageAssets[key][2]
 }

 async function upgrade(frame,level,priority){
  const img=new Image()
  img.alt=frame.firstElementChild.alt
  img.draggable=false
  img.fetchPriority=priority<2?'high':'low'
  img.src=url(frame.dataset.key,level)
  try{
   await img.decode()
  }catch{
   // Each level can fail independently. Keep the best available image.
   failed.set(frame,(failed.get(frame)||0)|(1<<level))
   return
  }
  // A slower medium request must never replace an already decoded high.
  if(!frame.isConnected||Number(frame.dataset.level||0)>=level)return
  frame.replaceChildren(img)
  frame.dataset.level=level
 }

 function pump(){
  // Leave capacity for visible images when the user jumps past preloaded ones.
  while(queue.length&&inFlight<(queue[0].priority<2?6:4)){
   const {frame,level,priority}=queue.shift()
   if(!frame.isConnected)continue
   const bit=1<<level
   pending.set(frame,(pending.get(frame)||0)|bit)
   inFlight++
   upgrade(frame,level,priority).finally(()=>{
    inFlight--
    const remaining=pending.get(frame)&~bit
    if(remaining)pending.set(frame,remaining)
    else pending.delete(frame)
    refresh()
   })
  }
 }

 // Rebuild only when the destination changes. Never queue a whole horizontal rail.
 function refresh(){
  if(requested)return
  requested=true
  requestAnimationFrame(()=>{
   requested=false
   const index=Math.max(0,active)
   if(index!==last)direction=Math.sign(index-last)
   last=index
   queue=[]
   function want(frame,target,priority){
    const current=Number(frame.dataset.level||0)
    const skip=(failed.get(frame)||0)|(pending.get(frame)||0)
    for(let level=target;level>current;level--){
     if(skip&(1<<level))continue
     queue.push({frame,level,priority:priority+(target-level)})
    }
   }
   if(viewer.open){
    if(!progressiveGallery)return
    for(const frame of viewer.querySelectorAll('.progressive')){
     const center=frame.parentElement.classList.contains('curr')
     want(frame,center?2:1,center?0:3)
    }
   }else if(profile.open){
    want(profile.querySelector('.progressive'),2,0)
   }else{
    for(const offset of [0,direction,-direction,2*direction]){
     const section=sections[index+offset]
     if(!section)continue
     for(const frame of section.querySelectorAll('.progressive')){
      const article=frame.closest('.rail article')
      if(article&&!article.matches('.slide-active')){
       if(!offset && (article.previousElementSibling?.matches('.slide-active')||article.nextElementSibling?.matches('.slide-active')))want(frame,1,4)
       continue
      }
      if(frame.matches('.screenImg')){
       if(!offset&&frame.closest('.preview-open'))want(frame,frame.matches('.active')?2:1,frame.matches('.active')?0:2)
       continue
      }
      if(frame.closest('#portrait'))want(frame,1,1)
      else if(!offset)want(frame,2,0)
      else if(offset===direction && !navigator.connection?.saveData){
       // Preload the next high only once its medium is ready.
       want(frame,frame.dataset.level?2:1,2)
      }else want(frame,1,3)
     }
    }
   }
   queue.sort((a,b)=>a.priority-b.priority)
   pump()
  })
 }
 window.refreshLevels=refresh
 const observer=new MutationObserver(window.refreshLevels)
 for(const dialog of [viewer,profile])observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 for(const el of document.querySelectorAll('.rail article,.has-screen .art,.screenImg')){
  observer.observe(el,{attributes:true,attributeFilter:['class']})
 }
 addEventListener('online',()=>{
  document.querySelectorAll('.progressive').forEach(frame=>failed.delete(frame))
  refresh()
 })
 refresh()
})()
