import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
try{
  const page=await browser.newPage({offline:true})
  await page.emulateMedia({media:'print'})
  await page.goto(pathToFileURL(resolve('docs/guide.html')).href)
  const clearances=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(i=>i.decode()))
    return [...document.querySelectorAll('.page')].map(el=>{
      const footer=el.querySelector('footer')
      const last=footer.previousElementSibling
      return Math.round((footer.getBoundingClientRect().top-last.getBoundingClientRect().bottom)*25.4/96*10)/10
    })
  })
  console.log('Gaps above page footers in mm',clearances)
  assert.ok(clearances.every(x=>x>=2.5))
  await page.pdf({path:'docs/guide.pdf',format:'A4',printBackground:true,preferCSSPageSize:true,tagged:true,outline:true})
}finally{await browser.close()}
