import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {plan,center} from './model.ts'
import {finish,artwork,fabric,paper,chrome,black,sheer,diffuser} from './materials.ts'
import {mesh,box,group,surface,combine,rod,picture} from './geometry.ts'
import {reflectionPlane} from './reflections.ts'
import {fixtures} from './fixtures.ts'

const ceiling=plan.estimatedHeight/1000
export type Cut='model'|'low'|'full'|'plan'
const glass=new T.MeshStandardMaterial({color:'#b5d5e0',roughness:.08,metalness:.023,transparent:true,opacity:.028,depthWrite:false,side:T.DoubleSide})
export function ground() {
  const texture=paper(2048,2048,ctx=>{
    const grad=ctx.createRadialGradient(1024,1150,0,1024,1024,1390)
    grad.addColorStop(0,'#f9f7f3');grad.addColorStop(.45,'#efede8');grad.addColorStop(1,'#e5e3df')
    ctx.fillStyle=grad;ctx.fillRect(0,0,2048,2048)
    ctx.save();ctx.translate(1024,1024)
    ctx.beginPath()
    for(const [x,z] of plan.outline)ctx.lineTo((x-7200)*.064,(z-4580)*.064)
    ctx.closePath();ctx.fillStyle='#aba194'
    for(const [blur,alpha,offset] of [[85,.22,23],[34,.3,14],[10,.22,3]]){
      ctx.shadowBlur=blur
      ctx.shadowColor='rgba(48,35,18,'+alpha+')';ctx.shadowOffsetX=offset*.48;ctx.shadowOffsetY=offset
      ctx.fill()
    }
    ctx.restore()
  })
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  const g=new T.Group()
  surface(g,new T.MeshBasicMaterial({map:texture}),32,32,7.2,-.258,4.58,1,1,true)
  const underneath=surface(g,new T.MeshBasicMaterial({color:'#e5e3df'}),340,340,7.2,-.263,4.58,1,1,true)
  underneath.receiveShadow=false
  return g
}
function floors(g:T.Group) {
  const outline=new T.Shape(plan.outline.map(([x,z])=>new T.Vector2(x/1000,-z/1000)))
  const geo=new T.ExtrudeGeometry(outline,{depth:.232,bevelEnabled:false})
  mesh(g,geo,'#d1c6b4',0,-.242,0).rotation.x=-Math.PI/2
  const top=new T.ShapeGeometry(outline),uv=top.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.84,uv.getY(i)/3.84)
  mesh(g,top,finish('#fffaf3','oak',.63),0,0,0).rotation.x=-Math.PI/2
  const reflection=reflectionPlane(top,true)
  reflection.rotation.x=-Math.PI/2
  reflection.position.y=.001
  g.add(reflection)
  function tiled([x,z,r,b]:number[],key:string,size:number,y=.004){
    const w=(r-x)/1000,d=(b-z)/1000
    surface(g,finish('#ffffff',key+'Grid',.56),w,d,(x+r)/2000,y,(z+b)/2000,w/size,d/size,true)
  }
  const R=plan.rooms
  tiled(R.entry,'foyer',2.4)
  tiled([0,1050,1610,2210],'foyer',2.4)
  tiled([1840,0,6300,1690],'balcony',1.2)
  tiled([3730,1689,5760,2590],'balcony',1.2)
  tiled(R.bath1,'bathFloor',1.2);tiled(R.bath2,'bathFloor',1.2)
  for(const r of [R.outdoor,R.balcony,R.escape])tiled(r,'balcony',1.2)
  box(g,'#bbad98',1.21,.055,.094,.605,.031,3.999,.006)
  for(const [x,z] of [[2.52,5.31],[5.39,5.31],[3.14,3.94],[10.67,4.52],[12.81,3.44]]){
    const v=x>10
    box(g,'#d8cdbc',v?.24:.834,.014,v?.844:.19,x,.007,z)
  }
}
function wallHeight(cut:Cut,x:number,z:number){
  if(cut==='full')return ceiling
  if(cut==='plan')return .135
  if(cut==='low')return .32
  if(z>=7.61)return .44
  if(z<.03)return 1.64
  if((x<0||x>14.39)&&z>3.55)return .98
  return 1.16
}
function walls(g:T.Group,cut:Cut){
  const paint=finish('#fcfbf8','wall',.95),trim=finish('#ffffff','trim')
  const cap=cut==='plan'?'#423d37':'#938b81'
  for(const [l,t,r,b] of plan.walls){
    const w=(r-l)/1000,d=(b-t)/1000,x=(l+r)/2000,z=(t+b)/2000
    const h=wallHeight(cut,x,z)
    box(g,paint,w,h,d,x,h/2,z)
    if(cut!=='full')box(g,cap,w,.026,d,x,h+.012,z)
    box(g,trim,w+.024,.07,d+.024,x,.035,z)
    if(cut==='full'){
      box(g,trim,w+.02,.026,d+.02,x,h-.012,z)
      box(g,'#b3aca2',w+.017,.004,d+.017,x,h-.026,z)
    }
  }
  const artH=wallHeight(cut,10.68,6.2)
  surface(g,finish('#fff','featureGrid',.51),3.78,artH,10.532,artH/2,6.94,3.78/4.8,artH/2.4).rotation.y=-Math.PI/2
  if(cut==='full'){
    box(g,finish('#fff','ceiling'),15.22,.176,9.9,7.2,ceiling+.09,4.6)
    picture(g,artwork(0),6.179,1.512,6.831,1.705,.962,Math.PI/2)
    picture(g,artwork(1),14.358,1.615,5.454,.569,.70,-Math.PI/2)
    picture(g,artwork(2),14.358,1.615,6.101,.569,.70,-Math.PI/2)
    picture(g,artwork(2),3.184,1.595,6.926,.789,.82,Math.PI/2)
    picture(g,artwork(1),13.38,1.526,4.051,.849,.887)
    picture(g,artwork(2),4.226,1.506,5.432,.69,.59)
    picture(g,artwork(0),1.183,1.497,5.438,.621,.79)
    picture(g,artwork(1),4.031,1.48,5.172,.658,.71,Math.PI)
    for(const id of ['living','bed1','bed2','bed3','kitchen','bath1','bath2','utility','entry','dress'] as const){
      const {x,z}=center(plan.rooms[id])
      const w=id==='living'?1.44:id==='kitchen'?1.97:.642
      const d=id==='kitchen'?.156:id==='living'?.902:.48
      box(g,'#a7a49e',w-.053,.018,d-.053,x/1000,ceiling-.008,z/1000,.004)
      box(g,'#eeede9',w,.024,d,x/1000,ceiling-.024,z/1000,.005)
      box(g,diffuser,w-.022,.005,d-.022,x/1000,ceiling-.036,z/1000,.002)
    }
    for(let x=.61;x<11;x+=1.91)box(g,diffuser,.107,.02,.107,x,ceiling-.012,4.507,.009)
  }
}
function curtain(g:T.Group,x:number,z:number,w:number){
  const cloth=fabric('#d9cfc0')
  cloth.side=T.DoubleSide
  box(g,'#aba59b',w+.42,.024,.142,x,ceiling-.012,z-.307)
  box(g,'#f8f6ee',w+.47,.079,.028,x,ceiling-.039,z-.401,.004)
  for(const side of [-1,1])for(const voile of [false,true]){
    const geo=new T.PlaneGeometry(1,1,116,32)
    const pos=geo.attributes.position,colors=[]
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+.5,v=.5-pos.getY(i)
      const wave=u*(voile?42:35)+.7*Math.sin(u*8+side)+v*Math.sin(10*u+side)*1.22
      const fold=Math.sin(wave)+.17*Math.sin(wave*2+.35)+.14*Math.cos(16*u-1.7*v)
      const spread=(voile?Math.min(w*.298,.84):.441)*(1+.1*v*v+.044*Math.sin(3*v+side))
      const edge=voile?.092:.212
      const offset=(voile?.027:.039)*fold+.005*Math.sin(6*v+wave*.27)
      pos.setXYZ(i,x+side*(w/2+edge-u*spread),ceiling-.029-v*(ceiling-.044)+v*v*.009*fold,
        z-(voile?.249:.355)+offset)
      if(voile){
        const hem=v>.96||v<.035||u>.987
        const density=.34+.32*Math.abs(Math.cos(wave))+(hem?.19:0)
        const light=.7+.28*fold
        colors.push(light,light,light,density)
      }
    }
    geo.computeVertexNormals()
    if(voile)geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    mesh(g,geo,voile?sheer:cloth)
  }
}
function sash(g:T.Group,x:number,z:number,w:number,d:number,low:number,h:number,count:number){
  const trim=finish('#f9f9f6','',.35),rubber=finish('#605f5a','',.6)
  const front=z>4?-1:1,y=(h+low)/2
  const a=group(g,x,0,z,front<0?Math.PI:0)
  for(const sign of [-1,1]){
    const rail=y+sign*((h-low)/2-.036)
    box(a,trim,w,.06,d*.76,0,rail,0,.004)
    for(const dz of [.031,.105])box(a,chrome(),w,.012,.009,0,rail-sign*.033,dz,.003)
  }
  for(let i=0;i<count;i++){
    const span=w/count,px=(i+.5)*span-w/2
    const panel=group(a,px,y,i%2?.016:.071)
    for(const sign of [-1,1]){
      const height=h-low-.105
      box(panel,trim,.043,height,.058,sign*(span/2-.015),0,0,.004)
      box(panel,rubber,.009,height-.079,.022,sign*(span/2-.039),0,0)
      box(panel,trim,span-.052,.044,.058,0,sign*(height/2-.022),0,.004)
      box(panel,rubber,span-.077,.009,.026,0,sign*(height/2-.046),0)
    }
    if(i===0||i===count-1){
      const handle=(i===0?1:-1)*(span/2-.016)
      box(panel,chrome(),.024,.135,.017,handle,0,.036,.006)
      box(panel,trim,.025,.021,.056,handle,.035,.06,.006)
      box(panel,trim,.023,.176,.026,handle,-.042,.089,.01)
    }
  }
}
function windows(g:T.Group,cut:Cut) {
  const trim=finish('#f8f5ed'), track=finish('#aaafa9','',.39,.32)
  for(const [l,t,r,b,sill,head] of plan.windows){
    const x=(l+r)/2000,z=(t+b)/2000,w=(r-l)/1000,d=(b-t)/1000
    const limit=wallHeight(cut,x,z)
    const h=cut==='full'?head/1000:Math.min(limit,head/1000)
    const low=cut==='full'?sill/1000:Math.min(sill/1000,h*.28)
    const y=(h+low)/2
    box(g,'#ede9dc',w,low,d,x,low/2,z)
    box(g,trim,w,.062,d+.028,x,low,z,.008)
    box(g,track,w,.021,d*.65,x,low+.032,z)
    if(cut==='full'){
      box(g,'#f4f3ed',w,ceiling-h,d,x,(ceiling+h)/2,z)
      box(g,trim,w,.064,d*.63,x,h,z)
      if(t===8840||t===7620)curtain(g,x,z,w)
    }else if(t<0)box(g,trim,w,.054,d*.55,x,h,z)
    const count=w>2?3:2
    if(cut==='full')sash(g,x,z,w,d,low,h,count)
    for(let j=0;j<=count;j++){
      const px=l/1000+w*j/count
      if(cut!=='full'||j===0||j===count)box(g,trim,j===0||j===count?.076:.052,h-low,d*.56,px,y,z)
      if(j<count)box(g,glass,w/count-.051,h-low-.03,.026,px+w/count/2,y,z)
    }
    if(cut!=='full')box(g,trim,w,.023,d*.34,x,h,z)
  }
}
function doors(g:T.Group,cut:Cut){
  const full=cut==='full'
  const trim=finish('#fffcf5','trim')
  const dh=full?2.18:cut==='plan'?.105:cut==='low'?.284:1.14
  for(const [l,t,r,b] of plan.doors){
    const w=Math.hypot(r-l,b-t)/1000
    const a=group(g,l/1000,0,t/1000,Math.atan2(b-t,l-r))
    for(const j of [0,1])box(a,trim,.068,dh,.198,-w*j,dh/2,0,.008)
    if(full){
      box(a,trim,w,.065,.18,-w/2,dh,0)
      box(a,'#f1eee5',w,ceiling-dh,.147,-w/2,(ceiling+dh)/2,0)
    }
    const leaf=group(a,-.034,0,0,full?1.49:.963)
    box(leaf,trim,w-.075,dh-.051,.044,-(w-.075)/2,dh/2,0,.007)
    const handleY=Math.min(.953,dh*.79)
    rod(leaf,chrome(),.022,[-w+.145,handleY,-.078],[-w+.145,handleY,.078])
    for(const s of [-1,1])rod(leaf,chrome(),.014,[-w+.145,handleY,.075*s],[-w+.245,handleY,.075*s])
  }
  const frontH=full?2.195:dh
  box(g,'#474747',.119,frontH,1.054,-.156,frontH/2,3.075,.012)
  if(full)box(g,'#eeeada',.38,ceiling-frontH,1.05,-.19,(ceiling+frontH)/2,3.075)
  if(dh>1){
    box(g,black(),.044,.296,.061,-.078,.95,3.442,.009)
    box(g,chrome(),.034,.037,.154,-.046,.969,3.392,.009)
  }
}
export function architecture(root:T.Group){
  const slab=group(root)
  floors(slab)
  slab.traverse(o=>{o.userData.floor=true})
  const builtins=fixtures(root)
  const cuts=new Map<Cut,T.Group>()
  function display(cut:Cut){
    let g=cuts.get(cut)
    if(!g){
      g=group(root)
      walls(g,cut);windows(g,cut);doors(g,cut)
      combine(g)
      if(cut==='full'){
        g.children.forEach(o=>{if(o instanceof T.Mesh&&o.material===sheer)o.renderOrder=2})
        // 같은 외벽의 창은 반사용 카메라 하나를 공유한다.
        const panes=new Map<number,T.BufferGeometry[]>()
        for(const [l,t,r,b,sill,head] of plan.windows){
          const z=t<0?-.159:(t+b)/2000-.016
          const shape=new T.PlaneGeometry((r-l)/1000,(head-sill)/1000)
          shape.translate((z>0?-1:1)*(l+r)/2000,(sill+head)/2000,0)
          const list=panes.get(z)??[]
          list.push(shape);panes.set(z,list)
        }
        for(const [z,list] of panes){
          const pane=reflectionPlane(mergeGeometries(list),false)
          pane.position.z=z
          if(z>0)pane.rotation.y=Math.PI
          pane.renderOrder=1
          g.add(pane)
        }
      }
      cuts.set(cut,g)
    }
    for(const [mode,obj]of cuts)obj.visible=mode===cut
    builtins(cut)
  }
  return display
}
