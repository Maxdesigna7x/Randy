const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))

// Ensure F5 / Refresh always starts cleanly at the top of the page (Hero)
if('scrollRestoration' in history)history.scrollRestoration='manual'
const navEntry=performance.getEntriesByType?.('navigation')?.[0]
const isReload=navEntry?.type==='reload'
if(isReload){
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 window.scrollTo(0,0)
}
addEventListener('beforeunload',()=>{window.scrollTo(0,0)})

const sections=all('section'), ticks=all('.ruler a')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const touchLayout=matchMedia('(hover:none),(pointer:coarse)')
const pad=n=>String(n).padStart(2,'0')
const behavior=()=>motion.matches?'instant':'smooth'

// Disable accidental native image/text dragging globally
document.addEventListener('dragstart',e=>e.preventDefault())
document.addEventListener('selectstart',e=>e.preventDefault())

// Split captions into animated words for optical-focus reading reveal
for(const cap of all('.caption')){
 const words=cap.textContent.trim().split(/\s+/)
 cap.innerHTML=words.map((w,i)=>'<span class="w" style="--wi:'+Math.min(i,26)+'">'+w+'</span>').join(' ')
}

// Shake-to-Preview controller for programs (E01-E09) + ModelBuilder (D05)
// Shake guide remains permanently visible on desktop; on mobile/touch tap opens, tap-outside or scroll closes
// Multi-view previews support mouse drag in a loop + 1s auto-advance
const previewClosers=new Set()
function closeAllPreviews(){previewClosers.forEach(fn=>fn())}

function setScreenView(art,idx){
 const imgs=[...art.querySelectorAll('.screenImg')]
 const dots=[...art.querySelectorAll('.s-dot')]
 if(!imgs.length)return
 const v=((idx%imgs.length)+imgs.length)%imgs.length
 art.dataset.viewIndex=String(v)
 imgs.forEach((im,i)=>{
  im.classList.toggle('active',i===v)
  im.style.transform=''
 })
 dots.forEach((d,i)=>d.classList.toggle('active',i===v))
 const label=art.querySelector('.screenLabel')
 if(label)label.textContent=imgs[v].dataset.label||'App preview'
 const count=art.querySelector('.screenCount')
 if(count)count.textContent=(v+1)+'/'+imgs.length
}

for(const art of all('.has-screen .art')){
 let lastX=null,lastDir=0,accum=0,reversals=[],cooldownUntil=0
 let autoTimer=null,frameDragging=false,dragStartX=0,dragDx=0
 const wrap=art.querySelector('.screenWrap')
 const frame=art.querySelector('.screenFrame')
 const viewsCount=Number(wrap?.dataset.views||1)

 const stopAuto=()=>{clearInterval(autoTimer);autoTimer=null}
 const startAuto=()=>{
  stopAuto()
  if(viewsCount<=1)return
  autoTimer=setInterval(()=>{
   if(!art.classList.contains('preview-open')||art.classList.contains('demo-shaking')||frameDragging)return
   const cur=Number(art.dataset.viewIndex||0)
   setScreenView(art,cur+1)
  },1000)
 }

 const setOrigin=e=>{
  const r=art.getBoundingClientRect()
  art.style.setProperty('--mx',(((e.clientX-r.left)/r.width)*100).toFixed(1)+'%')
  art.style.setProperty('--my',(((e.clientY-r.top)/r.height)*100).toFixed(1)+'%')
 }

 const openPreview=e=>{
  if(e)setOrigin(e)
  if(!art.classList.contains('preview-open')){
   setScreenView(art,0)
   art.classList.add('preview-open')
   previewClosers.add(closePreview)
   startAuto()
  }else{
   const cur=Number(art.dataset.viewIndex||0)
   if(viewsCount>1){
    setScreenView(art,cur+1)
    startAuto()
   }else{
    closePreview()
   }
  }
 }

 const closePreview=()=>{
  previewClosers.delete(closePreview)
  stopAuto()
  art.classList.remove('preview-open')
  setScreenView(art,0)
 }


 // Drag-to-slide in a loop on multi-view previews
 if(frame&&viewsCount>1){
  frame.addEventListener('pointerdown',e=>{
   if(e.button!==0||!art.classList.contains('preview-open'))return
   e.stopPropagation()
   frameDragging=true
   dragStartX=e.clientX
   dragDx=0
   stopAuto()
   frame.classList.add('dragging')
   frame.setPointerCapture(e.pointerId)
  })
  frame.addEventListener('pointermove',e=>{
   if(!frameDragging)return
   e.stopPropagation()
   dragDx=e.clientX-dragStartX
   const activeImg=frame.querySelector('.screenImg.active')
   if(activeImg)activeImg.style.transform='translate3d('+(dragDx*.48).toFixed(1)+'px,0,0)'
  })
  const endFrameDrag=e=>{
   if(!frameDragging)return
   e.stopPropagation()
   frameDragging=false
   frame.classList.remove('dragging')
   if(frame.hasPointerCapture(e.pointerId))frame.releasePointerCapture(e.pointerId)
   const cur=Number(art.dataset.viewIndex||0)
   if(dragDx<-34)setScreenView(art,cur+1)
   else if(dragDx>34)setScreenView(art,cur-1)
   else setScreenView(art,cur)
   lastX=null;lastDir=0;accum=0;reversals=[]
   startAuto()
  }
  frame.addEventListener('pointerup',endFrameDrag)
  frame.addEventListener('pointercancel',endFrameDrag)
 }

 art.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||frameDragging)return
  const now=performance.now()
  if(lastX===null){lastX=e.clientX;return}
  const dx=e.clientX-lastX
  lastX=e.clientX
  if(Math.abs(dx)<2)return
  const dir=dx>0?1:-1
  if(dir===lastDir){
   accum+=Math.abs(dx)
  }else{
   if(accum>=14&&lastDir!==0){
    reversals=reversals.filter(t=>now-t<520)
    reversals.push(now)
    if(reversals.length>=3&&now>=cooldownUntil){
     reversals=[]
     cooldownUntil=now+680
     openPreview(e)
    }
   }
   lastDir=dir
   accum=Math.abs(dx)
  }
 })

 art.addEventListener('pointerleave',e=>{
  if(e.pointerType==='touch')return
  lastX=null;lastDir=0;accum=0;reversals=[]
  if(!art.classList.contains('demo-shaking')&&!frameDragging){
   closePreview()
  }
 })

 // Dot buttons for multi-view switching + touch tap to open/cycle
 art.addEventListener('click',e=>{
  const dot=e.target.closest('.s-dot')
  if(dot){
   e.stopPropagation()
   setScreenView(art,Number(dot.dataset.view))
   startAuto()
   return
  }
  if(e.pointerType==='touch'||matchMedia('(hover: none),(pointer: coarse)').matches){
   e.stopPropagation()
   openPreview(e)
  }
 })
}

// Close any open mobile/touch preview when tapping outside .art or scrolling
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.has-screen .art.preview-open'))closeAllPreviews()
},{passive:true})
addEventListener('scroll',closeAllPreviews,{passive:true})

// Scroll choreography: Hero lens rises in front of RANDY, sections vary transitions with zero hard cuts
const animatedParts=sections.map(s=>s.matches('section.single')?
 [...s.querySelectorAll('.art,.copy')]:[])
let active=-1,queued=false
let stageHeight=0,bounds=[],stops=[],nearby=new Set()
// Only resize and motion preferences affect the fixed section geometry.
function measure(){
 const y=scrollY
 stageHeight=sections[0].firstElementChild.offsetHeight||innerHeight
 bounds=sections.map(section=>{
  const rect=section.getBoundingClientRect()
  return {start:rect.top+y,end:rect.bottom+y,height:rect.height}
 })
 stops=bounds.map(b=>Math.round(b.start))
 if(!motion.matches)stops.splice(1,0,Math.round((bounds[0].height-stageHeight)*.58))
 draw()
}
function draw(){
 queued=false
 const height=stageHeight,y=scrollY
 let current=Math.max(0,active)
 while(current>0&&bounds[current].start>y+height*.5)current--
 while(current+1<bounds.length&&bounds[current+1].start<=y+height*.5)current++
 if(current!==active){
  const next=new Set(sections.slice(Math.max(0,current-1),current+2))
  for(const section of nearby){
   if(!next.has(section))section.classList.remove('nearby','in-view')
  }
  for(const section of next){
   if(!nearby.has(section))section.classList.add('nearby')
  }
  nearby=next
 }
 for(let i=Math.max(0,current-1);i<=Math.min(current+1,sections.length-1);i++){
  const rect=bounds[i],top=rect.start-y,bottom=rect.end-y
  const s=sections[i]
  if(top>height*1.3||bottom<-.3*height){
   s.classList.remove('in-view')
   continue
  }
  if(i===0){
   if(motion.matches){
    s.style.setProperty('--hero',1)
    s.style.setProperty('--hero-exit',0)
    s.firstElementChild.style.opacity='1'
   }else{
    const travel=Math.max(1,rect.height-height)
    const raw=clamp(-top/travel,0,1)
    const p1=clamp(raw/.58,0,1)
    const hero=1-Math.pow(1-p1,3)
    const heroExit=clamp((raw-.58)/.42,0,1)
    s.style.setProperty('--hero',hero.toFixed(4))
    s.style.setProperty('--hero-exit',heroExit.toFixed(4))
    s.firstElementChild.style.opacity=Math.max(0,1-Math.pow(heroExit,1.5)).toFixed(4)
   }
   s.classList.toggle('in-view',top>-rect.height*.85)
   continue
  }
  const exit=clamp(1-bottom/height,0,1)
  const enter=clamp(top/height,0,1)
  const t=motion.matches?0:exit-enter
  const abs=Math.abs(t)
  const fade=motion.matches?1:Math.max(0,1-Math.pow(Math.min(1,abs*1.42),1.45))
  // Limit style invalidation to the moving layers, not every caption word.
  s.classList.toggle('in-view',abs<.48)
  if(rect.lastT===t)continue
  rect.lastT=t
  s.firstElementChild.style.opacity=fade.toFixed(4)
  if(s.matches('.cover,.arch')){
   s.style.setProperty('--shift',Math.round(t*height*.16)+'px')
   s.style.setProperty('--zoom',(1+t*.1).toFixed(4))
  }else{
   for(const part of animatedParts[i]){
    part.style.setProperty('--t',t.toFixed(4))
    part.style.setProperty('--abs',abs.toFixed(4))
   }
  }
 }
 if(current===active)return
 active=current
 window.refreshLevels?.()
 const activeGroup=sections[active].dataset.group
 ticks.forEach((a,i)=>{
  if(i===active)a.setAttribute('aria-current','step')
  else a.removeAttribute('aria-current')
  if(a.dataset.group===activeGroup&&a.classList.contains('chapter-start'))a.setAttribute('data-active-group','')
  else a.removeAttribute('data-active-group')
 })
 $('#progress').textContent=pad(active)+' / '+sections[active].dataset.label
 const last=active===sections.length-1
 $('#next').href='#'+sections[last?0:active+1].dataset.id
 $('#next').textContent=last?'↑':'↓'
 $('#next').ariaLabel=last?'Back to top':'Next project'
}
function update(){if(!queued){queued=true;requestAnimationFrame(draw)}}
addEventListener('scroll',update,{passive:true})
motion.addEventListener('change',measure)
new ResizeObserver(measure).observe(sections[0].firstElementChild)
measure()

// Touch uses CSS snap points. The desktop wheel keeps its discrete easing.
let snapAnim=0, isSnapping=false, wheelAccum=0, wheelResetTimer=0, snapLockUntil=0
let snapIndex=0
function getStops(){return stops}

function nearestStopIndex(stops){
 let best=0, bestDist=Infinity
 for(let i=0;i<stops.length;i++){
  const d=Math.abs(scrollY-stops[i])
  if(d<bestDist){bestDist=d;best=i}
 }
 return best
}

function animateScrollTo(targetY,duration=620,onDone){
 cancelAnimationFrame(snapAnim)
 const startY=scrollY
 const dist=targetY-startY
 if(Math.abs(dist)<1){window.scrollTo(0,targetY);onDone?.();return}
 const startT=performance.now()
 const step=now=>{
  const p=clamp((now-startT)/duration,0,1)
  const ease=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2
  window.scrollTo(0,startY+dist*ease)
  if(p<1)snapAnim=requestAnimationFrame(step)
  else{snapAnim=0;onDone?.()}
 }
 snapAnim=requestAnimationFrame(step)
}

function snapToStop(idx,duration=620){
 const stops=getStops()
 snapIndex=clamp(idx,0,stops.length-1)
 const target=stops[snapIndex]
 if(motion.matches||touchLayout.matches){
  window.scrollTo({top:target,behavior:behavior()})
  return
 }
 isSnapping=true
 animateScrollTo(target,duration,()=>{
  isSnapping=false
  snapLockUntil=performance.now()+260
 })
}

// Mouse Wheel: sensitive single-notch PC snap; locked strictly until arrival at next stop
addEventListener('wheel',e=>{
 if(motion.matches||$('dialog[open]')||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
 const dy=e.deltaMode===1?e.deltaY*36:e.deltaMode===2?e.deltaY*innerHeight:e.deltaY
 if(!dy)return
 e.preventDefault()

 const now=performance.now()
 if(isSnapping||now<snapLockUntil){wheelAccum=0;return}

 if(wheelAccum&&Math.sign(dy)!==Math.sign(wheelAccum))wheelAccum=0
 wheelAccum+=dy

 clearTimeout(wheelResetTimer)
 wheelResetTimer=setTimeout(()=>{wheelAccum=0},200)

 const THRESHOLD=40
 if(Math.abs(wheelAccum)>=THRESHOLD){
  const dir=wheelAccum>0?1:-1
  wheelAccum=0
  clearTimeout(wheelResetTimer)
  const stops=getStops()
  const cur=nearestStopIndex(stops)
  const next=clamp(cur+dir,0,stops.length-1)
  if(next!==cur)snapToStop(next,620)
 }
},{passive:false})

// Keep the original short-swipe threshold without intercepting native panning.
// One native smooth scroll on release also prevents a long fling skipping stops.
let swipe=null
addEventListener('touchstart',e=>{
 swipe=null
 if(!touchLayout.matches||motion.matches||e.touches.length!==1||
    e.target.closest('dialog,#C02 canvas,.ruler')||$('dialog[open]'))return
 const {clientX:x,clientY:y}=e.touches[0]
 swipe={x,y,time:e.timeStamp,index:nearestStopIndex(stops)}
},{passive:true})
addEventListener('touchcancel',()=>{swipe=null},{passive:true})
addEventListener('touchend',e=>{
 const start=swipe
 swipe=null
 if(!start||e.touches.length||!e.changedTouches.length)return
 const finger=e.changedTouches[0]
 const dy=start.y-finger.clientY
 if(Math.abs(dy)<9||Math.abs(dy)<Math.abs(start.x-finger.clientX))return
 const speed=Math.abs(dy)/Math.max(1,e.timeStamp-start.time)
 const advance=Math.abs(dy)>stageHeight*.18||speed>.45
 const index=clamp(start.index+(advance?Math.sign(dy):0),0,stops.length-1)
 window.scrollTo({top:stops[index],behavior:'smooth'})
},{passive:true})

// Draggable sidebar ruler: click a tick/icon to jump, or drag vertically to scrub scroll
const ruler=$('.ruler'), dragTip=$('.ruler-drag-tip')
if(ruler){
 let dragging=false,moved=false,startY=0,suppressClick=false
 const scrub=clientY=>{
  const r=ruler.getBoundingClientRect()
  const ratio=clamp((clientY-r.top)/Math.max(1,r.height),0,1)
  const maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight)
  window.scrollTo({top:ratio*maxScroll,behavior:'instant'})
  draw()
  if(dragTip){
   dragTip.style.top=clamp(clientY,r.top,r.bottom)+'px'
   dragTip.textContent=pad(active)+' / '+sections[active].dataset.label
  }
 }
 ruler.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  dragging=true;moved=false;startY=e.clientY
 })
 ruler.addEventListener('pointermove',e=>{
  if(!dragging)return
  if(!moved&&Math.abs(e.clientY-startY)>5){
   cancelAnimationFrame(snapAnim)
   isSnapping=false
   moved=true
   document.documentElement.classList.add('scrubbing')
   ruler.classList.add('dragging')
   try{ruler.setPointerCapture(e.pointerId)}catch{}
  }
  if(moved){
   e.preventDefault()
   scrub(e.clientY)
  }
 })
 const endDrag=e=>{
  if(!dragging)return
  dragging=false
  if(ruler.hasPointerCapture(e.pointerId))ruler.releasePointerCapture(e.pointerId)
  if(moved){
   ruler.classList.remove('dragging')
   const target=nearestStopIndex(stops)
   document.documentElement.classList.remove('scrubbing')
   if(e.pointerType==='touch')snapToStop(target,300)
   suppressClick=true
   setTimeout(()=>suppressClick=false,60)
  }
 }
 ruler.addEventListener('pointerup',endDrag)
 ruler.addEventListener('pointercancel',endDrag)
 ruler.addEventListener('click',e=>{
  if(suppressClick){e.preventDefault();e.stopPropagation()}
 },true)
}

// ArchViz Stills: hover-follow Clay/Color divider (returns to 50% after 1s on leave) + click opens gallery
function bindArchComparison(scope){
 for(const art of scope.querySelectorAll('.comparison .art')){
  let returnTimer=null,press=null,dragged=false
  art.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   dragged=false
   press={x:e.clientX,y:e.clientY}
   if(e.pointerType!=='mouse')art.setPointerCapture(e.pointerId)
  })
  const release=e=>{if(e.isPrimary)press=null}
  art.addEventListener('pointerup',release)
  art.addEventListener('pointercancel',release)
  art.style.setProperty('--split','50%')
  art.addEventListener('pointermove',e=>{
   if(!e.isPrimary)return
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)dragged=true
   if(e.pointerType==='touch'&&(!press||!dragged||Math.abs(e.clientY-press.y)>Math.abs(e.clientX-press.x)))return
   clearTimeout(returnTimer)
   art.classList.remove('returning')
   const r=art.getBoundingClientRect()
   const pct=clamp(((e.clientX-r.left)/Math.max(1,r.width))*100,2,98)
   art.style.setProperty('--split',pct.toFixed(2)+'%')
  })
  art.addEventListener('pointerleave',()=>{
   clearTimeout(returnTimer)
   returnTimer=setTimeout(()=>{
    art.classList.add('returning')
    art.style.setProperty('--split','50%')
   },1000)
  })
  art.addEventListener('click',e=>{
   if(dragged&&e.detail)return
   const article=art.closest('article')
   if(article)openGalleryForArticle(article)
  })
 }
}
bindArchComparison(document)

// Real WebGL 3D Glossy YouTube icon look-at mouse tracking on video projects
const staticVideoButton=matchMedia('(hover:none),(pointer:coarse),(max-aspect-ratio:1/1)')
function bindVideoYouTube(scope){
 for(const art of scope.querySelectorAll('.has-video .art')){
  const obj=art.querySelector('.yt3d-obj')
  if(!obj)continue
  art.addEventListener('pointerenter',()=>{
   if(staticVideoButton.matches)return
   art.classList.add('yt-active')
   window.yt3d?.attach(obj)
  })
  art.addEventListener('pointermove',e=>{
   if(staticVideoButton.matches)return
   const r=obj.getBoundingClientRect()
   const cx=r.left+r.width*.5
   const cy=r.top+r.height*.5
   const ar=art.getBoundingClientRect()
   const nx=clamp((e.clientX-cx)/(ar.width*.45),-1,1)
   const ny=clamp((e.clientY-cy)/(ar.height*.45),-1,1)
   window.yt3d?.aim(nx,ny)
  })
  art.addEventListener('pointerleave',()=>{
   art.classList.remove('yt-active')
   window.yt3d?.detach(obj)
  })
 }
}
bindVideoYouTube(document)

// True seamless infinite loop for ArchViz Stills & Tours (.rail)
const rails=all('.rail')
const railControllers=new Map()

function setupInfiniteRail(r){
 const originals=[...r.children]
 const n=originals.length
 if(n<2)return
 const firstClone=originals[0].cloneNode(true)
 const lastClone=originals[n-1].cloneNode(true)
 for(const cl of [firstClone,lastClone]){
  cl.removeAttribute('id')
  cl.setAttribute('aria-hidden','true')
  cl.dataset.clone='1'
 }
 r.insertBefore(lastClone,originals[0])
 r.appendChild(firstClone)
 bindArchComparison(firstClone)
 bindArchComparison(lastClone)
 bindVideoYouTube(firstClone)
 bindVideoYouTube(lastClone)

 const nav=r.nextElementSibling
 const prevBtn=nav?.querySelector('.rail-arrow.prev')
 const nextBtn=nav?.querySelector('.rail-arrow.next')
 let wrapTimer=null

 const domIndex=()=>Math.round(r.scrollLeft/Math.max(1,r.clientWidth))
 const realIndex=(di=domIndex())=>((di-1)%n+n)%n

 const updateUI=()=>{
  const ri=realIndex()
  originals.forEach((art,idx)=>art.classList.toggle('slide-active',idx===ri))
  firstClone.classList.toggle('slide-active',ri===0)
  lastClone.classList.toggle('slide-active',ri===n-1)
 }

 const maybeWrap=()=>{
  const w=r.clientWidth
  if(!w)return
  const di=domIndex()
  if(di===0){
   r.style.scrollSnapType='none'
   r.scrollLeft=n*w
   requestAnimationFrame(()=>r.style.scrollSnapType='')
  }else if(di===n+1){
   r.style.scrollSnapType='none'
   r.scrollLeft=w
   requestAnimationFrame(()=>r.style.scrollSnapType='')
  }
  updateUI()
 }

 const goToReal=(ri,smooth=true)=>{
  const w=r.clientWidth
  const target=((ri%n)+n)%n
  r.scrollTo({left:(target+1)*w,behavior:smooth?behavior():'instant'})
  updateUI()
 }

 const step=delta=>{
  const w=r.clientWidth
  const di=domIndex()
  let target=di+delta
  if(target<0)target=0
  if(target>n+1)target=n+1
  r.scrollTo({left:target*w,behavior:behavior()})
 }

 if(prevBtn)prevBtn.onclick=()=>step(-1)
 if(nextBtn)nextBtn.onclick=()=>step(1)

 r.addEventListener('scroll',()=>{
  updateUI()
  clearTimeout(wrapTimer)
  wrapTimer=setTimeout(maybeWrap,110)
 },{passive:true})
 r.addEventListener('scrollend',maybeWrap)

 requestAnimationFrame(()=>{
  r.scrollLeft=r.clientWidth
  updateUI()
 })

 railControllers.set(r,{originals,goToReal,step,realIndex})
}
rails.forEach(setupInfiniteRail)
let railWidth=innerWidth
addEventListener('resize',()=>{
 // Browser toolbar changes resize the visual viewport without changing rail width.
 if(innerWidth===railWidth)return
 railWidth=innerWidth
 rails.forEach(r=>{
  const c=railControllers.get(r)
  if(c)c.goToReal(c.realIndex(),false)
 })
 update()
})

// Smooth animated dialog open/close helpers (also reparents custom cursor into top-layer dialog)
const customCursor=$('#custom-cursor')
function openDialog(d){
 if(d.open)return
 d.classList.remove('closing')
 d.showModal()
 if(customCursor)d.appendChild(customCursor)
 requestAnimationFrame(()=>requestAnimationFrame(()=>d.classList.add('shown')))
}
function closeDialog(d){
 if(!d.open||d.classList.contains('closing'))return
 d.classList.remove('shown')
 d.classList.add('closing')
 const done=()=>{
  d.classList.remove('closing')
  if(customCursor&&customCursor.parentElement===d)document.body.appendChild(customCursor)
  if(d.open)d.close()
 }
 setTimeout(done,340)
}

const index=$('#index'),viewer=$('#viewer'),study=$('#study')
$('#menu').onclick=()=>{
 const group=sections[active].dataset.group
 const cover=sections.find(s=>s.classList.contains('cover')&&s.dataset.group===(group==='B'?'A':group))
 all('#index details').forEach(el=>el.open=el.dataset.chapter===(cover?.id||'software'))
 openDialog(index)
 index.scrollTop=0
}
for(const d of all('dialog')){
 d.querySelector('.close').onclick=()=>closeDialog(d)
 d.onclick=e=>{if(e.target===d)closeDialog(d)}
 d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d)})
}
const profile=$('#profile')
$('#portrait').onclick=()=>openDialog(profile)
// Read the original alpha channel only when the enlarged portrait is tapped.
profile.querySelector('.progressive').onclick=e=>{
 const portraitImage=e.currentTarget.lastElementChild
 if(!portraitImage.naturalWidth)return
 const box=portraitImage.getBoundingClientRect()
 const x=Math.floor((e.clientX-box.left)*portraitImage.naturalWidth/box.width)
 const y=Math.floor((e.clientY-box.top)*portraitImage.naturalHeight/box.height)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1
 const ctx=canvas.getContext('2d')
 ctx.drawImage(portraitImage,-x,-y)
 if(ctx.getImageData(0,0,1,1).data[3]<16)closeDialog(profile)
}
$('.research').onclick=()=>openDialog(study)

function jump(hash,smooth){
 const p=document.getElementById(hash.slice(1))
 if(!p)return
 const rail=p.closest('.rail')
 if(rail){
  const c=railControllers.get(rail)
  if(c)c.goToReal(c.originals.indexOf(p),false)
 }
 window.scrollTo({top:p.closest('section').offsetTop,behavior:smooth?behavior():'instant'})
}
for(const a of all('a[href^="#"]'))a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 a.blur()
 if(index.open)closeDialog(index)
 if(location.hash!==a.hash)history.pushState(null,'',a.hash)
 jump(a.hash,true)
}
addEventListener('popstate',()=>jump(location.hash||'#start',false))
if(location.hash&&!isReload)jump(location.hash,false)
else window.scrollTo(0,0)

// Physics-driven Gallery Carousel (#viewer) with clickable dots, drag + momentum, tap outside image to close
const vStage=$('.viewer-stage'), vTrack=$('.viewer-track'), vDots=$('.viewer-dots')
const slides=all('.viewer-slide')
let photo=0,project=null,total=0
let trackX=0,animFrame=0,isDragging=false,dragMoved=false,startX=0,lastX=0,lastT=0,velX=0

const photoKey=n=>'photos/'+project.id+'-'+(((n%total)+total)%total+1)
const photoAlt=n=>project.querySelector('h2').textContent+' View '+(((n%total)+total)%total+1)

function buildViewerDots(){
 if(!vDots)return
 vDots.innerHTML=Array.from({length:total},(_,i)=>'<button type="button" class="v-dot'+(i===photo?' active':'')+'" data-idx="'+i+'" aria-label="View '+(i+1)+' of '+total+'"></button>').join('')
}

function syncViewerSlides(){
 // Move the decoded frame along with its photo when the track recenters.
 const frames=new Map(slides.map(slide=>slide.firstElementChild).filter(Boolean).map(el=>[el.dataset.key,el]))
 // Start the visible photo before the two neighbors.
 for(const i of [1,2,0]){
  const slide=slides[i],n=photo+i-1,key=photoKey(n)
  const frame=frames.get(key)||galleryFrame(key,photoAlt(n))
  if(slide.firstElementChild!==frame)slide.replaceChildren(frame)
 }
 prioritizeGallery(slides)
 window.refreshLevels?.()
 if(vDots){
  const dots=[...vDots.children]
  dots.forEach((d,i)=>d.classList.toggle('active',i===photo))
  dots[photo]?.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})
 }
}
function setTrack(x){
 trackX=x
 vTrack.style.transform='translate3d('+x.toFixed(2)+'px,0,0)'
}
function animateTrackTo(targetX,initialVel,bounce,onDone){
 cancelAnimationFrame(animFrame)
 let x=trackX, v=initialVel
 const tick=()=>{
  if(bounce){
   const force=(targetX-x)*0.14
   v=(v+force)*0.76
   x+=v
   if(Math.abs(targetX-x)<0.6&&Math.abs(v)<0.4){
    setTrack(targetX)
    onDone?.()
    return
   }
  }else{
   const dist=targetX-x
   const step=dist*0.22+v*0.35
   v*=0.72
   if(Math.sign(step)===Math.sign(dist)&&Math.abs(step)>Math.abs(dist))x=targetX
   else x+=step
   if(Math.abs(targetX-x)<0.8){
    setTrack(targetX)
    onDone?.()
    return
   }
  }
  setTrack(x)
  animFrame=requestAnimationFrame(tick)
 }
 animFrame=requestAnimationFrame(tick)
}
function slideGallery(delta,initialVel=0){
 if(!project||!total)return
 const w=vStage.clientWidth||innerWidth
 const target=delta>0?-w:delta<0?w:0
 animateTrackTo(target,initialVel,delta===0,()=>{
  if(delta!==0){
   photo=((photo+delta)%total+total)%total
   syncViewerSlides()
  }
  setTrack(0)
 })
}

function openGalleryForArticle(article){
 const btn=article.querySelector('.gallery')
 const cnt=Number(article.dataset.count||btn?.dataset.count||0)
 if(!cnt)return
 const realId=article.id||all('.rail article[id]').find(a=>a.querySelector('h2')?.textContent===article.querySelector('h2')?.textContent)?.id
 if(!realId)return
 project=document.getElementById(realId)||article
 total=cnt
 photo=0
 cancelAnimationFrame(animFrame)
 setTrack(0)
 buildViewerDots()
 syncViewerSlides()
 openDialog(viewer)
}

document.addEventListener('click',e=>{
 const b=e.target.closest('.gallery')
 if(!b)return
 const art=b.closest('article')
 if(art)openGalleryForArticle(art)
})

if(vDots){
 vDots.addEventListener('click',e=>{
  const d=e.target.closest('.v-dot')
  if(!d)return
  e.stopPropagation()
  const idx=Number(d.dataset.idx)
  if(idx===photo)return
  photo=idx
  cancelAnimationFrame(animFrame)
  setTrack(0)
  syncViewerSlides()
 })
}

if(vStage){
 vStage.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  cancelAnimationFrame(animFrame)
  isDragging=true; dragMoved=false
  startX=lastX=e.clientX
  lastT=performance.now()
  velX=0
  vStage.classList.add('dragging')
  vStage.setPointerCapture(e.pointerId)
 })
 vStage.addEventListener('pointermove',e=>{
  if(!isDragging)return
  if(Math.abs(e.clientX-startX)>8)dragMoved=true
  const now=performance.now()
  const dt=Math.max(1,now-lastT)
  const instVel=(e.clientX-lastX)/dt*16.67
  velX=velX*.55+instVel*.45
  lastX=e.clientX
  lastT=now
  setTrack(e.clientX-startX)
 })
 const releaseGallery=e=>{
  if(!isDragging)return
  isDragging=false
  vStage.classList.remove('dragging')
  if(vStage.hasPointerCapture(e.pointerId))vStage.releasePointerCapture(e.pointerId)
  if(!dragMoved){
   // Tap/click outside the actual image closes the gallery cleanly
   if(!e.target.closest('.viewer-slide img')){
    closeDialog(viewer)
    return
   }
  }
  const w=vStage.clientWidth||innerWidth
  const projected=trackX+velX*11
  if(projected<-w*.2)slideGallery(1,velX)
  else if(projected>w*.2)slideGallery(-1,velX)
  else slideGallery(0,velX)
 }
 vStage.addEventListener('pointerup',releaseGallery)
 vStage.addEventListener('pointercancel',releaseGallery)
}

addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||e.target.isContentEditable||e.target.matches('input,textarea,select'))return
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  if($('dialog[open]'))return
  e.preventDefault()
  if(e.repeat)return
  const from=isSnapping?snapIndex:nearestStopIndex(getStops())
  snapToStop(from+(e.key==='ArrowDown'?1:-1),480)
  return
 }
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 const delta=e.key==='ArrowLeft'?-1:1
 const r=sections[active].querySelector('.rail')
 if(viewer.open)slideGallery(delta,delta>0?-18:18)
 else if(r&&!$('dialog[open]')){
  const c=railControllers.get(r)
  if(c)c.step(delta)
 }else return
 e.preventDefault()
})

const loader=new IntersectionObserver(entries=>{
 if(!entries.some(e=>e.isIntersecting))return
 loader.disconnect()
 const script=document.createElement('script')
 script.src='globe.js?v=78696eb0700c4a8e'
 document.head.append(script)
},{rootMargin:'400px'})
loader.observe($('#C02'))

// Custom Desktop Cursor Controller (Normal, Click Pointer, Animated Horizontal/Vertical Drag)
if(customCursor&&matchMedia('(hover: hover) and (pointer: fine)').matches){
 document.documentElement.classList.add('has-custom-cursor')
 let cx=-100,cy=-100,curMode='default'
 const resolveMode=target=>{
  if(!target||!(target instanceof Element))return 'default'
  if(target.closest('#C02 canvas, .viewer-slide img, .has-screen .art.preview-open .screenWrap:not([data-views="1"]) .screenFrame'))return 'drag'
  if(target.closest('.ruler'))return 'vdrag'
  if(target.closest('a, button, summary, .yt3d-obj, .comparison .art, .s-dot, .v-dot'))return 'pointer'
  return 'default'
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return
  cx=e.clientX; cy=e.clientY
  customCursor.style.transform='translate3d('+cx+'px,'+cy+'px,0)'
  customCursor.classList.add('visible')
  const mode=resolveMode(e.target)
  if(mode!==curMode){curMode=mode;customCursor.dataset.mode=mode}
 },{passive:true,capture:true})
 addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return
  customCursor.dataset.down='1'
 },{capture:true})
 addEventListener('pointerup',()=>{customCursor.dataset.down='0'},{capture:true})
 addEventListener('pointercancel',()=>{customCursor.dataset.down='0'},{capture:true})
 document.addEventListener('mouseleave',()=>{customCursor.classList.remove('visible')})
}
