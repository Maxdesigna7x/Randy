import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
async function run(){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3})
 const errors=[],requests=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('request',r=>requests.push(r.url()))
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
 await cdp.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
 await page.goto(process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'http://127.0.0.1:4331/')
 await page.waitForSelector('.heroArt [data-level="2"]')
 const stops=await page.evaluate(()=>getStops())
 assert.equal(stops.length,29)
 const touch=(type,y,x=150)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x,y}]:[]})
 const swipe=async(distance,index)=>{
  const from=distance>0?700:140
  await touch('touchStart',from)
  for(let i=1;i<=12;i++){
   await touch('touchMove',from-distance*i/12)
   await page.waitForTimeout(12)
  }
  await touch('touchEnd')
  await page.waitForFunction(y=>Math.abs(scrollY-y)<1.1,stops[index],{timeout:2200})
  await page.waitForTimeout(100)
  const y=await page.evaluate(()=>scrollY)
  assert(Math.abs(y-stops[index])<1.1,'stop '+index+' landed at '+y)
 }
 if(!process.argv.includes('--benchmark')){
  assert(!requests.some(url=>url.includes('-mask.webp')||url.includes('youtube-3d.png')))
 }
 const before=await metrics()
 for(const [i,d] of [480,470,500,260].entries())await swipe(d,i+1)
 const after=await metrics()
 console.log('Four swipes',Object.fromEntries(['ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount'].map(k=>[k,after[k]-before[k]])))
 if(process.argv.includes('--benchmark'))return
 await swipe(-460,3)
 await swipe(60,3)
 await page.tap('#E01 .art')
 await page.waitForSelector('#E01 .preview-open')
 await swipe(425,4)
 assert.equal(await page.locator('.preview-open').count(),0)
 const jumpTo=id=>page.evaluate(id=>jump('#'+id,false),id)
 await jumpTo('A01')
 await page.waitForSelector('#A01 .object[data-level="2"]')
 await page.tap('#A01 .gallery')
 await page.waitForSelector('.curr [data-level="2"]')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#viewer',{state:'hidden'})
 await jumpTo('C05')
 await page.waitForSelector('#C05 .object[data-level="2"]')
 await page.setViewportSize({width:844,height:390})
 await page.waitForFunction(()=>Math.abs(scrollY-document.querySelector('#C05').closest('section').offsetTop)<=1)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForFunction(()=>getStops().length===28)
 assert.deepEqual(errors,[])
 console.log('Touch navigation, previews, gallery, rotation and reduced motion passed')
}
try{await run()}finally{await browser.close()}
