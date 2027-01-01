import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
try{
 for(const mode of ['webp','progressive','progressive','webp']){
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  const photos=[]
  p.on('request',r=>{if(r.url().includes('/photos/'))photos.push(new URL(r.url()).pathname)})
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:50,downloadThroughput:6250000,uploadThroughput:1250000})
  await p.goto('http://127.0.0.1:4331/?gallery='+mode+'#A01')
  await p.waitForSelector('#A01 .object[data-level="2"]',{timeout:5000})
  assert.equal(photos.length,0)
  const timing=await p.evaluate(async()=>{
   const t=performance.now()
   document.querySelector('#A01 .gallery').click()
   const frame=document.querySelector('.curr .progressive')
   while(frame.dataset.level!=='2'){
    if(performance.now()-t>5000)throw Error('Gallery failed to load')
    await new Promise(requestAnimationFrame)
   }
   return Math.round(performance.now()-t)
  })
  await p.waitForTimeout(400)
  console.log(mode,timing,'ms to full resolution,',photos.length,'requests on open')
  if(mode==='webp')assert.deepEqual(photos.sort(),['/photos/A01-1.webp','/photos/A01-2.webp','/photos/A01-48.webp'])
  await p.keyboard.press('ArrowRight')
  await p.waitForSelector('.curr [data-key="photos/A01-2"][data-level="2"]',{timeout:4000})
  await p.locator('.v-dot').nth(9).click()
  await p.waitForSelector('.curr [data-key="photos/A01-10"][data-level="2"]',{timeout:4000})
  if(mode==='webp')assert(photos.every(path=>/^\/photos\/A01-\d+\.webp$/.test(path)))
  await p.close()
 }
}finally{await browser.close()}
