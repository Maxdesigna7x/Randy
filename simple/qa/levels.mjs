import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
try{
for(const width of [1366,390]){
 const p=await browser.newPage({viewport:{width,height:820}})
 const errors=[],requests=[]
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 p.on('request',r=>requests.push(r.url()))
 await p.route('**/*.avif*',async route=>{
  if(route.request().url().includes('D01-1440'))return route.abort()
  const url=route.request().url()
  // Force both completion orders. The lens gets medium first and E05 gets high first.
  const delay=url.includes('E05-520')||url.includes('P00-1440')?500:80
  await new Promise(resolve=>setTimeout(resolve,delay))
  await route.continue()
 })
 await p.goto(process.argv[2]||'http://127.0.0.1:4331/',{waitUntil:'domcontentloaded'})
 const level=async (selector,value)=>p.waitForSelector(selector+'[data-level="'+value+'"]',{timeout:4500})
 const hero='.heroArt .progressive'
 const rect=()=>p.locator(hero).evaluate(el=>[el.offsetWidth,el.offsetHeight])
 await p.evaluate(()=>{
  const el=document.querySelector('.heroArt .progressive')
  window.samples=[]
  function sample(){
   const layers=[...el.children]
   window.samples.push([layers.length,layers.reduce((sum,img)=>sum+(img.naturalWidth?Number(getComputedStyle(img).opacity):0),0)])
   if(el.dataset.level!=='2'||layers.length>1)requestAnimationFrame(sample)
  }
  sample()
 })
 const start=await rect()
 console.log(width,start)
 assert(start[0]>0 && start[0]===start[1])
 await level(hero,1)
 assert.deepEqual(await rect(),start)
 await level(hero,2)
 assert.deepEqual(await rect(),start)
 assert(!requests.some(url=>url.includes('/photos/')))
 await p.waitForTimeout(300)
 const samples=await p.evaluate(()=>window.samples)
 assert(samples.every(([n])=>n===1))
 assert(samples.every(([,opacity])=>Math.abs(1-opacity)<0.02))
 console.log('Stable opacity across',samples.length,'frames')
 const jumpTo=id=>p.evaluate(id=>jump('#'+id,false),id)
 await jumpTo('E05')
 await level('#E05 .object',2)
 assert(!requests.some(url=>url.includes('/photos/')))
 await p.waitForTimeout(550)
 assert.equal(await p.locator('#E05 .object').getAttribute('data-level'),'2')
 await jumpTo('D01')
 await level('#D01 .object',1)
 await p.waitForTimeout(650)
 assert(await p.locator('#D01 .object img').evaluate(el=>el.naturalWidth===520))
 await jumpTo('E01')
 await level('#E01 .object',2)
 await p.evaluate(()=>document.querySelector('#E01 .art').classList.add('preview-open'))
 await level('#E01 .screenImg.active',2)
 const screen=await p.locator('#E01 .screenImg.active').boundingBox()
 assert(screen.width>100&&screen.height>50)
 await jumpTo('A01')
 await level('#A01 .object',2)
 await level('#A01 .clay .object',2)
 await p.locator('#A01 .gallery').click({timeout:3000})
 await level('.curr .progressive',2)
 console.log(await p.locator('.curr .progressive').boundingBox())
 await p.keyboard.press('ArrowRight')
 await p.waitForSelector('.curr [data-key="photos/A01-2"][data-level="2"]',{timeout:4500})
 assert.equal(errors.length,0)
 await p.close()
}
}finally{await browser.close()}
