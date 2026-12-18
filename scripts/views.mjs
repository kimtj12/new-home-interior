import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {initial,mainRooms} from '../src/model.ts'
import './drawing.mjs'

const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
try{
  await mkdir('docs/views',{recursive:true})
  const page=await browser.newPage({viewport:{width:1428,height:952},deviceScaleFactor:1.5,reducedMotion:'reduce',offline:true})
  page.setDefaultTimeout(12000)
  await page.goto(pathToFileURL(resolve('index.html')).href)
  await page.locator('#loading').waitFor({state:'hidden'})
  await page.evaluate(()=>document.fonts.ready)
  await page.addStyleTag({content:`
    #expand,.toast{opacity:0!important}
    .scenery-caption:after{content:"   ·   Pmlydon / CC BY-SA 4.0"}
    [data-mode=plan] .tag{font-size:15px}
    [data-mode=plan] .tag small{font-size:12px}
    [data-mode=plan] .tag.minor{font-size:13px}
  `})
  async function take(id){
    await page.click('#expand')
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
    await page.screenshot({path:'docs/views/'+id+'.jpg',quality:96})
    await page.click('#expand')
  }
  await page.click('button[data-mode=inside]')
  await page.locator('#tour-rooms button').nth(mainRooms.indexOf('kitchen')).click()
  await take('dune1800-island')
  await page.click('button[data-mode=model]')
  await page.click('#save')
  await page.click('#round')
  await page.click('#proceed')
  await take('overview')
  await page.click('button[data-mode=plan]')
  await take('floor')
  await page.click('button[data-mode=inside]')
  for(const [idx,id] of mainRooms.entries()){
    await page.locator('#tour-rooms button').nth(idx).click()
    await take(id)
  }
  await page.locator('#tour-rooms button').first().click()
  await page.click('#time')
  await page.click('[data-hour="20"]')
  await page.click('#time')
  await take('evening')
  await page.click('#time')
  await page.fill('#hour','14.5')
  await page.click('#time')
  await page.click('#save')
  await page.click('#alternate')
  await page.click('#proceed')
  await take('six-kitchen')
  await page.click('button[data-mode=model]')
  await take('six-overview')
  await page.click('button[data-mode=inside]')
  const round=initial('round').items.find(i=>i.kind==='dining')
  for(const width of [1800,2000]){
    await page.click('#save')
    await page.click('#example-dune'+width)
    await page.click('#proceed')
    await take('dune'+width)
    await page.click('button[data-mode=model]')
    await page.click('#save')
    await page.click('#round')
    await page.click('#proceed')
    await page.click('[data-tab=placed]')
    await page.click('[data-id='+round.id+']')
    await page.click('#swap-dune'+width)
    await page.click('button[data-mode=inside]')
    await take('dune'+width+'-center')
  }
  console.log('15 views including the default Dune against the island')
}finally{await browser.close()}
