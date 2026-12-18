import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {readFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {initial,legacyExample,item,encode,parseLayout,plan,center} from '../src/model.ts'
import ko from '../src/ko.json' with {type:'json'}

const output=resolve('.test-output')
await mkdir(output,{recursive:true})
const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
const issues=[]
async function open(width,height,mobile=false){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:mobile,isMobile:mobile,offline:true})
  p.setDefaultTimeout(6500)
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,280))})
  p.on('pageerror',e=>issues.push(e.message.slice(0,300)))
  p.on('request',r=>{if(r.url().startsWith('http'))issues.push('External request '+r.url().slice(0,100))})
  await p.goto(url)
  await p.locator('#loading').waitFor({state:'hidden',timeout:30000})
  assert.equal(await p.locator('#unavailable').isVisible(),false)
  await settle(p)
  return p
}
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
const state=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),plan.id+'-v4')
const screenshot=(p,name)=>p.screenshot({path:resolve(output,name+'.png')})
const count=async(p,total)=>assert.equal(Number(await p.textContent('#count')),total)
async function mode(p,view){
  await p.click('button[data-mode='+view+']')
  await settle(p)
  assert.equal(await p.getAttribute('#home','data-mode'),view)
}
async function save(p,action,file){
  await p.click('#save')
  const [download]=await Promise.all([p.waitForEvent('download'),p.click(action)])
  const path=resolve(output,file)
  await download.saveAs(path)
  return path
}
// 같은 구도의 PNG에서 창문과 가구 자리에 해당하는 영역의 밝기를 비교한다.
async function imageLight(p,name,region=[6,5,4,3]){
  const file=await save(p,'#capture',name+'.png')
  const png=await readFile(file)
  return p.evaluate(async ([src,region])=>{
    const image=new Image()
    image.src=src
    await image.decode()
    const ctx=new OffscreenCanvas(16,16).getContext('2d')
    ctx.drawImage(image,0,0,16,16)
    const pixels=ctx.getImageData(...region).data
    return pixels.filter((_,i)=>i%4===1).reduce((sum,v)=>sum+v,0)/(region[2]*region[3])
  },['data:image/png;base64,'+png.toString('base64'),region])
}
async function referenceChecks(p){
  await p.click('#library')
  assert.equal(await p.locator('#unit svg').isVisible(),true)
  await p.click('[data-drawing=original]')
  assert.equal(await p.locator('#original').isVisible(),true)
  await p.locator('#original img').evaluate(e=>e.decode())
  assert.equal(await p.locator('.room-table>div').count(),5)
  await p.click('[data-page=material]')
  assert.equal(await p.locator('#samples img').count(),15)
  await p.locator('#samples img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
  await p.click('[data-page=photos]')
  assert.equal(await p.locator('#photos img').count(),3)
  await p.locator('#photos img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
  await p.click('[data-page=sources]')
  assert.equal(await p.locator('#sources a').count()>=14,true)
  await p.click('#references [data-close]')
}
// 평면에 실제 표시된 방 중심을 기준으로 포인터 위치를 역산한다.
async function coordinates(p){
  const marker=async id=>{
    const tag=await p.locator('[data-room="'+id+'"]').boundingBox()
    return {x:tag.x+tag.width/2,y:tag.y+tag.height/2}
  }
  const a=await marker('living'),b=await marker('bed1')
  const c=center(plan.rooms.living)
  const k=(b.x-a.x)/(center(plan.rooms.bed1).x-c.x)
  return {k,at:(x,z)=>[a.x+k*(x-c.x),a.y+Math.abs(k)*(z-c.z)]}
}
async function drag(p,start,end){
  await p.mouse.move(...start)
  await p.mouse.down()
  await p.mouse.move(...end,{steps:5})
  await p.mouse.up()
  await settle(p)
}
async function loadLegacy(p){
  await p.setInputFiles('#upload',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(encode(legacyExample('round')))})
  await p.click('#proceed')
}
async function desktop(){
  const p=await open(1440,900)
  const click=q=>p.click(q)
  const visible=q=>p.locator(q).isVisible()
  const draft=async()=>parseLayout(await state(p))
  const furniture=async id=>(await draft()).items.find(i=>i.id===id)
  await count(p,5)
  assert.deepEqual(await state(p),JSON.parse(encode(initial())))
  assert.equal(await p.locator('.card').count(),9)
  assert.equal(await p.locator('.card select').count(),4)
  assert.equal(await p.locator('.chips button').count(),3)
  assert.equal(await p.locator('.product img').evaluateAll(els=>els.every(e=>e.naturalWidth&&e.clientHeight>60)),true)
  assert.equal(await p.locator('.chips').evaluate(e=>e.clientWidth===e.scrollWidth),true)
  await screenshot(p,'desktop')
  await referenceChecks(p)
  await click('#walls');await click('#walls')
  await click('#plus')
  await settle(p)
  assert.equal(await p.textContent('#scale'),'120%')
  await click('#fit')
  await mode(p,'plan')
  const {k,at}=await coordinates(p)
  assert.ok(k<0)
  await screenshot(p,'flat')
  await click('#flip')
  await settle(p)
  assert.ok((await coordinates(p)).k>0)
  await click('#undo')
  await settle(p)
  assert.ok((await coordinates(p)).k<0)
  await click('button[data-tool=measure]')
  await p.mouse.click(...at(6150,5200))
  await p.mouse.click(...at(10540,5200))
  const measured=Number.parseInt((await p.textContent('#bubble')).replaceAll(',',''))
  assert.ok(Math.abs(measured-4390)<20,measured)
  const file=await save(p,'#capture','measured.png')
  const check=await readFile(file)
  assert.ok(check.length>90000&&check.subarray(1,4).toString()==='PNG')
  await p.keyboard.press('Escape')
  await loadLegacy(p)
  await settle(p)
  await drag(p,at(6740,6840),at(6930,6840))
  assert.equal(await visible('#edit'),true)
  const moved=await furniture('i1')
  assert.ok(Math.abs(moved.x-6930)<=20)
  await drag(p,at(moved.x,moved.z),at(6000,6800))
  assert.deepEqual(await furniture('i1'),moved)
  await p.keyboard.press('ArrowRight')
  assert.equal((await furniture('i1')).x,moved.x-10)
  await p.keyboard.press('Control+z')
  assert.deepEqual(await furniture('i1'),moved)
  await click('#redo')
  assert.equal((await furniture('i1')).x,moved.x-10)
  await p.fill('#width','2720')
  await p.fill('#depth','970')
  await p.fill('#height','900')
  await click('#dimensions button')
  assert.equal((await furniture('i1')).w,2720)
  const name=ko.rooms.living+' '+ko.kinds.sofa
  await p.fill('#name',name)
  await p.locator('#name').blur()
  await click('#swatches button:nth-child(2)')
  assert.equal((await furniture('i1')).name,name)
  assert.equal((await furniture('i1')).color,'#e8e1d4')
  await click('#back')
  await click('[data-tab=placed]')
  await click('[data-id=i1]')
  await settle(p)
  assert.equal(await p.inputValue('#width'),'2720')
  const saved=await save(p,'#export','furniture.json')
  const copy=JSON.parse(await readFile(saved,'utf8'))
  assert.deepEqual(copy,await state(p))
  await click('#save');await click('#clear');await click('#proceed')
  await count(p,0)
  await click('[data-tab=catalog]')
  await click('[data-category=study]')
  await p.fill('.search input','TROFAST')
  await click('[data-kind=trofast]')
  assert.equal((await draft()).items[0].kind,'trofast')
  await click('#remove')
  await count(p,0)
  await click('[data-category=kitchen]')
  for(const [name,total,items] of [
    [ko.kinds.osbychair,3,['osby1800','osbychair','osbybench1400']],
    [ko.kinds.weather1800,4,['weather2200','amanchair','goldenchair','solvchair']],
    [ko.kinds.dune1800,1,['dune2000']]
  ]){
    await p.fill('.search input',name.split(' ')[0])
    assert.equal(await p.locator('.card').count(),total)
    for(const kind of items){
      const select=p.locator('.card select').filter({has:p.locator('option[value='+kind+']')})
      if(await select.count()){
        const card=select.locator('..')
        const preview=await card.locator('img').getAttribute('src')
        await select.selectOption(kind)
        assert.notEqual(await card.locator('img').getAttribute('src'),preview)
      }
      await click('#catalog [data-kind='+kind+']')
      const placed=(await draft()).items.at(-1)
      assert.equal(placed.kind,kind)
      assert.equal(placed.w,item(kind,'test',0,0).w)
      assert.equal(await visible('#variants'),!!await select.count())
      await click('#back')
    }
    await click('#save');await click('#clear');await click('#proceed')
  }
  await p.fill('.search input','2,200')
  assert.equal(await p.locator('.card').count(),1)
  assert.equal(await p.inputValue('.card select'),'weather2200')
  await click('#catalog [data-kind=weather2200]')
  await click('#size-options [data-kind=weather1800]')
  assert.equal((await draft()).items[0].kind,'weather1800')
  await click('#remove')
  await p.fill('.search input','')
  await click('#catalog [data-kind=osbychair]')
  await count(p,1)
  await click('#right')
  assert.equal((await draft()).items[0].angle,270)
  await p.selectOption('#move-room','bed2')
  assert.equal(await p.textContent('#location'),ko.rooms.bed2)
  await click('#duplicate')
  await count(p,2)
  await click('#remove')
  await count(p,1)
  await p.setInputFiles('#upload',{name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await count(p,1)
  await p.setInputFiles('#upload',saved)
  await click('#proceed')
  assert.deepEqual(copy,await state(p))
  await p.reload()
  await p.locator('#loading').waitFor({state:'hidden'})
  assert.deepEqual(copy,await state(p))
  await p.fill('.search input',ko.kinds.plant)
  assert.equal(await p.locator('.card').count(),0)
  await click('#save');await click('#reset');await click('#proceed')
  assert.deepEqual(await state(p),JSON.parse(encode(initial())))
  await click('[data-tab=placed]')
  await click('[data-id=osby]')
  await p.fill('#name','My table')
  await p.locator('#name').blur()
  await click('#swatches button:nth-child(2)')
  await click('#size-options [data-kind=osby2000]')
  const table=await furniture('osby')
  assert.deepEqual([table.kind,table.w,table.name,table.color,table.angle],['osby2000',2000,'My table','#e8e1d4',90])
  assert.equal(await p.textContent('#island-gap'),ko.island+' 0 mm')
  await click('#undo')
  assert.equal((await furniture('osby')).kind,'osby1800')
  await click('#back')
  await click('[data-id=bench]')
  await click('#size-options [data-kind=osbybench1100]')
  assert.equal((await furniture('bench')).w,1100)
  await click('#save');await click('#dune-island');await click('#proceed')
  await count(p,1)
  await click('#size-options [data-kind=dune2000]')
  assert.equal(await p.textContent('#island-gap'),ko.island+' 0 mm')
  await click('#size-options [data-kind=dune1800]')
  assert.deepEqual(await state(p),JSON.parse(encode(initial('dune1800'))))
  await click('#save');await click('#example-dune');await click('#proceed')
  assert.equal(await p.textContent('#island-gap'),ko.island+' 630 mm')
  await click('#save');await click('#reset');await click('#proceed')
  assert.deepEqual(await state(p),JSON.parse(encode(initial())))
  await mode(p,'inside')
  assert.equal(await p.textContent('#room span'),ko.rooms.living)
  const day=await imageLight(p,'day')
  await click('#time');await click('[data-hour="20"]')
  assert.equal(await p.textContent('#clock'),'20:00')
  await p.fill('#date','2027-12-21')
  await click('#time')
  const night=await imageLight(p,'night')
  assert.ok(day>night+40&&night>0,JSON.stringify({day,night}))
  await p.keyboard.press('ArrowUp');await click('[data-walk=left]')
  await click('#reset-eye')
  await click('#tour-rooms button:nth-child(3)')
  assert.equal(await p.textContent('#room span'),ko.rooms.bed1)
  await click('#exit')
  await click('#collapse')
  assert.equal(await visible('aside'),false)
  await click('#show-panel')
  await click('#expand')
  assert.equal(await visible('header'),false)
  assert.equal((await p.locator('#scene').boundingBox()).height,900)
  await click('#expand')
  assert.equal(await visible('header'),true)
  const oldOsby=initial()
  oldOsby.items.push(...legacyExample('round').items.filter(i=>!['i7','i8','i9','i10','i11'].includes(i.id)))
  const edited=legacyExample('dune1800')
  edited.items[1].name='My sofa'
  edited.items.push(item('custom','f10',8300,6100,0,{w:250,d:250}))
  const kept=edited.items.filter(i=>i.name||i.kind==='dune1800'||i.kind==='custom')
  for(const [version,old,expected] of [
    [1,legacyExample('round'),initial()],[2,legacyExample('dune1800'),initial()],
    [2,edited,{...edited,items:kept}],[3,oldOsby,initial()],
    [3,{items:[],reversed:false},{items:[],reversed:false}]
  ]){
    await p.evaluate(([id,version,data])=>{
      localStorage.clear()
      localStorage.setItem(id+'-v'+version,data)
    },[plan.id,version,encode(old)])
    await p.reload()
    await p.locator('#loading').waitFor({state:'hidden'})
    assert.deepEqual(await state(p),JSON.parse(encode(expected)))
    assert.equal(await p.evaluate(key=>localStorage.getItem(key),plan.id+'-v'+version),encode(old))
  }
  await p.close()
  console.log('Desktop · 3D, measured plan, placement, undo, file and room checks passed')
}
async function mobile(){
  const p=await open(390,844,true)
  await screenshot(p,'mobile')
  await p.setViewportSize({width:320,height:690})
  await settle(p)
  assert.ok((await p.locator('.card select').first().boundingBox()).width>=104)
  await p.selectOption('.card:has([data-kind=osby1400]) select','osby1600')
  await p.tap('#catalog [data-kind=osby1600]')
  assert.equal((await state(p)).items.at(-1).kind,'osby1600')
  await p.tap('#undo')
  await count(p,5)
  await p.setViewportSize({width:390,height:844})
  await p.tap('button[data-mode=plan]')
  await settle(p)
  const {at}=await coordinates(p)
  await p.touchscreen.tap(...at(8270,3420))
  assert.equal(await p.locator('#edit').isVisible(),true)
  await p.tap('.grip')
  await p.tap('#size-options [data-kind=osby1600]')
  assert.equal((await state(p)).items[0].w,1600)
  await p.tap('#remove')
  await count(p,4)
  await p.tap('#undo')
  await count(p,5)
  await p.tap('button[data-mode=inside]')
  await p.tap('#room');await p.tap('#room-menu button:nth-child(2)')
  assert.equal(await p.textContent('#room span'),ko.rooms.kitchen)
  await p.tap('button[data-mode=model]')
  for(const [width,height] of [[320,690],[375,733],[768,1024],[1024,715],[1280,800]]){
    await p.setViewportSize({width,height})
    await settle(p)
    for(const q of ['.header','.tabs','#stage','#scene']){
      const e=await p.locator(q).boundingBox()
      assert.ok(e.width>=200&&e.x+e.width<width+1,q+' '+width+' '+JSON.stringify(e))
    }
  }
  await p.close()
  console.log('Mobile · touch selection, changes, tour and viewport checks passed')
}
// 같은 구도를 두 번 저장해 벽지·줄눈처럼 자리에 고정된 무늬와 매번 움직이는 얼룩을 구분한다.
async function surfaceNoise(p){
  const file=await save(p,'#capture','photo-repeat.png')
  const frames=await Promise.all([resolve(output,'photo-day.png'),file].map(async path=>
    'data:image/png;base64,'+(await readFile(path)).toString('base64')))
  const scores=await p.evaluate(async frames=>{
    const images=await Promise.all(frames.map(async src=>{
      const image=new Image()
      image.src=src
      await image.decode()
      const ctx=new OffscreenCanvas(729,477).getContext('2d')
      ctx.drawImage(image,0,0,729,477)
      return ctx.getImageData(0,0,729,477).data
    }))
    function variation(x,y,w,h){
      let sum=0,squares=0
      for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
        const i=(729*row+col)*4+1
        const diff=images[0][i]-images[1][i]
        sum+=diff;squares+=diff*diff
      }
      return Math.sqrt((squares/(w*h)-(sum/(w*h))**2)/2)
    }
    // 전체 화면을 흐려서 얼룩만 줄이는 경우를 잡기 위해 창밖 건물의 세부 대비도 검사한다.
    let detail=0
    for(let y=206;y<251;y++)for(let x=330;x<398;x++){
      const i=(729*y+x)*4+1,frame=images[0]
      const average=(frame[i-8]+frame[i+8]+frame[i-729*8]+frame[i+729*8])/4
      detail+=(frame[i]-average)**2
    }
    return {wall:variation(551,105,39,164),ceiling:variation(120,8,105,49),detail:Math.sqrt(detail/(45*68))}
  },frames)
  assert.ok(scores.wall<1.8&&scores.ceiling<1.2&&scores.detail>5,JSON.stringify(scores))
}
async function photo(){
  const p=await open(540,460)
  await loadLegacy(p)
  const waitForSamples=()=>p.waitForFunction(()=>!document.querySelector('#photo-save').hidden,null,{timeout:30000})
  const preparing=async()=>assert.equal(await p.isDisabled('#capture'),true)
  assert.equal(await p.isVisible('#photo'),false)
  await mode(p,'inside')
  await p.click('#photo')
  await preparing()
  await waitForSamples()
  await p.keyboard.press('ArrowUp')
  await preparing()
  await p.click('#reset-eye')
  await p.waitForFunction(done=>document.querySelector('#photo-state').textContent===done,ko.photoDone,{timeout:90000})
  const day=await imageLight(p,'photo-day')
  assert.equal(await p.textContent('#photo-state'),ko.photoDone)
  await p.click('#reset-eye')
  await p.waitForFunction(done=>document.querySelector('#photo-state').textContent===done,ko.photoDone,{timeout:90000})
  await surfaceNoise(p)
  const tv=[14,7,2,2]
  const screen=await imageLight(p,'photo-tv',tv)
  await p.click('#save');await p.click('#clear');await p.click('#proceed')
  await preparing()
  await waitForSamples()
  const wall=await imageLight(p,'photo-empty',tv)
  assert.ok(wall>screen+30,JSON.stringify({screen,wall}))
  await p.click('#undo')
  await waitForSamples()
  await p.click('#time');await p.click('[data-hour="20"]');await p.click('#time')
  await preparing()
  await waitForSamples()
  const night=await imageLight(p,'photo-night')
  assert.ok(day>night+40&&night>0,JSON.stringify({day,night}))
  await p.click('#expand')
  await p.locator('#photo-save').waitFor({state:'visible',timeout:30000})
  const [png]=await Promise.all([p.waitForEvent('download'),p.click('#photo-save')])
  const bytes=await readFile(await png.path())
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],await p.locator('#scene').evaluate(c=>[c.width,c.height]))
  await p.click('#expand')
  await p.click('#photo')
  assert.equal(await p.isEnabled('#capture'),true)
  await p.click('#photo')
  await mode(p,'plan')
  await mode(p,'inside')
  assert.equal(await p.getAttribute('#photo','aria-pressed'),'false')
  await p.close()
  console.log('Photo · path tracing, movement, daylight, PNG, wide view and cancellation passed')
}
try{
  await desktop()
  await mobile()
  await photo()
  assert.deepEqual(issues,[])
  console.log('No network requests, browser exceptions or console errors')
}finally{
  if(issues.length)console.error(issues.slice(0,4))
  await browser.close()
}
