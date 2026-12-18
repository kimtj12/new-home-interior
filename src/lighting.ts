import * as T from 'three'
import SunCalc from 'suncalc'
import {paper,maps,random,sheer,diffuser} from './materials.ts'
import {flipX} from './model.ts'

export const lightDate='2027-09-15'
export function sunAt(time:number,date=lightDate){
  const utc=new Date(date+'T00:00:00+09:00').getTime()+time*3600000
  const {altitude,azimuth}=SunCalc.getPosition(new Date(utc),36.33,127.34)
  const angle=Math.PI/4-azimuth
  return {altitude,azimuth,vector:new T.Vector3(Math.cos(altitude)*Math.sin(angle),Math.sin(altitude),Math.cos(altitude)*Math.cos(angle))}
}
function horizon(night:boolean){
  const rng=random(224)
  const canvas=paper(4096,1024,ctx=>{
    // 펼친 파노라마의 가로·세로 각도를 맞추고, 이음매는 좌우 창 사이로 돌린다.
    const img=maps.scenery.image as HTMLImageElement
    for(let i=0;i<2;i++)ctx.drawImage(img,i*2048,319,2048,524)
    const sky=ctx.createLinearGradient(0,280,0,444)
    sky.addColorStop(0,'#76b4e4');sky.addColorStop(1,'#cbe8ff00')
    ctx.fillStyle=sky;ctx.fillRect(0,0,4096,460)
    const ground=ctx.createLinearGradient(0,690,0,838)
    ground.addColorStop(0,'#4b633600');ground.addColorStop(1,'#4b6336')
    ctx.fillStyle=ground;ctx.fillRect(0,690,4096,334)
    if(night){
      ctx.fillStyle='#0a1c39e9';ctx.fillRect(0,0,4096,1024)
      // 원경의 도시 부분에만 불빛을 넣어 낮과 밤의 산 능선이 이어지게 한다.
      for(let j=0;j<5100;j++){
        const x=4096*rng(),y=546+rng()*100+Math.cos(x*.019)*9
        const r=.36+rng()**4*1.2
        ctx.fillStyle=['#ffe2ae','#ffbd73','#d2e8ff','#ff9855'][j%4]
        ctx.globalAlpha=.07
        ctx.beginPath();ctx.arc(x,y,r*3.9,0,Math.PI*2);ctx.fill()
        ctx.globalAlpha=.24+rng()*.71
        ctx.fillRect(x,y,r,r*.91)
      }
    }else{
      const haze=ctx.createLinearGradient(0,414,0,715)
      haze.addColorStop(0,'#bbd9f50a');haze.addColorStop(.35,'#deefff6d');haze.addColorStop(1,'#d1dddb25')
      ctx.fillStyle=haze;ctx.fillRect(0,414,4096,610)
    }
  })
  canvas.repeat.y=2;canvas.offset.y=-.5;canvas.wrapT=T.ClampToEdgeWrapping
  const mat=new T.MeshBasicMaterial({map:canvas,side:T.BackSide,depthWrite:false})
  if(night)mat.color.multiplyScalar(.85)
  const sky=new T.Mesh(new T.SphereGeometry(77,80,48),mat)
  sky.position.set(7.2,1.32,4.5);sky.renderOrder=-1
  return sky
}
export function lights(scene:T.Scene,renderer:T.WebGLRenderer){
  const sky=new T.HemisphereLight('#fffcf4','#f3e4db',1.5)
  const sun=new T.DirectionalLight('#ffedd1',2.12)
  sun.castShadow=true
  sun.target.position.set(7.2,0,4.5)
  Object.assign(sun.shadow.camera,{left:-9.8,right:9.8,top:9.9,bottom:-9.9,near:1,far:52})
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,innerWidth<750?2048:4096))
  sun.shadow.normalBias=.009;sun.shadow.bias=-.00009;sun.shadow.radius=6.2
  const fill=new T.DirectionalLight('#f9f8ff',.56)
  fill.position.set(-3,3,-4)
  const rim=new T.DirectionalLight('#fff5ec',.42)
  rim.position.set(4,2,2)
  scene.add(sky,sun,sun.target,fill,rim)
  const bulbs=[[8.29,6.89,1.2],[8.31,2.3,1],[12.9,5.82,1],[1.47,7.17,.72],[4.4,7.18,.69],[3.29,4.53,.45],[9.83,4.66,.51],[12.05,2.53,.39],[3.1,3.18,.41],[4.68,1.34,.36],[13.5,1.71,.37],[.716,2.81,.36]] as const
  const local=bulbs.map(([x,z,f])=>{
    const light=new T.SpotLight('#ffcf93',0,5.8,1.52,.55,1.7)
    scene.add(light,light.target)
    return {light,x,z,f}
  })
  // 광원 수를 고정해 등을 옮기거나 복제할 때마다 셰이더가 다시 컴파일되지 않게 한다.
  const lamps=Array.from({length:4},()=>{
    const light=new T.PointLight('#ffc080',0,1.7,1.55)
    scene.add(light)
    return light
  })
  let daySky:ReturnType<typeof horizon>|undefined,nightSky:ReturnType<typeof horizon>|undefined
  return (time:number,date:string,inside:boolean,reversed:boolean,plan:boolean,sources:T.Vector3[])=>{
    const {altitude,vector}=sunAt(time,date)
    const night=T.MathUtils.clamp(1-altitude/.26,0,1)
    const late=T.MathUtils.clamp(1-altitude/.8,0,1)
    if(inside){daySky??=horizon(false);nightSky??=horizon(true);scene.add(daySky,nightSky)}
    if(daySky)daySky.visible=inside&&night<.5
    if(nightSky)nightSky.visible=inside&&night>=.5
    scene.environmentIntensity=plan?.26:inside?.94:.14
    renderer.toneMapping=inside?T.ACESFilmicToneMapping:T.NoToneMapping
    renderer.toneMappingExposure=inside?1.17:1
    sun.position.copy(sun.target.position).addScaledVector(vector,25)
    if(plan)sun.position.set(9,24,8)
    sun.color.set('#fff3de').lerp(new T.Color('#ffa653'),late)
    sun.intensity=plan?.64:(inside?5.35:2.27)*(1-night)
    sky.color.set('#f2f7ff').lerp(new T.Color('#8e9eba'),night*.89)
    sky.groundColor.set(inside?'#eddcc9':'#eee2d6')
    sky.intensity=plan?1.65:inside?.21+.19*night:1.03-.61*night
    fill.intensity=plan?.4:inside?0:.37-.28*night
    rim.intensity=inside?0:.21-.16*night
    for(const {light,x,z,f} of local){
      light.position.set(flipX(x*1000,reversed)/1000,inside?2.28:1.96,z)
      light.target.position.set(light.position.x,0,z)
      light.intensity=plan?0:((inside?.57:.26)+(inside?6.6:6.8)*night)*f
      light.color.set('#fff1dc').lerp(new T.Color('#ffc287'),night*.91)
    }
    lamps.forEach((lamp,i)=>{
      if(sources[i])lamp.position.copy(sources[i])
      lamp.intensity=inside&&sources[i]?(.13+.88*night)*sources[i].y:0
    })
    sheer.emissiveIntensity=(1-night)*.39
    diffuser.color.set('#fff8ef').lerp(new T.Color('#ffdbaf'),night).multiplyScalar(.9+3.45*night)
    if(daySky)daySky.material.color.set('#ffffff').lerp(new T.Color('#ffcf9c'),late*.61).multiplyScalar(1.72-.56*late)
    renderer.shadowMap.needsUpdate=true
    return plan?0:(inside?4.32:.73)*(1-night)
  }
}
