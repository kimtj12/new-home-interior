import {plan,encode,initial,parseLayout,type Layout} from './model.ts'
import {$,$$,input,toast,closePopups,confirmAction} from './ui.ts'
import ko from './ko.json' with {type:'json'}
import type {Studio} from './studio.ts'

const storageKey=plan.id+'-v2'
export function readDraft(){
  try{
    const draft=localStorage.getItem(storageKey)
    if(draft!==null)return parseLayout(JSON.parse(draft))
    // 이전 버전에서 자동 저장된 원형 기본값만 새 배치로 바꾼다.
    const old=parseLayout(JSON.parse(localStorage.getItem(plan.id+'-v1')??'null'))
    if(old&&encode(old)!==encode(initial('round')))return old
  }catch{return undefined}
}
export function storeDraft(layout:Layout){
  try{
    localStorage.setItem(storageKey,encode(layout))
    $('#status').textContent=ko.saved
  }catch{$('#status').textContent=ko.noStore}
}
function download(data:Blob,ext:string) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(data);link.download='Adel-84B.'+ext
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
async function capture(s:Studio){
  s.render()
  const image=document.createElement('canvas')
  image.width=s.canvas.width;image.height=s.canvas.height
  const ctx=image.getContext('2d')!
  ctx.drawImage(s.canvas,0,0)
  ctx.scale(image.width/s.width,image.height/s.height)
  const origin=s.canvas.getBoundingClientRect()
  if(s.mode==='inside'){
    ctx.font='500 12px Pretendard, sans-serif'
    ctx.fillStyle='#20312ca8'
    ctx.fillRect(0,s.height-29,s.width,30)
    ctx.fillStyle='white'
    ctx.fillText($('.scenery-caption').textContent+'  ·  Pmlydon  /  CC BY-SA 4.0',10,s.height-10,s.width-20)
  }else{
    const lines=$('#lines')
    if(lines.childElementCount){
      const svg=new Image()
      svg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+s.width+'" height="'+s.height+'">'+lines.innerHTML+'</svg>')
      await svg.decode()
      ctx.drawImage(svg,0,0)
    }
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    for(const el of $$('.tag:not([hidden]),#bubble:not([hidden])')){
      const r=el.getBoundingClientRect(),x=r.x-origin.x,y=r.y-origin.y
      if(!r.width)continue
      const style=getComputedStyle(el)
      ctx.fillStyle=style.backgroundColor;ctx.beginPath();ctx.roundRect(x,y,r.width,r.height,7);ctx.fill()
      const secondary=el.querySelector('small')
      ctx.font='630 '+style.fontSize+' Pretendard, sans-serif';ctx.fillStyle=style.color
      ctx.fillText(el.firstChild?.textContent??'',x+r.width/2,y+r.height/2-(secondary?7:0))
      if(secondary){
        ctx.font='500 '+getComputedStyle(secondary).fontSize+' Pretendard, sans-serif'
        ctx.fillText(secondary.textContent??'',x+r.width/2,y+r.height/2+8)
      }
    }
  }
  image.toBlob(blob=>{if(blob){download(blob,'png');toast(ko.saveImage)}})
}
export function fileActions(s:Studio,get:()=>Layout,load:(layout:Layout)=>void){
  $('#capture').onclick=()=>{closePopups();void capture(s)}
  $('#export').onclick=()=>{
    closePopups()
    download(new Blob([encode(get())],{type:'application/json'}),'json')
    toast(ko.savedLayout)
  }
  const uploader=input('upload')
  $('#import').onclick=()=>{closePopups();uploader.click()}
  uploader.onchange=async()=>{
    const file=uploader.files?.[0]
    uploader.value=''
    if(!file)return
    try{
      const data=file.size<=256000?parseLayout(JSON.parse(await file.text())):undefined
      if(!data){toast(ko.badFile);return}
      confirmAction(ko.confirmLoad,ko.loadDesc,()=>{load(data);toast(ko.loaded)})
    }catch{toast(ko.badFile)}
  }
}
