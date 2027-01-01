import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
const url='http://127.0.0.1:4331/webp/'
try{
 for(const width of [1360,390]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390,isMobile:width===390})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  let release
  const gate=new Promise(r=>release=r)
  await page.route(width===390?'**/DM.woff2':'**/Randy.webp*',async route=>{await gate;await route.continue()})
  await page.route('**/P00.webp*',route=>route.abort())
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).visibility),'hidden')
  const cdp=await page.context().newCDPSession(page)
  const shot=await cdp.send('Page.captureScreenshot',{format:'png'})
  execFileSync('python3',['-c','import sys; from PIL import Image; assert Image.open(sys.stdin.buffer).convert("RGB").getbbox() is None'],{input:Buffer.from(shot.data,'base64')})
  release()
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='entering')
  const layers=await page.evaluate(()=>[...document.getAnimations()].filter(a=>a.animationName==='hero-entry').map(a=>[a.effect.target.tagName,a.startTime]))
  assert(layers.length>=10)
  assert(new Set(layers.map(a=>a[1])).size===1)
  await page.waitForFunction(()=>!document.documentElement.dataset.intro)
  assert.equal(await page.evaluate(()=>document.querySelector('#portrait img').naturalWidth>0&&document.fonts.check('100 48px DM')),true)
  await page.unrouteAll()
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='entering')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!document.documentElement.dataset.intro)
  assert.deepEqual(errors,[])
  console.log(width,layers.length,'simultaneous animations, reload and reduced motion passed')
  await page.close()
 }
}finally{await browser.close()}
