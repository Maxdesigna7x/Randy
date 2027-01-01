import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const p=await browser.newPage()
p.on('pageerror',console.error)
p.on('console',m=>console.log(m.text().slice(0,150)))
await p.goto('http://127.0.0.1:4331/')
for(const [width,height] of [[1440,810],[390,844]]){
await p.setViewportSize({width,height})
for(const id of ['start','E07','D01','A01','B01','C02','E03','C05']){
 await p.evaluate(id=>jump('#'+id,false),id)
 await p.waitForTimeout(id==='C02'?1000:170)
 await p.screenshot({path:'qa/'+id+'-'+width+'.jpg',quality:92})
}}
await browser.close()
