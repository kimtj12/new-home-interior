import {center,dunes,extent,initial,item,kinds,nearby,plan,problem,products,roomAt,roomKeys,mainRooms,type Item,type Kind,type Layout,type Room} from './model.ts'
import {fileActions,readDraft,storeDraft} from './files.ts'
import {$,$$,input,button,element,imageEl,icon,previews,renderCatalog,sizeText,fmt,label,toast,confirmAction} from './ui.ts'
import {Interaction} from './interaction.ts'
import type {Studio} from './studio.ts'
import ko from './ko.json' with {type:'json'}

const degrees=(n:number)=>(n%360+360)%360
const location=(i:Item)=>roomAt(i.x,i.z)
function islandGap(i:Item){
  const [left,,right,edge]=plan.fixed.island
  if(location(i)!=='kitchen'||i.angle%90!==0||i.x<left||i.x>right)return
  const gap=extent(i)[1]-edge
  if(gap>=0)return gap
}
const search=$<HTMLInputElement>('.search input')
const dest=$<HTMLSelectElement>('#move-room')
const rotation=input('rotation')
const moveRooms:Room[]=[...mainRooms,'utility','hall','entry','dress']

export function editor(s:Studio,refreshRooms:()=>void){
  let layout=readDraft()??initial()
  let selectedId:string|undefined
  const current=()=>layout.items.find(i=>i.id===selectedId)
  const past:Layout[]=[],future:Layout[]=[]
  const interaction=new Interaction(s,{
    data:()=>layout,selected:current,select,drop:next=>change(next),notify:toast
  })
  const direction=()=>layout.reversed?-1:1
  const normalTool=()=>s.mode==='plan'?'pan':'orbit'
  const showPanel=()=>$('#home').classList.remove('collapsed')

  function browse(tab:string){
    $('#home').dataset.panel=tab
    for(const b of $$('[data-tab]')){
      const active=b.dataset.tab===tab
      b.classList.toggle('active',active)
      b.setAttribute('aria-pressed',String(active))
    }
    $('.filters').hidden=$('#catalog').hidden=tab!=='catalog'
    $('#placed').hidden=tab!=='placed'
    if(tab==='placed')placed()
  }
  function placed(){
    const list=$('#placed')
    list.replaceChildren()
    if(!layout.items.length){
      const empty=element('div','empty',ko.empty)
      empty.append(button(ko.searchAll,()=>browse('catalog')))
      list.append(empty)
    }
    for(const room of roomKeys){
      const items=layout.items.filter(i=>location(i)===room)
      if(!items.length)continue
      list.append(element('h3','',ko.rooms[room]+'  ·  '+items.length))
      for(const i of items){
        const row=button('',()=>{
          select(i.id)
          s.focus(room);refreshRooms()
        },'side-row')
        row.dataset.id=i.id
        const caption=element('span')
        caption.append(element('strong','',label(i)),element('small','',sizeText(i.w,i.d)))
        row.append(imageEl(previews[i.kind]),caption,icon('ChevronRight'))
        list.append(row)
      }
    }
  }

  function select(id?:string){
    if(id&&interaction.tool!==normalTool())interaction.setTool(normalTool())
    if(selectedId!==id)$('#edit').scrollTop=0
    selectedId=id
    const i=current(),inside=s.mode==='inside'
    $('#edit').hidden=!i||inside
    $('#browse').hidden=!!i||inside
    $('#tour').hidden=!inside
    if(i&&!inside)inspect(i)
    else if(!inside&&$('#home').dataset.panel==='placed')placed()
    interaction.overlay()
  }
  function sync(id?:string){
    const flipped=s.reversed!==layout.reversed
    s.sync(layout)
    if(flipped){
      interaction.setTool(normalTool())
      refreshRooms()
    }
    $('#count').textContent=String(layout.items.length)
    $<HTMLButtonElement>('#undo').disabled=past.length===0
    $<HTMLButtonElement>('#redo').disabled=future.length===0
    $('#flip').setAttribute('aria-pressed',String(!layout.reversed))
    $('#flip').classList.toggle('active',!layout.reversed)
    storeDraft(layout)
    select(id)
  }
  function commit(next:Layout,id?:string){
    past.push(layout)
    if(past.length>80)past.shift()
    future.length=0
    layout=next;sync(id)
  }
  function history(redo:boolean){
    const next=(redo?future:past).pop()
    if(!next)return
    ;(redo?past:future).push(layout)
    layout=next
    sync(layout.items.some(i=>i.id===selectedId)?selectedId:undefined)
  }
  function change(i:Item,adjust=false,success?:string){
    const err=problem(i,layout.items)
    let next=i
    if(err){
      const alt=adjust?nearby(i,layout.items,1000,location(i)):undefined
      if(!alt){
        toast(ko.problems[err]);s.move(current()!);select(i.id);return
      }
      next=alt;success=ko.repositioned
    }
    commit({...layout,items:layout.items.map(p=>p.id===i.id?next:p)},i.id)
    if(success)toast(success)
  }
  function add(kind:Kind,copy?:Item){
    if(layout.items.length>=120){toast(ko.limit);return}
    const preferred:Partial<Record<typeof products[Kind][0],Room>>={bedroom:'bed1',kitchen:'kitchen',study:'bed3'}
    const room=copy?location(copy):s.space==='all'?(kind==='laundry'?'utility':preferred[products[kind][0]]??'living'):s.space
    const c=center(plan.rooms[room])
    const id='f'+Date.now().toString(36)
    const source=copy?{...copy,id}:item(kind,id,c.x,c.z)
    const i=nearby(source,layout.items,4000,room)??
      (!copy&&s.space==='all'?nearby(source,layout.items):undefined)
    if(!i){toast(ko.noSpace);return}
    commit({...layout,items:[...layout.items,i]},i.id)
    const target=location(i)
    if(s.space!=='all'||s.zoom>1.4||target!==room){s.focus(target);refreshRooms()}
    toast(ko.rooms[target]+' · '+label(i)+' '+ko.added)
  }

  let category='all'
  function filter(){
    const term=search.value.replaceAll(' ','').toLowerCase()
    const list=kinds.filter(k=>(category==='all'||products[k][0]===category)&&
      (ko.kinds[k].replaceAll(' ','').toLowerCase().includes(term)||k.includes(term)))
    renderCatalog(list,add)
    for(const chip of $$('.chips button')){
      const active=chip.dataset.category===category
      chip.classList.toggle('active',active)
      chip.setAttribute('aria-pressed',String(active))
    }
    if(!list.length){
      const empty=element('div','empty',ko.noResult)
      empty.append(button(ko.searchAll,()=>{search.value='';category='all';filter()}))
      $('#catalog').append(empty)
    }
    $('#catalog').scrollTop=0
  }
  for(const [key,name] of Object.entries(ko.categories)){
    const chip=button(name,()=>{category=key;filter()})
    chip.dataset.category=key
    $('.chips').append(chip)
  }
  search.oninput=filter
  for(const b of $$('[data-tab]'))b.onclick=()=>browse(b.dataset.tab!)
  $('#undo').onclick=()=>history(false)
  $('#redo').onclick=()=>history(true)
  $('#back').onclick=$('#close-edit').onclick=()=>select()
  $('#flip').onclick=()=>{
    commit({...layout,reversed:!layout.reversed},selectedId)
    toast(layout.reversed?ko.reversed:ko.original)
  }
  function example(title:string,description:string,kind?:'round'|'six'){
    confirmAction(title,description,()=>{
      commit(initial(kind));s.focus(s.mode==='inside'?'kitchen':'all');refreshRooms()
      toast(kind==='six'?ko.sixReady:ko.filled)
    })
  }
  $('#reset').onclick=()=>example(ko.reset,ko.resetDesc)
  $('#round').onclick=()=>example(ko.kinds.dining,ko.roundDesc,'round')
  $('#alternate').onclick=()=>example(ko.sixSeats,ko.sixDesc,'six')
  for(const kind of dunes){
    $('#example-'+kind).onclick=()=>confirmAction(ko.kinds[kind],ko.duneDesc,()=>{
      const next=initial(kind,630)
      commit(next,next.items.find(i=>i.kind===kind)?.id)
      s.focus('kitchen');refreshRooms()
    })
    $('#swap-'+kind).onclick=()=>{
      const i=current()!
      const angle=i.kind==='dining'?90:i.angle
      const next=item(kind,i.id,i.x,i.z,angle,{name:i.name})
      if(islandGap(i)===0)next.z+=plan.fixed.island[3]-extent(next)[1]
      if(dunes.some(k=>k===i.kind))next.color=i.color
      change(next)
    }
  }
  $('#clear').onclick=()=>confirmAction(ko.clear,ko.clearDesc,()=>{
    commit({...layout,items:[]});toast(ko.cleared)
  })
  fileActions(s,()=>layout,next=>{commit(next);s.focus('all');refreshRooms()})

  function inspect(i:Item){
    const room=location(i)
    const showDune=i.kind==='dining'||i.kind==='table'||dunes.some(kind=>i.kind===kind)
    $('#dune').hidden=!showDune
    if(showDune){
      for(const kind of dunes){
        const [,w,d,h]=products[kind]
        $('#swap-'+kind).setAttribute('aria-pressed',String(i.kind===kind&&i.w===w&&i.d===d&&i.h===h))
      }
      const gap=islandGap(i)
      $('#dune-anchor').textContent=gap===0?ko.keepContact:ko.sameCenter
      $('#island-gap').textContent=gap===undefined?'':ko.island+' '+fmt(gap)+' mm'
    }
    $<HTMLImageElement>('#edit-image').src=previews[i.kind]
    $('#location').textContent=ko.rooms[room]
    input('name').value=label(i)
    input('width').value=String(i.w)
    input('depth').value=String(i.d)
    input('height').value=String(i.h)
    rotation.value=String(degrees(i.angle*direction()))
    $('#angle').textContent=rotation.value+'°'
    dest.value=room
    $('#color-code').textContent=i.color.toUpperCase()
    const swatches=$('#swatches')
    swatches.replaceChildren()
    const options={[products[i.kind][4]]:ko.defaultColor,...ko.colors}
    for(const [color,name] of Object.entries(options)){
      const b=button('',()=>change({...i,color}),'swatch')
      b.title=name;b.setAttribute('aria-label',name)
      b.style.backgroundColor=color
      b.classList.toggle('selected',i.color===color)
      b.setAttribute('aria-pressed',String(i.color===color))
      swatches.append(b)
    }
    const picker=element('label')
    const color=element('input')
    color.type='color';color.value=i.color;color.setAttribute('aria-label',ko.pickColor)
    color.onchange=()=>change({...i,color:color.value})
    picker.append(icon('Palette'),color);swatches.append(picker)
  }
  input('name').onchange=e=>{
    const name=(e.target as HTMLInputElement).value.trim()
    const i=current()
    if(i)change({...i,name:name||undefined})
  }
  $('#dimensions').onsubmit=e=>{
    e.preventDefault()
    const [w,d,h]=['width','depth','height'].map(k=>input(k).valueAsNumber)
    change({...current()!,w,d,h},true,ko.applied)
  }
  function rotate(delta:number){
    const i=current()
    if(i)change({...i,angle:degrees(i.angle+direction()*delta)},true)
  }
  $('#left').onclick=()=>rotate(-90)
  $('#right').onclick=()=>rotate(90)
  function rotationValue(){return {...current()!,angle:degrees(rotation.valueAsNumber*direction())}}
  rotation.oninput=()=>{
    $('#angle').textContent=rotation.value+'°'
    interaction.preview=rotationValue()
    s.move(interaction.preview)
  }
  rotation.onchange=()=>{
    interaction.preview=undefined
    change(rotationValue(),true)
  }
  for(const room of moveRooms)dest.add(new Option(ko.rooms[room],room))
  dest.onchange=()=>{
    const room=dest.value as Room,i=current()!
    const next=nearby({...i,...center(plan.rooms[room])},layout.items,2700,room)
    if(!next){dest.value=location(i);toast(ko.noSpace);return}
    change(next);s.focus(room);refreshRooms()
  }
  function duplicate(){
    const i=current()
    if(i)add(i.kind,i)
  }
  function remove(){
    if(!current())return
    commit({...layout,items:layout.items.filter(i=>i.id!==selectedId)})
    toast(ko.removed)
  }
  $('#duplicate').onclick=duplicate
  $('#remove').onclick=remove
  function nudge(dx:number,dz:number,step:number){
    const i=current()
    if(!i)return
    const angle=Math.round(s.theta/(Math.PI/2))*Math.PI/2
    const x=i.x+direction()*step*Math.round(dx*Math.cos(angle)+dz*Math.sin(angle))
    const z=i.z+step*Math.round(dz*Math.cos(angle)-dx*Math.sin(angle))
    change({...i,x,z})
  }
  function find(){
    showPanel();select();browse('catalog');search.focus();search.select()
  }
  filter()
  sync()
  return {interaction,select,current,history,rotate,duplicate,remove,nudge,find}
}
