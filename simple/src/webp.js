// One transfer at a time. Keep compressed responses for repeat visits and rail clones.
;(()=>{
 const loaded=new Map()
 const failed=new Set()
 const portrait=document.querySelector('#portrait img')
 const frames=new Map()
 const groups=sections.map(section=>{
  const list=[...section.querySelectorAll('.progressive')]
  for(const frame of list){
   const key=frame.dataset.key
   if(!frames.has(key))frames.set(key,[])
   frames.get(key).push(frame)
  }
  return list
 })
 frames.get('images/Randy').push(profile.querySelector('.progressive'))
 let current=null,previous=0,direction=1,scheduled=false,started=false
 const masks=new Map()
 for(const el of document.querySelectorAll('[data-mask]')){
  const key='images/'+el.dataset.mask
  if(!masks.has(key))masks.set(key,[])
  masks.get(key).push(el)
 }
 const globe=['earth/daymap','earth/nightmap','earth/clouds']
 const waiting=new Map()
 window.earthTexture=key=>{
  if(loaded.has(key))return Promise.resolve(loaded.get(key))
  return new Promise((resolve,reject)=>{
   failed.delete(key)
   waiting.set(key,{resolve,reject})
   refresh()
  })
 }

 function show(frame,url){
  const img=frame.firstElementChild
  if(img.src===url&&frame.dataset.level)return
  if(img.src!==url)img.src=url
  if(img.complete&&img.naturalWidth)frame.dataset.level='2'
  else img.decode().then(()=>{frame.dataset.level='2'}).catch(()=>{frame.dataset.error='true'})
 }
 function publish(key,url){
  loaded.set(key,url)
  for(const frame of frames.get(key)||[])show(frame,url)
  for(const el of masks.get(key)||[])el.style.setProperty('--sil','url("'+url+'")')
  if(key==='public/youtube-3d')document.documentElement.style.setProperty('--video-icon','url("'+url+'")')
  if(waiting.has(key)){
   waiting.get(key).resolve(url)
   waiting.delete(key)
  }
 }

 // Return the first missing asset. Re-evaluate after each completion or navigation.
 function next(){
  const index=Math.max(0,active)
  if(index!==previous)direction=Math.sign(index-previous)
  previous=index
  const missing=k=>!loaded.has(k)&&!failed.has(k)
  if(viewer.open&&!viewer.classList.contains('closing')){
   for(const slide of slides){
    const frame=slide.firstElementChild
    if(frame&&loaded.has(frame.dataset.key))show(frame,loaded.get(frame.dataset.key))
   }
   // Current, next, previous, then the rest in forward order.
   for(const offset of [0,1,-1]){
    const key=photoKey(photo+offset)
    if(missing(key))return key
   }
   for(let offset=2;offset<total-1;offset++){
    const key=photoKey(photo+offset)
    if(missing(key))return key
   }
  }
  const order=new Set()
  function addFrame(frame){
   const key=frame.dataset.key
   const article=frame.closest('article')
   if(article?.classList.contains('comparison'))order.add(key.replace(/-clay$/,'')+'-mask')
   if(article?.classList.contains('has-video')&&staticVideoButton.matches)order.add('public/youtube-3d')
   order.add(key)
  }
  if(profile.open)order.add('images/Randy')
  for(const frame of groups[index]){
   if(frame.matches('.screenImg.active')&&frame.closest('.preview-open'))addFrame(frame)
  }
  for(let distance=0;distance<sections.length;distance++){
   for(const i of distance?[index+direction*distance,index-direction*distance]:[index]){
    if(!groups[i])continue
    const nearby=i===index||distance===1
    for(const frame of groups[i]){
     if(frame.matches('.screenImg'))continue
     const article=frame.closest('.rail article')
     if(article&&!article.classList.contains('slide-active'))continue
     addFrame(frame)
    }
    if(i===index){
     for(const key of waiting.keys())order.add(key)
     for(const frame of groups[i]){
      if(frame.matches('.screenImg')&&frame.closest('.preview-open'))addFrame(frame)
     }
    }
    if(nearby&&sections[i].matches('.arch')){
     for(const frame of groups[i])addFrame(frame)
    }
   }
  }
  for(const group of groups)for(const frame of group)addFrame(frame)
  for(const key of globe)order.add(key)
  return [...order].find(missing)
 }

 async function transfer(job){
  const {key,controller}=job
  try{
   const version=imageAssets[key]?.[2]
   const path=key+'.webp'+(version?'?v='+version:'')
   if(location.protocol==='file:'){
    const img=new Image()
    img.src=path
    await img.decode()
    if(!controller.signal.aborted)publish(key,img.src)
   }else{
    const response=await fetch(path,{signal:controller.signal})
    if(!response.ok)throw Error(response.status)
    const blob=await response.blob()
    if(!controller.signal.aborted)publish(key,URL.createObjectURL(blob))
   }
  }catch(error){
   if(!controller.signal.aborted){
    failed.add(key)
    waiting.get(key)?.reject(error)
    waiting.delete(key)
    console.warn('Image unavailable',key,error)
   }
  }finally{
   current=null
   refresh()
  }
 }
 function pump(){
  scheduled=false
  const key=next()
  if(current){
   if(current.key!==key)current.controller.abort()
   return
  }
  if(!key)return
  current={key,controller:new AbortController()}
  transfer(current)
 }
 function refresh(){
  if(!started||scheduled)return
  scheduled=true
  queueMicrotask(pump)
 }
 // The browser discovers the portrait before any script. The lens comes second.
 portrait.decode().then(()=>publish('images/Randy',portrait.src)).catch(()=>{
  portrait.removeAttribute('src')
 }).finally(()=>{
  started=true
  window.refreshLevels=refresh
  const observer=new MutationObserver(refresh)
  for(const dialog of [viewer,profile])observer.observe(dialog,{attributeFilter:['open','class']})
  for(const el of document.querySelectorAll('.rail article,.has-screen .art,.screenImg')){
   observer.observe(el,{attributeFilter:['class']})
  }
  addEventListener('online',()=>{failed.clear();refresh()})
  refresh()
 })
})()
