import * as T from 'three'
import palette from '../docs/references/samples/palette.json' with { type:'json' }
declare const SAMPLES: Record<string,string>
export {palette}
export const diffuser=new T.MeshBasicMaterial()
export const sheer=new T.MeshStandardMaterial({color:'#fffaf1',emissive:'#fffffd',roughness:1,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
export function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function paper(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d')!)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=6
  return map
}
export const sampleURL=(id:string)=>SAMPLES[id]
export const maps:Record<string,T.Texture>={}
const normalMaps:Record<string,T.Texture>={}
const store=new Map<string,T.MeshStandardMaterial>()
export function finish(color:string, surface='', roughness=.78, metalness=0) {
  const key=[color,surface,roughness,metalness].join('/')
  const value=store.get(key)
  if(value)return value
  const material=new T.MeshStandardMaterial({color,roughness,metalness,map:maps[surface]??null})
  if(normalMaps[surface]){
    material.bumpMap=normalMaps[surface]
    material.bumpScale=surface==='linen'?.019:surface==='wall'?.012:surface==='oak'?.16:.012
    if(surface==='oak')material.roughnessMap=normalMaps.oak
  }
  store.set(key,material)
  return material
}
export const walnut=(color='#9c6842')=>finish(color,'wood',.54)
export const fabric=(color:string)=>finish(color,'linen',.92)
export const chrome=()=>finish('#babbb7','',.28,.56)
export const bronze=()=>finish('#b19366','',.39,.44)
export const black=()=>finish('#292b2b','',.45,.22)
export function shade(color:string, factor:number) {
  return '#'+new T.Color(color).multiplyScalar(factor).getHexString()
}
function weave(seed:number){
  const rng=random(seed)
  return paper(256,256,ctx=>{
    ctx.fillStyle='#f9f8f5';ctx.fillRect(0,0,256,256)
    const img=ctx.getImageData(0,0,256,256)
    for(let i=0;i<img.data.length;i+=4){
      const v=(rng()-.5)*36-(i%16===0?15:0)-((i>>10)%4===0?14:0)
      for(let c=0;c<3;c++)img.data[i+c]+=v
    }
    ctx.putImageData(img,0,0)
    for(let i=0;i<900;i++) {
      ctx.fillStyle='rgba(117,100,88,.08)'
      ctx.fillRect(256*rng(),256*rng(),3+8*rng(),rng()*2)
    }
  })
}
function woodGrain(){
  const rng=random(270)
  return paper(1024,512,ctx=>{
    ctx.fillStyle='#f7ede1';ctx.fillRect(0,0,1024,512)
    for(let i=0;i<4700;i++) {
      const y=rng()*540-14, x=rng()*1150-330
      ctx.strokeStyle=rng()>.36?'rgba(126,86,52,.13)':'rgba(255,255,250,.44)'
      ctx.lineWidth=rng()*1.4
      ctx.beginPath()
      for(let j=0;j<640;j+=10){
        const u=x+j
        ctx.lineTo(u,y+Math.sin(u/92+y/36)*2.2 + Math.sin(u/45-y*.03)+Math.sin(u/500+y*.05)*7+(rng()-.5))
      }
      ctx.stroke()
    }
  })
}
// 애쉬의 넓은 성장륜을 기존 목재의 잔결 위에 겹친다.
function ashGrain(wood:T.CanvasTexture){
  const rng=random(3261)
  return paper(1024,512,ctx=>{
    ctx.drawImage(wood.image,0,0)
    for(let j=-6;j<34;j++){
      const y=j*18+rng()*6
      ctx.beginPath()
      for(let x=0;x<=1024;x+=2){
        const bend=46*Math.exp(-(((x-470)/210)**2))*Math.sin(y/87)
        ctx.lineTo(x,y+bend+6*Math.sin(x/115+y/40)+rng()*.8)
      }
      ctx.strokeStyle='rgba(134,77,30,.13)'
      ctx.lineWidth=2+rng()*3
      ctx.stroke()
      ctx.lineWidth=.8
      ctx.stroke()
    }
  })
}
function planks(img:HTMLImageElement){
  const rng=random(84)
  // 각 마루 조각에 원본 나뭇결의 다른 부분을 골라 수평으로 깐다.
  return paper(2048,2048,ctx=>{
    ctx.fillStyle='#958472';ctx.fillRect(0,0,2048,2048)
    for(let j=0;j<32;j++){
      const shift=Math.round(rng()*512)
      for(let k=-1;k<4;k++){
        ctx.save()
        ctx.translate(shift+k*512,j*64)
        ctx.translate(0,64)
        ctx.rotate(-Math.PI/2)
        if(rng()>.5){ctx.translate(64,512);ctx.rotate(Math.PI)}
        ctx.drawImage(img,rng()*132,0,72,426,.5,.5,63,511)
        ctx.fillStyle=rng()>.49?'rgba(126,85,43,'+(.10*rng())+')':'rgba(255,245,225,'+(.145*rng())+')'
        ctx.fillRect(1,1,62,510)
        ctx.fillStyle='rgba(255,251,239,.56)'
        ctx.fillRect(1,1,1,510)
        ctx.fillRect(1,1,62,1)
        ctx.restore()
      }
    }
  })
}
function tiles(img:HTMLImageElement){
  const rng=random(285)
  return paper(1024,1024,ctx=>{
    ctx.fillStyle='#b4afa3';ctx.fillRect(0,0,1024,1024)
    for(let i=0;i<16;i++){
      ctx.save()
      ctx.translate((i%4)*256+128,Math.floor(i/4)*256+128)
      ctx.rotate(Math.floor(rng()*4)*Math.PI/2)
      ctx.drawImage(img,-127,-127,254,254)
      ctx.restore()
    }
  })
}
function rugPattern(){
  const t=weave(43)
  const map=paper(1024,1024,ctx=>{
    ctx.fillStyle=ctx.createPattern(t.image,'repeat')!
    ctx.fillRect(0,0,1024,1024)
    ctx.strokeStyle='rgba(105,81,56,.25)'
    for(const pad of [17,24,48,52]){
      ctx.lineWidth=pad===24?5:2
      ctx.strokeRect(pad,pad,1024-2*pad,1024-2*pad)
    }
    for(let i=0;i<23;i++){
      ctx.strokeStyle='rgba(130,99,58,.085)'
      ctx.lineWidth=4;ctx.beginPath()
      ctx.moveTo(0,i*48);ctx.lineTo(1024,i*48);ctx.stroke()
    }
  })
  t.dispose();return map
}
export function artwork(style:number) {
  const key='art'+style
  if(maps[key])return maps[key]
  maps[key]=paper(640,800,ctx=>{
    const colors=[['#ddd0b0','#d87843','#23483f','#688681','#35463d'],['#ece1cc','#b75732','#bc8660','#765944','#292f2b'],['#ebddc8','#e2b752','#7e9d94','#415b67','#193336']][style]
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,640,800)
    ctx.fillStyle=colors[1]
    ctx.beginPath();ctx.arc(406,230,145,0,Math.PI*2);ctx.fill()
    for(let k=0;k<3;k++){
      const h=300+k*126
      ctx.beginPath();ctx.moveTo(0,h+110)
      ctx.bezierCurveTo(105,h-140+k*100,390,h+220,640,h-45+k*10)
      ctx.lineTo(640,800);ctx.lineTo(0,800);ctx.closePath()
      ctx.fillStyle=colors[k+2];ctx.fill()
    }
    const rng=random(523)
    for(let i=0;i<42000;i++){
      ctx.fillStyle=rng()>.5?'#ffffff13':'#120d090f'
      ctx.fillRect(640*rng(),800*rng(),2.6*rng(),2)
    }
  })
  return maps[key]
}
export async function loadSurfaces(){
  await Promise.all(palette.map(async ({id})=>{
    const img=new Image()
    img.src=sampleURL(id);await img.decode()
    const map=new T.Texture(img)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=6;map.needsUpdate=true
    maps[id]=map
    if(id==='floor')maps.oak=planks(img)
    if(['foyer','balcony','bathFloor','feature','splash','bath','shower'].includes(id))maps[id+'Grid']=tiles(img)
  }))
  const scenery=new Image()
  scenery.src=sampleURL('scenery')
  await scenery.decode()
  maps.scenery=new T.Texture(scenery)
  maps.wall.repeat.set(15,7)
  maps.ceiling.repeat.set(18,16)
  const wood=woodGrain()
  maps.wood=wood;maps.ash=ashGrain(wood)
  maps.linen=weave(51);maps.rug=rugPattern()
  maps.linen.repeat.set(3,3)
  maps.leather=paper(256,256,ctx=>{
    const rng=random(3261),img=ctx.createImageData(256,256)
    for(let i=0;i<img.data.length;i+=4){
      img.data.fill(255-14*rng(),i,i+3)
      img.data[i+3]=255
    }
    ctx.putImageData(img,0,0)
  })
  maps.leather.repeat.set(4,4)
  for(const key of ['wood','ash','linen','wall','oak','rug','leather']){
    const bump=maps[key].clone()
    bump.colorSpace=T.NoColorSpace
    normalMaps[key]=bump
  }
}
