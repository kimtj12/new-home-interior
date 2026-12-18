import {center,gaps,mainRooms,plan,problem,radians,roomKeys,type Item,type Layout} from './model.ts'
import {$,element,fmt,dimensionText,label,sizeText} from './ui.ts'
import ko from './ko.json' with {type:'json'}
import {type Studio,type Point} from './studio.ts'

type Tool='orbit'|'pan'|'measure'
type Pixel={x:number,y:number}
type Binding={
  data:()=>Layout,
  selected:()=>Item|undefined,
  select:(id?:string)=>void,
  drop:(item:Item)=>void,
  notify:(text:string)=>void
}
const pixel=(p:Pixel)=>p.x.toFixed(2)+','+p.y.toFixed(2)
const dot=(p:Pixel)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="3.4" fill="white" stroke-width="2"/>'
const round10=(v:number)=>Math.round(v/10)*10
export class Interaction{
  studio:Studio
  binding:Binding
  tool:Tool='orbit'
  labels=false
  measure:Point[]=[]
  hover?:Point
  preview?:Item
  busy=false
  constructor(studio:Studio,binding:Binding){
    this.studio=studio
    this.binding=binding
    this.attach()
    studio.onRender=()=>this.overlay()
  }
  setTool(tool:Tool){
    this.measure=[];this.hover=undefined
    this.tool=tool;this.studio.canvas.dataset.tool=tool
    for(const b of document.querySelectorAll('button[data-tool]'))b.classList.toggle('active',b.getAttribute('data-tool')===tool)
    if(tool==='measure')this.binding.select()
    $('#hint').textContent=tool==='measure'?ko.measureHelp:this.studio.mode==='plan'?ko.planHelp:tool==='pan'?ko.handHelp:ko.viewHelp
    this.overlay()
  }
  overlay(){
    const s=this.studio
    if(s.mode==='inside')return
    $('#scale').textContent=Math.round(s.zoom*100)+'%'
    const north=(Math.atan2(Math.sin(s.theta)-Math.cos(s.theta),(Math.sin(s.theta)+Math.cos(s.theta))*Math.sin(s.tilt))*180/Math.PI)
    $('#north').setAttribute('transform','rotate('+north+' 34 34)')
    const tags=$('#tags')
    const current=this.preview||this.binding.selected()
    if(s.mode==='plan'&&this.tool!=='measure')$('#hint').textContent=current?ko.gapHelp:ko.planHelp
    const show=this.labels && !current && this.tool!=='measure'
    if(!show && tags.childElementCount)tags.replaceChildren()
    if(show){
      if(!tags.childElementCount)for(const id of roomKeys){
        const size=dimensionText(id)
        const tag=element('div',size?'tag':'tag minor',ko.rooms[id])
        tag.dataset.room=id
        if(size)tag.append(element('small','',size.replace(' mm','')))
        tags.append(tag)
      }
      const span=Math.abs(s.project(0,0).x-s.project(14390,0).x)
      for(const tag of tags.querySelectorAll<HTMLElement>('.tag')){
        const id=tag.dataset.room as typeof roomKeys[number]
        const zPlane=s.mode==='plan'
        const rect=plan.rooms[id]
        const c=center(rect)
        const p=s.project(c.x,c.z,zPlane?0:540)
        const small=!mainRooms.some(r=>r===id)
        tag.hidden=p.x<28||p.y<38||p.x>s.width-28||p.y>s.height-28||small&&(!zPlane||span<765&&s.zoom<1.28)
        tag.style.left=p.x+'px';tag.style.top=p.y+'px'
      }
    }
    const bubble=$('#bubble')
    bubble.hidden=true
    function caption(text:string,x:number,y:number,bad=false){
      bubble.hidden=false;bubble.classList.toggle('bad',bad)
      bubble.style.left=Math.max(96,Math.min(s.width-96,x))+'px'
      bubble.style.top=Math.max(74,Math.min(s.height-20,y))+'px'
      bubble.textContent=text
    }
    const svg=$('#lines')
    let shapes=''
    if(this.tool==='measure'&&this.measure.length){
      const start=this.measure[0],end=this.measure[1]||this.hover||start
      const a=s.project(start.x,start.z),b=s.project(end.x,end.z)
      const centerX=(a.x+b.x)/2,centerY=(a.y+b.y)/2
      shapes='<g stroke="#215a49"><polyline points="'+pixel(a)+' '+pixel(b)+'" stroke-width="2.5"/>'+dot(a)+dot(b)+'</g>'
      caption(fmt(Math.hypot(start.x-end.x,start.z-end.z))+' mm',centerX,centerY-9)
    }else if(current&&this.tool!=='measure'){
      const {x,z,w,d,angle,h}=current
      const a=radians(angle)
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
        const u=(w/2+26)*i,v=(d/2+26)*j
        return [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
      })
      const base=corners.map(([cx,cz])=>s.project(cx,cz,19))
      const error=problem(current,this.binding.data().items)
      const color=error?'#ce5337':'#226d58'
      shapes='<g stroke="'+color+'"><polygon stroke-width="2" points="'+base.map(pixel).join(' ')+'" fill="'+color+'" fill-opacity=".072"/>'+base.map(dot).join('')+'</g>'
      const p=s.project(x,z)
      const text=error?ko.problems[error]:label(current)+' · '+sizeText(w,d)
      const top=Math.min(...corners.map(([cx,cz])=>s.project(cx,cz,h).y))-11
      caption(text,p.x,top,!!error)
      if(!error&&s.mode==='plan'){
        for(const gap of gaps(current,this.binding.data().items)){
          const a=s.project(gap.start.x,gap.start.z),b=s.project(gap.end.x,gap.end.z)
          const x=(a.x+b.x)/2,y=(a.y+b.y)/2
          if(Math.hypot(a.x-b.x,a.y-b.y)<37||Math.abs(x-p.x)<92&&Math.abs(y-top+12)<25)continue
          shapes+='<g stroke="#225b4d" stroke-width="1.3"><line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke-dasharray="4 3"/>'+dot(b)+'</g>'+
            '<rect x="'+(x-20)+'" y="'+(y-9)+'" width="40" height="18" rx="5" fill="#fafffc" fill-opacity=".96"/>'+
            '<text x="'+x+'" y="'+(y+3.6)+'" fill="#215345" font-family="sans-serif" font-size="10.5" font-weight="600" text-anchor="middle">'+fmt(gap.length)+'</text>'
        }
      }
    }
    if(shapes||svg.childElementCount)svg.innerHTML=shapes
  }
  private attach(){
    const s=this.studio,c=s.canvas,app=this.binding
    const active=new Map<number,Pixel>()
    let item:Item|undefined, hit:string|undefined, last:Pixel={x:0,y:0}, down=last, start:Point|null=null, dragged=false, pinch=0
    const position=(e:PointerEvent|WheelEvent)=>{
      const r=c.getBoundingClientRect()
      return {x:e.clientX-r.left,y:e.clientY-r.top}
    }
    function spread(){
      const [p,q]=[...active.values()]
      return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(p.x-q.x,p.y-q.y)}
    }
    const clearPreview=()=>{
      if(item)s.move(item)
      this.preview=undefined
      item=undefined
    }
    c.oncontextmenu=e=>e.preventDefault()
    c.onpointerdown=e=>{
      if(e.button>2)return
      c.focus({preventScroll:true})
      s.cancel()
      const p=position(e)
      active.set(e.pointerId,p)
      c.setPointerCapture(e.pointerId)
      this.busy=true
      if(active.size>1){clearPreview();pinch=spread().d;dragged=true;return}
      dragged=false;down=last=p
      start=s.floor(p.x,p.y)
      hit=this.tool==='orbit'&&e.button===0&&!e.shiftKey?s.pick(p.x,p.y):undefined
      if(s.mode==='plan'&&this.tool==='pan'&&e.button===0&&!e.shiftKey)hit=s.pick(p.x,p.y)
      item=hit?app.data().items.find(i=>i.id===hit):undefined
    }
    c.onpointermove=e=>{
      const p=position(e)
      if(!active.has(e.pointerId)){
        if(this.tool==='measure'&&this.measure.length===1){
          this.hover=s.floor(p.x,p.y)??undefined;this.overlay()
        }else if(e.pointerType==='mouse'){
          const pick=this.tool==='orbit'||(s.mode==='plan'&&this.tool==='pan')
          c.style.cursor=pick&&s.pick(p.x,p.y)?'pointer':'grab'
        }
        return
      }
      if(active.size>1){
        const before=spread()
        active.set(e.pointerId,p)
        const after=spread()
        if(s.mode!=='inside' && pinch>0){
          s.pan(after.x-before.x,after.y-before.y);s.zoomBy(after.d/pinch)
        }
        pinch=after.d
        return
      }
      active.set(e.pointerId,p)
      if(!dragged&&Math.hypot(down.x-p.x,down.y-p.y)<4)return
      const dx=p.x-last.x,dy=p.y-last.y
      if(!dragged&&item)app.select(item.id)
      dragged=true;last=p
      if(this.tool==='measure'&&start){
        if(this.measure.length!==1)this.measure=[start]
        this.hover=s.floor(p.x,p.y)??undefined;this.overlay()
        return
      }
      c.classList.add('drag')
      if(item&&start){
        const point=s.floor(p.x,p.y)
        if(!point)return
        this.preview={...item,x:round10(item.x+point.x-start.x),z:round10(item.z+point.z-start.z)}
        s.move(this.preview)
      }else if(s.mode!=='inside'&&(this.tool==='pan'||e.shiftKey||e.buttons!==1))s.pan(dx,dy)
      else s.orbit(dx,dy)
    }
    const end=(e:PointerEvent,cancel=false)=>{
      if(!active.delete(e.pointerId))return
      if(active.size){last=[...active.values()][0];return}
      this.busy=false;c.classList.remove('drag')
      if(cancel||pinch){
        clearPreview();pinch=0;this.overlay();return
      }
      if(this.tool==='measure'){
        const p=position(e),pt=s.floor(p.x,p.y)
        if(pt){
          this.measure=this.measure.length===1?[this.measure[0],pt]:[pt]
          this.hover=undefined
          $('#hint').textContent=this.measure.length===1?ko.measureNext:ko.measureAgain
          this.overlay()
        }
      }else if(this.preview&&item){
        const err=problem(this.preview,app.data().items)
        if(err){s.move(item);app.notify(ko.problems[err]+' '+ko.reverted)}
        else app.drop(this.preview)
      }else if(!dragged&&s.mode!=='inside')app.select(hit)
      this.preview=undefined;item=undefined
      this.overlay()
    }
    c.onpointerup=e=>end(e)
    c.onpointercancel=e=>end(e,true)
    c.onlostpointercapture=e=>end(e,true)
    c.addEventListener('wheel',e=>{
      e.preventDefault()
      if(this.busy)return
      if(s.mode==='inside'){s.walk(0,-Math.sign(e.deltaY)*.167);return}
      const dy=e.deltaY*(e.deltaMode===1?16:1)
      s.zoomBy(Math.exp(Math.max(-.42,Math.min(.42,-dy*(e.ctrlKey?.009:.0017)))),position(e))
    },{passive:false})
  }
}
