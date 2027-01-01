import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
try{
const page=await browser.newPage()
page.on('pageerror',e=>console.error(e))
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.error(m.text())})
await page.goto(process.argv[2]||'http://127.0.0.1:4331/')
await page.evaluate(()=>document.fonts.ready)
assert(await page.evaluate(()=>document.fonts.check("16px DM")))
const snap=async id=>{
 await page.evaluate(id=>jump('#'+id,false),id)
 await page.waitForTimeout(id==='C02'?1000:180)
 await page.screenshot({path:'qa/'+id+'-'+page.viewportSize().width+'.jpg',quality:92})
}
for(const [width,height] of [[1440,810],[390,844],[768,1024],[320,568],[844,390]]){
 await page.setViewportSize({width,height})
 if([1440,390].includes(width))for(const id of ['start','E07','D01','A01','B01','C02','E03','C05'])await snap(id)
 console.log(width,await page.evaluate(()=>[...document.querySelectorAll('article')].map(a=>{
 const rect=s=>a.querySelector(s).getBoundingClientRect(),stage=a.getBoundingClientRect()
 const h=rect('h2'),x=h.left-stage.left,b=rect('.actions').bottom-stage.top
 const gaps=[x+a.querySelector('h2').scrollWidth-innerWidth*.97,b-innerHeight*(a.closest('.arch')?.83:.93)]
 if(gaps.some(v=>v>1))return [a.id,...gaps.map(Math.round)]
 }).filter(Boolean)))
}
await page.setViewportSize({width:1280,height:800})
await page.emulateMedia({reducedMotion:'reduce'})
await page.click('#menu')
await page.locator('summary').nth(2).click()
await page.click('#index a[href="#A06"]')
await page.waitForTimeout(180)
assert.equal(await page.locator('.counter').first().innerText(),'06 / 08')
await page.click('#A06 .gallery')
await page.keyboard.press('ArrowRight')
await page.locator('#viewer img').evaluate(i=>i.decode())
await page.keyboard.press('Escape')
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(120)
assert.equal(await page.locator('.counter').first().innerText(),'07 / 08')
assert.equal(await page.locator('.work').count(),33)
assert.equal(await page.locator('.divide').count(),8)
await page.locator('#A07 input').focus()
await page.keyboard.press('End')
assert.equal(await page.locator('#A07 .art').evaluate(el=>el.style.getPropertyValue('--split')),'100%')
assert.equal(await page.locator('.planetToggle').innerText(),'Play rotation')
for(const p of JSON.parse(readFileSync('src/inventory.json')))for(let i=1;i<=p.count;i++)assert(existsSync('dist/photos/'+p.id+'-'+i+'.webp'))
console.log('Passed')
}finally{await browser.close()}
