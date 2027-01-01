import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
const b=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox']})
try{
 const p=await b.newPage({viewport:{width:1360,height:910}})
 const c=await p.context().newCDPSession(p)
 await c.send('Network.enable')
 await c.send('Network.setCacheDisabled',{cacheDisabled:true})
 await c.send('Network.emulateNetworkConditions',{offline:false,latency:400,downloadThroughput:50000,uploadThroughput:50000,connectionType:'cellular3g'})
 await p.addInitScript(()=>{
  window.heroTiming={}
  document.addEventListener('load',e=>{if(e.target.matches?.('#portrait img'))heroTiming.load=performance.now()},true)
 })
 await p.goto('http://127.0.0.1:4331/webp/',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>heroTiming.load&&document.querySelector("#portrait [data-level]"),{},{timeout:30000})
 await p.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length)
 console.log(await p.evaluate(()=>[heroTiming,performance.getEntriesByName('first-contentful-paint')[0]?.startTime,performance.getEntriesByType('resource').map(e=>[e.name.split('/').pop().split('?')[0],Math.round(e.responseEnd)])]))
}finally{await b.close()}
