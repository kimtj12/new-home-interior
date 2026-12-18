import {createElement, Box, Aperture, Armchair, PanelsTopLeft, Eye, Undo2, Redo2, BookOpen, Download, ChevronDown, CloudCheck, FileImage,
  FileJson, FolderOpen, RefreshCcw, Eraser, Layers, Sun, Maximize, Minimize, Orbit, Hand, Ruler, Tags, PanelTop,
  FlipHorizontal2, Plus, Minus, Scan, ArrowLeft, ArrowUp, ArrowDown, ArrowRight, Sofa, PanelRightClose, Search, X,
  Pencil, RotateCcw, RotateCw, Copy, Trash2, BedDouble, CookingPot, Bath, WashingMachine, DoorOpen, SunDim,
  Sunset,Moon, ChevronRight, ArrowUpRight, Palette, type IconNode} from 'lucide'
import ko from './ko.json' with {type:'json'}
import {roomKeys,mainRooms,plan,products, type Room,type Kind,type Item,type Space} from './model.ts'
import {palette,sampleURL} from './materials.ts'
import sources from '../docs/references/sources.json' with {type:'json'}
declare const THUMBS:Record<Kind,string>
declare const DRAWING:string

export const icons={Box,Aperture,Armchair,PanelsTopLeft,Eye,Undo2,Redo2,BookOpen,Download,ChevronDown,CloudCheck,FileImage,FileJson,FolderOpen,RefreshCcw,Eraser,Layers,Sun,Maximize,Minimize,Orbit,Hand,Ruler,Tags,PanelTop,FlipHorizontal2,Plus,Minus,Scan,ArrowLeft,ArrowUp,ArrowDown,ArrowRight,Sofa,PanelRightClose,Search,X,Pencil,RotateCcw,RotateCw,Copy,Trash2,BedDouble,CookingPot,Bath,WashingMachine,DoorOpen,SunDim,Sunset,Moon,ChevronRight,ArrowUpRight,Palette}
export const $=<T extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<T>(q)!
export const $$=(q:string)=>Array.from(document.querySelectorAll<HTMLElement>(q))
export const input=(id:string)=>$<HTMLInputElement>('#'+id)
export const icon=(name:keyof typeof icons)=>createElement(icons[name] as IconNode,{'aria-hidden':'true'})
export const fmt=(n:number)=>Math.round(n).toLocaleString('en-US')
export const sizeText=(w:number,d:number)=>fmt(w)+' × '+fmt(d)+' mm'
export const label=(i:Item)=>i.name||ko.kinds[i.kind]
export function dimensionText(room:Room){
  const dims=plan.dimensions[room as keyof typeof plan.dimensions]
  return dims?sizeText(dims[0],dims[1]):''
}
export const previews=THUMBS
export function element<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text=''){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  return el
}
export function button(title:string,click:()=>void,cls=''){
  const b=element('button',cls,title)
  b.type='button';b.onclick=click
  return b
}
export function imageEl(src:string,alt=''){
  const image=element('img')
  image.src=src;image.alt=alt;image.draggable=false
  return image
}
let toastTimer=0
export function toast(msg:string){
  const el=$('.toast')
  el.textContent=msg;el.hidden=false
  clearTimeout(toastTimer)
  toastTimer=window.setTimeout(()=>el.hidden=true,2430)
}
export function closePopups(){
  for(const p of $$('.popup'))p.hidden=true
  for(const b of $$('[data-pop]'))b.setAttribute('aria-expanded','false')
}
export function confirmAction(title:string,description:string,action:()=>void){
  const modal=$<HTMLDialogElement>('#confirm')
  $('#confirm h2').textContent=title
  $('#confirm p').textContent=description
  $('#proceed').onclick=()=>{modal.close();action()}
  closePopups();modal.showModal()
}
export function initShell(){
  for(const el of $$('i[data-icon]'))el.replaceWith(icon(el.dataset.icon as keyof typeof icons))
  for(const el of $$('[data-pop]'))el.onclick=()=>{
    const p=$('#'+el.dataset.pop)
    const wasHidden=p.hidden
    closePopups();p.hidden=!wasHidden
    el.setAttribute('aria-expanded',String(wasHidden))
  }
  document.addEventListener('pointerdown',e=>{
    if(e.target instanceof Element && !e.target.closest('.float'))closePopups()
  })
  for(const close of $$('[data-close]'))close.onclick=()=>close.closest('dialog')!.close()
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{
    const b=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()
  })
  let ready=false
  $('#library').onclick=()=>{
    if(!ready){initReferences();ready=true}
    closePopups()
    $<HTMLDialogElement>('#references').showModal()
  }
}
function initReferences(){
  $<HTMLImageElement>('#original img').src=DRAWING
  for(const b of $$('[data-drawing]'))b.onclick=()=>{
    for(const tab of $$('[data-drawing]')){
      tab.setAttribute('aria-pressed',String(tab===b))
      $('#'+tab.dataset.drawing).hidden=tab!==b
    }
  }
  for(const id of mainRooms){
    const row=element('div')
    row.append(element('span','',ko.rooms[id]),element('b','',dimensionText(id)))
    $('.room-table').append(row)
  }
  for(const k of Object.keys(ko.samples) as (keyof typeof ko.samples)[]){
    const p=palette.find(v=>v.id===k)!
    const [name,detail]=ko.samples[k]
    const card=element('div')
    card.append(imageEl(sampleURL(k),name),element('strong','',name),element('small','',detail),element('small','',p.median+' · '+p.page+ko.sourcePage))
    $('#samples').append(card)
  }
  const files=[...sources.assets.filter(a=>!a.file.startsWith('interior_')&&a.file.endsWith('.jpg')), ...sources.assets.filter(a=>a.file.endsWith('.pdf'))]
  for(const a of files){
    const link=element('a','',a.title)
    link.href='docs/references/'+a.file;link.target='_blank';link.rel='noopener'
    link.append(icon('ArrowUpRight'));$('#sources').append(link)
  }
  for(const a of sources.assets.filter(a=>a.file.startsWith('interior_'))){
    const link=element('a')
    link.href='docs/references/'+a.file;link.target='_blank';link.rel='noopener'
    const thumb=imageEl(link.href,a.title)
    thumb.loading='lazy'
    link.append(thumb,element('strong','',a.title.split(' · ')[0]))
    $('#photos').append(link)
  }
  for(const tab of $$('[data-page]'))tab.onclick=()=>{
    for(const el of $$('[data-page]'))el.classList.toggle('active',el===tab)
    for(const el of $$('[data-ref]'))el.hidden=el.dataset.ref!==tab.dataset.page
    $('.ref-body').scrollTop=0
  }
}
export function roomChooser(inside:boolean,current:Space,select:(key:Space)=>void){
  const rooms:Space[]=inside?roomKeys.filter(k=>k!=='outdoor'&&k!=='escape'):['all',...roomKeys.filter(k=>k!=='outdoor'&&k!=='escape')]
  const signs:Partial<Record<Space,keyof typeof icons>>={all:'Layers',living:'Sofa',bed1:'BedDouble',bed2:'BedDouble',bed3:'Armchair',kitchen:'CookingPot',utility:'WashingMachine',entry:'DoorOpen',bath1:'Bath',bath2:'Bath',balcony:'Sun'}
  const menu=$('#room-menu')
  menu.replaceChildren()
  const tour=$('#tour-rooms')
  tour.replaceChildren()
  for(const id of rooms){
    const action=()=>{closePopups();select(id)}
    const sign=signs[id]??'PanelsTopLeft'
    const b=button(ko.rooms[id],action,current===id?'active':'')
    b.prepend(icon(sign))
    const size=id==='all'?'84.95 ㎡':dimensionText(id)
    b.append(element('small','',size))
    menu.append(b)
    if(!inside)continue
    const row=button(ko.rooms[id],action,'side-row'+(current===id?' active':''))
    row.prepend(icon(sign));row.append(element('small','',size),icon('ChevronRight'))
    tour.append(row)
  }
  $('#room span').textContent=ko.rooms[current]
}
export function renderCatalog(list:readonly (readonly Kind[])[],term:string,add:(kind:Kind)=>void){
  const cards=$('#catalog')
  cards.replaceChildren()
  for(const group of list){
    const match=group.find(k=>ko.kinds[k].replaceAll(' ','').toLowerCase().includes(term)||k.includes(term))
    if(!match)continue
    let kind=match
    const card=element('div','card')
    const b=button('',()=>add(kind),'add-product')
    const title=ko.kinds[kind].replace(/ \d+$/,'')
    const frame=element('span','product'),plus=element('span','add')
    const image=imageEl(previews[kind])
    function choose(next:Kind){
      kind=next
      image.src=previews[kind]
      b.dataset.kind=kind
      b.setAttribute('aria-label',ko.kinds[kind]+' '+ko.add)
    }
    choose(kind)
    plus.append(icon('Plus'))
    frame.append(image,plus)
    b.append(frame,element('strong','',title))
    card.append(b)
    if(group.length>1){
      const select=element('select')
      select.setAttribute('aria-label',title+' '+ko.productSize)
      for(const k of group){
        const [,w,d]=products[k]
        select.add(new Option(sizeText(w,d),k,false,k===kind))
      }
      select.onchange=()=>choose(group[select.selectedIndex])
      card.append(select)
    }else{
      const [,w,d]=products[kind]
      b.append(element('small','',sizeText(w,d)))
    }
    cards.append(card)
  }
  return cards.childElementCount
}
export function miniMap(current:Space,reversed:boolean){
  const rect=(r:number[],fill:string)=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+(r[2]-r[0])+'" height="'+(r[3]-r[1])+'" fill="'+fill+'"/>'
  const flip=reversed?'transform="translate(14390 0) scale(-1 1)"':''
  const highlight=current==='all'?'':rect(plan.rooms[current],'#a7c7ad')
  $('#mini-map').innerHTML='<svg viewBox="-440 -440 15300 10040"><g '+flip+'><polygon fill="#fffefa" points="'+plan.outline.map(p=>p.join(',')).join(' ')+'"/>'+highlight+
    plan.walls.map(r=>rect(r,'#364f44')).join('')+plan.windows.map(r=>rect(r,'#aab1a8')).join('')+'</g></svg>'
}
