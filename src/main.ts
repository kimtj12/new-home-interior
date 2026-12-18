import {loadSurfaces} from './materials.ts'
import {Studio,type Mode} from './studio.ts'
import {editor} from './editor.ts'
import {roomAt,type Space} from './model.ts'
import {$,$$,closePopups,icon,initShell,input,miniMap,roomChooser,toast} from './ui.ts'
import {sunAt} from './lighting.ts'
import ko from './ko.json' with {type:'json'}

function lightControls(s:Studio){
  const hour=input('hour'),date=input('date')
  function update(){
    if(!date.value||!date.validity.valid)date.value=s.date
    s.hour=hour.valueAsNumber;s.date=date.value
    const time=[Math.floor(s.hour),Math.round((s.hour%1)*60)].map(v=>String(v).padStart(2,'0')).join(':')
    $('#clock').textContent=$('#time b').textContent=time
    const {altitude}=sunAt(s.hour,s.date)
    $('#time svg').replaceWith(icon(altitude<=0?'Moon':altitude<.35?'Sunset':altitude<.61?'SunDim':'Sun'))
    for(const b of $$('[data-hour]'))b.classList.toggle('active',Number(b.dataset.hour)===s.hour)
    s.lighting()
  }
  hour.oninput=date.onchange=update
  for(const b of $$('[data-hour]'))b.onclick=()=>{hour.value=b.dataset.hour!;update()}
}

async function start(){
  initShell()
  await loadSurfaces()
  const home=$('#home'),canvas=$<HTMLCanvasElement>('#scene')
  const s=new Studio(canvas)
  const photo=$('#photo'),progress=$('#photo-state')
  s.photo.onChange=percent=>{
    photo.setAttribute('aria-pressed',String(percent!==null))
    progress.hidden=percent===null
    progress.textContent=percent===null?'':percent===100?ko.photoDone:percent?percent+'%':ko.photoWait
    $('#photo-save').hidden=!percent
    $<HTMLButtonElement>('#capture').disabled=percent===0
  }
  s.photo.onError=()=>{toast(ko.photoError);s.draw()}
  photo.onclick=()=>{
    if(!s.renderer.extensions.has('EXT_color_buffer_float'))return toast(ko.photoError)
    s.photo.reset(!s.photo.enabled)
    s.draw()
  }
  const edit=editor(s,refreshRooms)
  const {interaction}=edit
  const labels={model:false,plan:true,inside:false}
  let previous:Mode='model'

  function go(room:Space){
    if(s.mode!=='inside')edit.select()
    s.focus(room);refreshRooms()
  }
  function refreshRooms(){
    const inside=s.mode==='inside'
    roomChooser(inside,s.space,go)
    if(inside)miniMap(s.space,s.reversed)
  }
  function showLabels(){
    interaction.labels=labels[s.mode]
    $('#labels').classList.toggle('active',interaction.labels)
    $('#labels').setAttribute('aria-pressed',String(interaction.labels))
    interaction.overlay()
  }
  function mode(next:Mode){
    closePopups()
    if(s.mode!=='inside')previous=s.mode
    const item=edit.current()
    if(next==='inside'&&item)s.space=roomAt(item.x,item.z)
    if(s.mode==='inside'&&next!=='inside')s.space='all'
    home.dataset.mode=next
    $('#overlay').hidden=next==='inside'
    for(const b of $$('button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===next))
    s.setMode(next)
    interaction.setTool(next==='plan'?'pan':'orbit')
    edit.select(next==='inside'?undefined:item?.id)
    showLabels()
    refreshRooms()
    $('#show-panel').replaceChildren(icon(next==='inside'?'Eye':'Sofa'),next==='inside'?ko.tour:ko.furniture)
    if(next==='inside')$('#tour').scrollTop=0
  }
  for(const b of $$('button[data-mode]'))b.onclick=()=>mode(b.dataset.mode as Mode)
  $('#exit').onclick=$('#back-to-edit').onclick=()=>mode(previous)
  $('#reset-eye').onclick=()=>go(s.space)
  function toggleWide(){
    const wide=home.classList.toggle('wide')
    $('#expand').replaceChildren(icon(wide?'Minimize':'Maximize'))
    $('#expand').title=wide?ko.narrow:ko.wide
    $('#expand').setAttribute('aria-label',$('#expand').title)
  }
  $('#expand').onclick=toggleWide
  $('#collapse').onclick=$('#show-panel').onclick=()=>home.classList.toggle('collapsed')
  $('.grip').onclick=()=>home.classList.toggle('tall')
  $('#plus').onclick=()=>s.zoomBy(1.2)
  $('#minus').onclick=()=>s.zoomBy(1/1.2)
  $('#fit').onclick=()=>go('all')
  for(const b of $$('button[data-tool]'))b.onclick=()=>{
    const tool=b.dataset.tool as typeof interaction.tool
    interaction.setTool(interaction.tool===tool?(s.mode==='plan'?'pan':'orbit'):tool)
    if(interaction.tool==='measure'&&innerWidth<761)toast(ko.measureHelp)
  }
  $('#labels').onclick=()=>{
    const hidden=!!edit.current()||interaction.tool==='measure'
    edit.select()
    if(interaction.tool==='measure')interaction.setTool(s.mode==='plan'?'pan':'orbit')
    labels[s.mode]=hidden||!labels[s.mode]
    showLabels()
  }
  $('#walls').onclick=()=>{
    s.cut=s.cut==='model'?'low':'model'
    $('#walls').classList.toggle('active',s.cut==='low')
    $('#walls').setAttribute('aria-pressed',String(s.cut==='low'))
    s.setMode('model')
    toast(ko[s.cut])
  }
  lightControls(s)

  const directions:Record<string,number[]>={left:[-1,0],right:[1,0],front:[0,1],back:[0,-1]}
  function walk(dir:string){
    const [dx,dz]=directions[dir]
    s.walk(dx*.18,dz*.18)
    const room=s.viewRoom()
    if(room!==s.space){s.space=room;refreshRooms()}
  }
  for(const b of $$('[data-walk]'))b.onclick=()=>walk(b.dataset.walk!)
  const arrows:Record<string,string>={ArrowRight:'right',ArrowLeft:'left',ArrowUp:'front',ArrowDown:'back'}
  const keys:Record<string,string>={KeyD:'right',KeyA:'left',KeyW:'front',KeyS:'back'}
  window.addEventListener('keydown',e=>{
    if(e.isComposing||interaction.busy||document.querySelector('dialog[open]'))return
    if(e.key==='Escape'){
      if(document.querySelector('.popup:not([hidden])'))closePopups()
      else if(home.classList.contains('wide'))toggleWide()
      else if(s.mode==='inside')mode(previous)
      else if(interaction.tool==='measure')interaction.setTool(s.mode==='plan'?'pan':'orbit')
      else edit.select()
      return
    }
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
    if(e.ctrlKey||e.metaKey){
      if(e.code==='KeyZ'){e.preventDefault();edit.history(e.shiftKey)}
      else if(e.code==='KeyY'){e.preventDefault();edit.history(true)}
      else if(e.code==='KeyD'&&edit.current()){e.preventDefault();edit.duplicate()}
      return
    }
    const dir=arrows[e.code]??keys[e.code]
    if(s.mode==='inside'){
      if(dir){e.preventDefault();walk(dir)}
      return
    }
    if(e.code==='Slash'){e.preventDefault();edit.find();return}
    if(!edit.current())return
    if(e.code==='Delete'||e.code==='Backspace'){e.preventDefault();edit.remove()}
    if(e.code==='KeyR')edit.rotate(e.shiftKey?-90:90)
    if(arrows[e.code]){
      e.preventDefault()
      const [x,z]=directions[dir]
      edit.nudge(x,-z,e.shiftKey?100:10)
    }
  })
  new ResizeObserver(()=>s.resize()).observe($('#stage'))
  canvas.addEventListener('webglcontextlost',()=>{s.photo.reset(false);toast(ko.lost)})
  mode('model')
  s.render()
  $('#loading').hidden=true
}

start().catch(error=>{
  console.error(error)
  $('#loading').hidden=true
  $('#unavailable').hidden=false
})
