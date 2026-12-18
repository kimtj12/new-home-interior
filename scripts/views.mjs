import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {encode,legacyExample,mainRooms,plan} from '../src/model.ts'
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
    #expand,#photo,.toast{opacity:0!important}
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
  // 안내서에 실린 옛 배치는 파일 불러오기로 재현한다.
  async function load(example,gap=0){
    const buffer=Buffer.from(encode(legacyExample(example,gap)))
    await page.setInputFiles('#upload',{name:'example.json',mimeType:'application/json',buffer})
    await page.click('#proceed')
  }
  async function kitchen(){
    await page.locator('#tour-rooms button').nth(mainRooms.indexOf('kitchen')).click()
  }
  await load('dune1800')
  await page.click('button[data-mode=inside]')
  await kitchen()
  await take('dune1800-island')
  await page.click('button[data-mode=model]')
  await load('round')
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
  await load('six')
  await kitchen()
  await take('six-kitchen')
  await page.click('button[data-mode=model]')
  await take('six-overview')
  await page.click('button[data-mode=inside]')
  const round=legacyExample('round').items.find(i=>i.kind==='dining')
  for(const width of [1800,2000]){
    await load('dune'+width,630)
    await kitchen()
    await take('dune'+width)
    await load('dune'+width,round.z-plan.fixed.island[3]-width/2)
    await kitchen()
    await take('dune'+width+'-center')
  }
  console.log('15 views including the Dune against the island')
}finally{await browser.close()}
