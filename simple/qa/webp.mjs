import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1360,height:910}})
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Network.enable')
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:400,downloadThroughput:50000,uploadThroughput:50000,connectionType:'cellular3g'})
 const requests=[],errors=[]
 page.on('request',r=>requests.push(new URL(r.url()).pathname))
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:4331/webp/',{waitUntil:'domcontentloaded'})
 assert.equal(await page.locator('img[src^="data:image/webp"]').count(),0)
 await page.evaluate(()=>{window.startTest=performance.now();jump('#ai',false)})
 await page.waitForSelector('#ai [data-level="2"]',{timeout:45000})
 console.log(await page.evaluate(()=>[Math.round(performance.now()-startTest),document.querySelector('#ai img').naturalWidth]))
 assert.deepEqual(requests.filter(r=>r.includes('03-ai')),['/webp/images/03-ai.webp'])
 assert(!requests.some(r=>r.includes('/photos/')))
 await page.evaluate(()=>{jump('#A01',false);document.querySelector('#A01 .gallery').click()})
 await page.waitForSelector('.curr [data-level="2"]',{timeout:45000})
 assert(requests.includes('/webp/photos/A01-1.webp'))
 assert(!requests.some(r=>/\.avif|\.png|\/levels\/|-(96|520)\./.test(r)))
 assert.deepEqual(errors,[])
 console.log('Single WebP and gallery checks passed')
}finally{await browser.close()}
