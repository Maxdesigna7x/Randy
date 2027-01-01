import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
try{
 const p=await b.newPage()
 const errors=[],seen=[],aborted=[]
 p.on('pageerror',e=>errors.push(e.message))
 const path=r=>new URL(r.url()).pathname.replace('/webp/','')
 p.on('request',r=>{if(path(r).endsWith('.webp'))seen.push(path(r))})
 p.on('requestfailed',r=>aborted.push(path(r)))
 await p.route('**/*.webp*',async route=>{
  if(path(route.request()).startsWith('photos/'))await new Promise(resolve=>setTimeout(resolve,150))
  await route.continue()
 })
 await p.goto('http://127.0.0.1:4331/webp/')
 await p.waitForRequest(r=>path(r)==='images/E03.webp',{timeout:7000})
 console.log('Idle',seen.slice(0,7))
 assert.deepEqual(seen.slice(0,3),['images/Randy.webp','images/P00.webp','images/01-software.webp'])
 assert(!seen.some(x=>x.startsWith('photos/')))
 await p.evaluate(()=>{jump('#A01',false);document.querySelector('#A01 .gallery').click()})
 await p.waitForRequest(r=>path(r)==='photos/A01-4.webp',{timeout:5000})
 await p.locator('.v-dot').nth(19).click()
 await p.waitForSelector('.curr [data-key="photos/A01-20"][data-level="2"]',{timeout:4000})
 await p.keyboard.press('Escape')
 await p.waitForSelector('#viewer',{state:'hidden'})
 const rest=seen.length
 await p.waitForFunction(()=>[...document.querySelectorAll('main .progressive')].every(f=>f.dataset.level==='2'),null,{timeout:18000})
 assert(!seen.slice(rest).some(x=>x.startsWith('photos/')))
 assert(aborted.some(x=>x.startsWith('photos/')))
 console.log('Loaded main page, canceled',aborted,'gallery requests',seen.filter(x=>x.startsWith('photos/')))
 assert.deepEqual(errors,[])
}finally{await b.close()}
