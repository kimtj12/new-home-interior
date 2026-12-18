import { build } from 'esbuild'
import { daylight } from './daylight.ts'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const read=file=>readFile(file,'utf8')
const url=async path=>{
  const bytes=await readFile(path)
  return 'data:image/'+(path.endsWith('.jpg')?'jpeg':path.split('.').pop())+';base64,'+bytes.toString('base64')
}
const samples='docs/references/samples/'
const colors=JSON.parse(await read(samples+'palette.json'))
const embedded={scenery:await url('docs/references/Daejeon_city_panoramic_Lydon.jpg')}
for(const {id,file} of colors)embedded[id]=await url(samples+file)
const compile=async (entry,extra={})=>{
  const {outputFiles}=await build({
    entryPoints:['src/'+entry+'.ts'],bundle:true,write:false,format:'iife',platform:'browser',
    minify:true,charset:'utf8',target:['es2022','safari16'],legalComments:'inline',
    define:{SAMPLES:JSON.stringify(embedded),...extra}
  })
  // 패스 트레이서의 GLSL에 섞인 들여쓰기를 정리한다.
  return outputFiles[0].text.replace(/^(\t+) +\t/gm,'$1\t').replaceAll('</script','<\\/script')
}
if(process.argv.includes('--thumbs')){
  const {chromium}=await import('playwright')
  await mkdir('src/previews',{recursive:true})
  await mkdir('.test-output',{recursive:true})
  const file=resolve('.test-output/thumbs.html')
  await writeFile(file,'<!doctype html><meta charset="utf-8"><body style="background:#f4f3ef"><script>'+await compile('thumbs')+'</script></body>')
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
  try{
    const page=await browser.newPage({viewport:{width:1060,height:800}})
    page.on('pageerror',console.error)
    page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,500))})
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('body[data-ready="true"]',{timeout:45000})
    const images=await page.locator('img').evaluateAll(nodes=>nodes.map(n=>[n.id,n.src.split(',')[1]]))
    for(const [id,base64] of images)await writeFile('src/previews/'+id+'.webp',Buffer.from(base64,'base64'))
    await page.screenshot({path:'.test-output/thumbs.png',fullPage:true})
    console.log(images.length,'catalog assets')
  }finally{await browser.close()}
}else{
  await import('./drawing.mjs')
  const thumbs={}
  for(const file of await readdir('src/previews'))if(file.endsWith('.webp'))thumbs[file.split('.')[0]]=await url('src/previews/'+file)
  const markup=await read('src/template.html')
  const font=await readFile('node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2')
  const css=(await read('src/style.css')).replace('FONT_DATA','data:font/woff2;base64,'+font.toString('base64'))
  const js=await compile('main',{
    THUMBS:JSON.stringify(thumbs),
    DAYLIGHT:JSON.stringify(daylight().toString('base64')),
    DRAWING:JSON.stringify(await url('docs/references/unit_84B_250528.jpg'))
  })
  const licenses=['three/LICENSE','three-gpu-pathtracer/LICENSE','three-mesh-bvh/LICENSE','suncalc/LICENSE','lucide/LICENSE','n8ao/LICENSE','postprocessing/LICENSE.md','pretendard/dist/LICENSE.txt']
  const notices=await Promise.all(licenses.map(async file=>file.split('/')[0]+'\n'+await read('node_modules/'+file)))
  const unit=await read('docs/views/plan.svg')
  const html=markup.replace('/*STYLES*/',()=>css).replace('/*APP*/',()=>js).replace('<!--UNIT-->',()=>unit)
    .replace('</body>',()=>'<script type="text/plain" id="licenses">'+notices.join('\n\n')+'</script>\n</body>')
  await writeFile('index.html',html)
  console.log('index.html',Math.round(Buffer.byteLength(html)/1024),'KB')
}
