import {chromium} from '../../web/node_modules/playwright-core/index.mjs'
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const p=await browser.newPage({viewport:{width:2400,height:1440},reducedMotion:'reduce'})
await p.goto('http://127.0.0.1:4331/#C02')
await p.waitForSelector('.planetToggle:visible')
await p.addStyleTag({content:'.planetToggle,header,footer,.ruler{display:none!important}'})
await p.locator('#C02 canvas').screenshot({path:'art/C02.png'})
await browser.close()
