import * as T from 'three'
import {reflections} from './reflections.ts'
import {indirectLight} from './indirect.ts'
import {ambientOcclusion,develop,setup} from './renderer.ts'
import {architecture, ground, type Cut} from './architecture.ts'
import {center, diningTables, flipX, roomAt, roomKeys, plan, houseWidth,type Item,type Layout,type Room,type Space} from './model.ts'
import {furniture,place} from './furniture.ts'
import {lightDate,lights} from './lighting.ts'
import {freeGeometry} from './geometry.ts'
import {PhotoMode} from './photo.ts'

export type Mode='model'|'plan'|'inside'
export type Point={x:number,z:number}
const eyePoints:Record<Room,number[]>={
  living:[8330,4510,8350,8340],kitchen:[8490,5560,8290,1860],bed1:[11150,4700,13250,6050],
  bed2:[5300,5790,4230,7160],bed3:[2510,5630,1200,7480],
  bath1:[3100,3835,3560,2650],bath2:[12560,3480,11800,2300],
  utility:[5420,390,4200,1690],hall:[5270,4620,1100,4650],entry:[575,4000,575,2540],
  dress:[13270,2490,13480,790],balcony:[11065,8750,12600,8440],
  escape:[13300,8500,14200,9400],outdoor:[1360,510,120,570]
}
const clamp=T.MathUtils.clamp
export class Studio {
  canvas:HTMLCanvasElement
  scene:T.Scene
  renderer:T.WebGLRenderer
  camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
  eye=new T.PerspectiveCamera(67,1,.032,110)
  root=new T.Group()
  models=new Map<string,{key:string,group:T.Group}>()
  ray=new T.Raycaster()
  projection=new T.Plane(new T.Vector3(0,1,0),0)
  mode:Mode='model'
  space:Space='all'
  cut:Cut='model'
  hour=14.5
  date=lightDate
  reversed=true
  theta=.314
  tilt=.922
  yaw=0
  pitch=-.18
  zoom=1
  point=new T.Vector3(7.2,.59,4.54)
  width=0
  height=0
  onRender=()=>{}
  photo=new PhotoMode()
  private mat=ground()
  private updateWalls:(cut:Cut)=>void
  private updateLights:ReturnType<typeof lights>
  private passes=new Map<T.Camera,ReturnType<typeof ambientOcclusion>>()
  private reflect:ReturnType<typeof reflections>
  private indirect:ReturnType<typeof indirectLight>
  private develop:ReturnType<typeof develop>
  private contactDirty=true
  private frame=0
  private tweener=0
  private diningTableInKitchen=false
  private get cam(){return this.mode==='inside'?this.eye:this.camera}

  constructor(canvas:HTMLCanvasElement) {
    this.canvas=canvas
    const {scene,renderer}=setup(canvas)
    this.scene=scene;this.renderer=renderer
    renderer.shadowMap.autoUpdate=false
    scene.add(this.root,this.mat)
    this.reflect=reflections(renderer,scene,this.eye)
    if(renderer.extensions.has('EXT_color_buffer_float'))this.eye.layers.enable(2)
    this.indirect=indirectLight(renderer,scene)
    this.develop=develop(renderer)
    this.updateLights=lights(scene,renderer)
    this.updateWalls=architecture(this.root)
    this.resize()
  }
  resize(){
    this.width=Math.max(1,this.canvas.clientWidth)
    this.height=Math.max(1,this.canvas.clientHeight)
    const dpr=Math.min(Math.max(devicePixelRatio,1.35),2.1,Math.sqrt(3900000/(this.width*this.height)))
    const w=Math.ceil(this.width*dpr),h=Math.ceil(this.height*dpr)
    this.renderer.setSize(w,h,false)
    for(const pass of this.passes.values())pass?.setSize(w,h)
    this.eye.aspect=this.width/this.height
    this.eye.fov=clamp(69/Math.pow(this.eye.aspect/1.45,.33),57,88)
    this.eye.updateProjectionMatrix()
    this.draw()
  }
  sync(layout:Layout) {
    this.photo.geometryDirty=true
    this.diningTableInKitchen=layout.items.some(i=>
      diningTables.some(k=>k===i.kind)&&roomAt(i.x,i.z)==='kitchen')
    const changed=this.reversed!==layout.reversed
    this.reversed=layout.reversed
    this.root.position.x=this.reversed?houseWidth/1000:0
    this.root.scale.x=this.reversed?-1:1
    this.mat.position.x=this.root.position.x
    this.mat.scale.x=this.root.scale.x
    for(const [id,{group}]of this.models)if(!layout.items.some(i=>i.id===id)){
      group.removeFromParent();freeGeometry(group);this.models.delete(id)
    }
    for(const i of layout.items){
      const key=i.kind+i.color
      const model=this.models.get(i.id)
      if(model?.key===key)place(model.group,i)
      else {
        if(model){model.group.removeFromParent();freeGeometry(model.group)}
        const group=furniture(i)
        this.root.add(group);this.models.set(i.id,{key,group})
      }
    }
    if(changed)this.focus(this.space,false)
    this.contactDirty=true
    this.lighting()
  }
  move(i:Item) {
    this.photo.geometryDirty=true
    const group=this.models.get(i.id)?.group
    if(group)place(group,i)
    this.contactDirty=true
    this.renderer.shadowMap.needsUpdate=true
    this.draw()
  }
  lighting(){
    this.photo.lightDirty=true
    const {uniforms}=this.indirect
    uniforms.uInside.value=Number(this.mode==='inside')
    uniforms.uMirror.value=Number(this.reversed)
    const sources:T.Vector3[]=[]
    if(this.mode==='inside'){
      for(const {group} of this.models.values())for(const o of group.children){
        if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||!o.material.emissive.getHex())continue
        const geometry:T.BufferGeometry=o.geometry
        if(!geometry.boundingSphere)geometry.computeBoundingSphere()
        sources.push(o.localToWorld(geometry.boundingSphere!.center.clone()))
      }
      sources.sort((a,b)=>a.distanceToSquared(this.eye.position)-b.distanceToSquared(this.eye.position))
    }
    uniforms.uSky.value=this.updateLights(this.hour,this.date,this.mode==='inside',this.reversed,this.mode==='plan',sources)
    this.draw()
  }
  setMode(mode:Mode){
    if(mode!=='inside')this.photo.reset(false)
    this.mode=mode
    this.contactDirty=true
    this.mat.visible=mode!=='inside'
    this.updateWalls(mode==='plan'?'plan':mode==='inside'?'full':this.cut)
    this.focus(this.space,false)
    this.lighting()
  }
  worldX(x:number){return flipX(x,this.reversed)/1000}
  private distanceFit(){
    const aspect=this.width/this.height
    const theta=this.mode==='plan'?0:this.theta
    const w=Math.abs(15.2*Math.cos(theta))+Math.abs(9.89*Math.sin(theta))
    const d=Math.abs(15.2*Math.sin(theta))+Math.abs(9.89*Math.cos(theta))
    const v=this.mode==='plan'?d:d*Math.sin(this.tilt)+(this.cut==='full'?2.77:1.91)*Math.cos(this.tilt)
    const margin=this.mode==='plan'?clamp(1-(this.height<540?130:215)/this.height,.48,.83):this.height<540?.77:.815
    return Math.max(w/(.932*aspect),v/margin)
  }
  focus(space:Space,animate=true) {
    this.cancel()
    if(this.mode==='inside'){
      if(space==='all')space='living'
      // 긴 상판과 라운지체어 사이가 함께 보이도록 주방 옆 통로에서 바라본다.
      const diningView=space==='kitchen'&&this.diningTableInKitchen
      const [x,z,x2,z2]=diningView?[6490,5310,8280,4210]:eyePoints[space]
      this.eye.position.set(this.worldX(x),diningView?1.41:1.29,z/1000)
      this.yaw=Math.atan2(this.worldX(x)-this.worldX(x2),(z-z2)/1000)
      this.pitch=diningView?-.28:space==='bath1'||space==='bath2'?-.32:space==='balcony'?-.04:0
      this.space=space;this.draw();return
    }
    const to=new T.Vector3(7.2,this.mode==='plan'?0:.546,4.515)
    let nextZoom=1
    const nextTilt=this.mode==='plan'?Math.PI/2:space==='all'?.927:1.04
    const nextTheta=this.mode==='plan'?0:space==='all'?.285:.238
    if(space!=='all'){
      const r=plan.rooms[space],{x,z}=center(r)
      to.set(this.worldX(x),this.mode==='plan'?0:.46,z/1000)
      const h=Math.max(3.49,(r[3]-r[1])/1000+1.48,(r[2]-r[0]+1450)/1000*this.height/this.width)
      const theta=this.theta,tilt=this.tilt
      this.theta=nextTheta;this.tilt=nextTilt
      nextZoom=clamp(this.distanceFit()/(h*1.34),1,6.8)
      this.theta=theta;this.tilt=tilt
    }
    this.space=space
    const start=performance.now(),from=this.point.clone(),zoom=this.zoom,initialTilt=this.tilt
    const a=this.theta-Math.round((this.theta-nextTheta)/Math.PI/2)*Math.PI*2
    const duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?368:0
    const step=(time:number)=>{
      const t=duration?clamp((time-start)/duration,0,1):1
      const k=1-(1-t)**3
      this.point.lerpVectors(from,to,k)
      this.zoom=T.MathUtils.lerp(zoom,nextZoom,k)
      this.theta=T.MathUtils.lerp(a,nextTheta,k);this.tilt=T.MathUtils.lerp(initialTilt,nextTilt,k)
      this.draw()
      if(t<1)this.tweener=requestAnimationFrame(step)
    }
    step(start)
  }
  cancel(){cancelAnimationFrame(this.tweener)}
  zoomBy(factor:number,at?:{x:number,y:number}){
    this.cancel()
    const before=at?this.floor(at.x,at.y):null
    this.zoom=clamp(this.zoom*factor,.62,9)
    this.position()
    if(before&&at){
      const after=this.floor(at.x,at.y)
      if(after)this.offset(before.x-after.x,before.z-after.z)
    }
    this.draw()
  }
  offset(dx:number,dz:number){
    this.point.x=clamp(this.point.x+(this.reversed?-dx:dx)/1000,-.85,15.25)
    this.point.z=clamp(this.point.z+dz/1000,-.8,10)
    this.draw()
  }
  pan(dx:number,dy:number) {
    const scale=(this.camera.top-this.camera.bottom)/this.height
    const u=-dx*scale,v=-dy*scale/Math.max(Math.sin(this.tilt),.25)
    this.offset((this.reversed?-1:1)*1000*(u*Math.cos(this.theta)+v*Math.sin(this.theta)),1000*(v*Math.cos(this.theta)-u*Math.sin(this.theta)))
  }
  orbit(dx:number,dy:number){
    this.cancel()
    if(this.mode==='inside'){
      this.yaw+=dx*.0044;this.pitch=clamp(this.pitch+dy*.0044,-1.13,1.02)
    }else if(this.mode==='plan')this.pan(dx,dy)
    else {
      this.theta-=dx*.0058;this.tilt=clamp(this.tilt+dy*.005,.194,1.549)
    }
    this.draw()
  }
  walk(right:number,forward:number){
    if(this.mode!=='inside')return
    const p=this.eye.position.clone()
    p.x+=Math.cos(this.yaw)*right-Math.sin(this.yaw)*forward
    p.z-=Math.sin(this.yaw)*right+Math.cos(this.yaw)*forward
    const x=flipX(p.x*1000,this.reversed),z=p.z*1000
    const margin=114
    const obstacles=[...plan.walls,...plan.windows,...Object.entries(plan.fixed).filter(([name])=>!name.startsWith('bath')).map(([,r])=>r)]
    if(x<margin||x>houseWidth-margin||z<margin||z>8840-margin||
       obstacles.some(([l,t,r,b])=>x>l-margin&&x<r+margin&&z>t-margin&&z<b+margin))return
    this.eye.position.copy(p);this.draw()
  }
  private position(){
    if(this.mode==='inside'){
      this.eye.rotation.set(this.pitch,this.yaw,0,'YXZ')
      // 건물 사진처럼 수직선을 유지한 채 바닥 쪽으로 구도를 옮긴다.
      this.eye.projectionMatrix.elements[9]=this.pitch<-.92?0:-.185*Math.min(1,(.92+this.pitch)*2)
      this.eye.projectionMatrixInverse.copy(this.eye.projectionMatrix).invert()
      this.eye.updateMatrixWorld()
      return
    }
    const half=this.distanceFit()/this.zoom/2
    const camera=this.camera
    camera.top=half;camera.bottom=-half
    camera.right=half*this.width/this.height;camera.left=-camera.right
    const c=Math.cos(this.tilt)
    camera.position.set(Math.sin(this.theta)*c,Math.sin(this.tilt),Math.cos(this.theta)*c)
      .multiplyScalar(34).add(this.point)
    camera.up.set(0,this.mode==='plan'?0:1,this.mode==='plan'?-1:0)
    camera.lookAt(this.point)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  project(x:number,z:number,y=0){
    const p=new T.Vector3(this.worldX(x),y/1000,z/1000).project(this.cam)
    return {x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2}
  }
  private setRay(x:number,y:number){
    this.ray.setFromCamera(new T.Vector2(x*2/this.width-1,1-y*2/this.height),this.cam)
  }
  floor(x:number,y:number):Point|null{
    this.setRay(x,y)
    const p=this.ray.ray.intersectPlane(this.projection,new T.Vector3())
    return p?{x:flipX(p.x*1000,this.reversed),z:p.z*1000}:null
  }
  pick(x:number,y:number){
    if(this.mode==='inside')return
    this.setRay(x,y)
    const hit=this.ray.intersectObjects(Array.from(this.models.values(),m=>m.group),true)[0]
    return hit?.object.parent?.name
  }
  draw(){
    if(this.frame)return
    if(this.photo.enabled)this.photo.reset()
    this.frame=requestAnimationFrame(()=>{this.frame=0;this.render()})
  }
  render(){
    this.position()
    if(this.contactDirty){
      this.indirect.prepare(this.root)
      this.indirect.refresh()
      this.contactDirty=false
    }
    this.reflect(this.mode==='inside'?this.viewRoom():'')
    let ao=this.passes.get(this.cam)
    if(ao===undefined){
      ao=ambientOcclusion(this.renderer,this.scene,this.cam,.514,this.mode==='inside'&&this.width>800)
      this.passes.set(this.cam,ao)
    }
    if(ao){
      ao.configuration.aoRadius=this.mode==='inside'?.422:this.mode==='plan'?.35:.64
      ao.configuration.intensity=this.mode==='inside'?3.38:this.mode==='plan'?2.58:4.12
      if(this.mode==='inside'){
        const guide=this.develop(ao)
        this.photo.start(this.renderer,this.scene,this.eye,guide,ao.beautyRenderTarget.depthTexture!)
      }else ao.render(this.renderer)
    }else this.renderer.render(this.scene,this.cam)
    this.onRender()
  }
  viewRoom(){
    if(this.mode!=='inside')return this.space
    const x=flipX(this.eye.position.x*1000,this.reversed),z=this.eye.position.z*1000
    return roomKeys.find(id=>{const [l,t,r,b]=plan.rooms[id];return x>=l&&x<=r&&z>=t&&z<=b})??this.space
  }
}
