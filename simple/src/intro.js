// Inlined in the WebP document head. Hide before parsing any visible markup.
;(()=>{
 const root=document.documentElement
 const reload=performance.getEntriesByType('navigation')[0]?.type==='reload'
 if(location.hash&&location.hash!=='#start'&&!reload)return
 root.dataset.intro='waiting'
 function reveal(){
  if(root.dataset.intro!=='waiting')return
  clearTimeout(fallback)
  if(scrollY>1||matchMedia('(prefers-reduced-motion: reduce)').matches){
   delete root.dataset.intro
   return
  }
  root.dataset.intro='entering'
  // Let the normal scroll and hover styles take over after a single entrance.
  const title=document.querySelector('.wordmark h1')
  const finish=()=>{delete root.dataset.intro}
  if(title)title.addEventListener('animationend',finish,{once:true})
  setTimeout(finish,1400)
 }
 // A stalled request must not trap the visitor behind a black page.
 const fallback=setTimeout(reveal,15000)
 const font=document.fonts.load('100 48px DM','RANDY').catch(()=>null)
 document.addEventListener('DOMContentLoaded',()=>{
  const portrait=document.querySelector('#portrait img')
  Promise.allSettled([font,portrait.decode()]).then(reveal)
 },{once:true})
})()
