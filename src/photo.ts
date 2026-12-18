import * as T from 'three'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
import {GradientEquirectTexture,WebGLPathTracer} from 'three-gpu-pathtracer'
import {diffuser,paper,sheer} from './materials.ts'

const samples=64

// 실시간 화면의 구 안쪽에 입힌 파노라마를 광선 방향으로 읽는 위경도 맵으로 펼친다.
function background(map:T.Texture){
  const image=map.image as HTMLCanvasElement
  const {width:w,height:h}=image
  return paper(w,h*2,ctx=>{
    ctx.translate(w,0);ctx.scale(-1,1)
    ctx.drawImage(image,0,0,w,1,0,0,w,h/2)
    ctx.drawImage(image,0,h/2)
    ctx.drawImage(image,0,h-1,w,1,0,1.5*h,w,h/2)
  })
}

function pathScene(){
  const scene=new T.Scene(),lights=new T.Group()
  const sky=new GradientEquirectTexture(64)
  sky.topColor.set('#c2defe');sky.bottomColor.set('#84827d');sky.exponent=1
  sky.update()
  scene.environment=sky
  const panoramas=new Map<T.Texture,T.Texture>()
  const panel=new T.MeshStandardMaterial({color:'#fafafa'})
  const glass=new T.MeshPhysicalMaterial({transmission:1,roughness:.03,ior:1.46})
  const curtain=sheer.clone()
  curtain.emissiveIntensity=0
  function geometry(source:T.Scene){
    scene.clear();scene.add(lights)
    // 실시간 반사판과 가상 배경은 제외하고 현재 배치의 좌우 반전까지 보존한다.
    source.traverseVisible(o=>{
      if(!(o instanceof T.Mesh))return
      let material:T.Material=o.material
      if(material===diffuser)material=panel
      else if(!(material instanceof T.MeshStandardMaterial))return
      else if(material===sheer)material=curtain
      else if(material.transparent)material=glass
      const mesh=new T.Mesh(o.geometry,material)
      mesh.matrixAutoUpdate=false
      mesh.matrix.copy(o.matrixWorld)
      scene.add(mesh)
    })
  }
  function lighting(source:T.Scene){
    lights.clear()
    panel.emissive.copy(diffuser.color)
    for(const o of source.children){
      if(!o.visible)continue
      if(o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial&&o.material.map){
        const map=o.material.map
        if(!panoramas.has(map))panoramas.set(map,background(map))
        scene.background=panoramas.get(map)!
        scene.backgroundIntensity=o.material.color.r*.74
      }else if(o instanceof T.DirectionalLight&&o.castShadow){
        scene.environmentIntensity=.04+.91*o.intensity
        if(o.intensity>0)lights.add(o.clone())
      }else if(o instanceof T.SpotLight&&o.intensity>0){
        // 천장등의 면적을 반영해 물체와 바닥 사이 거리에 따라 그림자가 퍼지게 한다.
        const light=new T.RectAreaLight(o.color,1.95+.55*o.intensity,1.2,.72)
        light.position.copy(o.position)
        light.rotation.x=-Math.PI/2
        lights.add(light)
      }
    }
    lights.updateMatrixWorld()
  }
  return {scene,geometry,lighting}
}

// 깊이로 같은 평면을 찾고, 재질의 세부 무늬를 보존하면서 넓은 면의 조명 노이즈만 줄인다.
function denoiser(){
  const buffers=[1,2].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))
  const uniforms={
    frame:{value:null as T.Texture|null},guide:{value:null as T.Texture|null},
    depth:{value:null as T.DepthTexture|null},stride:{value:1}
  }
  const output=new FullScreenQuad(new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D frame,guide,depth;
      uniform float stride;
      varying vec2 tex;
      void main(){
        vec2 stepUV=stride/vec2(textureSize(frame,0));
        float z=texture2D(depth,tex).r;
        vec2 slope=vec2(dFdx(z),dFdy(z));
        vec3 center=texture2D(guide,tex).rgb+.025;
        vec3 base=texture2D(frame,tex).rgb;
        vec3 local=vec3(0.);
        vec4 sum=vec4(0.);
        for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
          vec2 d=vec2(x,y);
          vec2 uv=tex+d*stepUV;
          vec3 c=texture2D(frame,uv).rgb;
          vec3 surface=texture2D(guide,uv).rgb+.025;
          vec3 edge=(center-surface)/(center+surface);
          vec3 delta=(base-c)/(.3+base+c);
          float plane=abs(texture2D(depth,uv).r-z-stride*dot(slope,d));
          float w=exp(-(.32+.019*stride)*dot(d,d)-(5.+.44*stride)*dot(edge,edge)
            -max(0.,stride-2.)*dot(delta,delta)-smoothstep(1.,4.,stride)*plane*7000.);
          sum+=vec4(c,1.)*w;
          local+=surface*w;
        }
        vec3 detail=center/(local/sum.a);
        gl_FragColor=vec4(sum.rgb/sum.a*clamp(detail,.67,1.5),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  return {
    filter(renderer:T.WebGLRenderer,target:T.WebGLRenderTarget,guide:T.Texture,depth:T.DepthTexture){
      uniforms.guide.value=guide
      uniforms.depth.value=depth
      uniforms.frame.value=target.texture
      for(let pass=0;pass<5;pass++){
        uniforms.stride.value=2**pass
        const buffer=buffers[pass%2]
        buffer.setSize(target.width,target.height)
        renderer.setRenderTarget(buffer)
        output.render(renderer)
        uniforms.frame.value=buffer.texture
      }
      // 넓은 간격으로 표본을 뽑을 때 조명 주변에 남는 줄무늬를 마지막에 한 픽셀 간격으로 정리한다.
      uniforms.stride.value=1
      renderer.setRenderTarget(null)
    },
    output
  }
}

function createTracer(renderer:T.WebGLRenderer){
  const tracer=new WebGLPathTracer(renderer)
  tracer.renderToCanvas=false
  tracer.renderDelay=0
  tracer.bounces=5
  tracer.filterGlossyFactor=.6
  return {tracer,model:pathScene(),denoise:denoiser()}
}

export class PhotoMode {
  onChange?:(percent:number|null)=>void
  onError?:()=>void
  geometryDirty=true
  lightDirty=true
  private timer=0
  private frame=0
  private resources?:ReturnType<typeof createTracer>
  private percent:number|null=null

  get enabled(){return this.percent!==null}
  private progress(percent:number|null){
    if(this.percent===percent)return
    this.percent=percent
    this.onChange?.(percent)
  }
  reset(enabled=this.enabled){
    clearTimeout(this.timer)
    cancelAnimationFrame(this.frame)
    this.progress(enabled?0:null)
  }
  start(renderer:T.WebGLRenderer,source:T.Scene,eye:T.PerspectiveCamera,guide:T.Texture,depth:T.DepthTexture){
    if(!this.enabled)return
    let first=true
    // 1프레임에 한 타일씩 그리고, 완성된 표본만 화면과 저장에 사용한다.
    const sample=()=>{
      try{
        const {tracer,model,denoise}=this.resources??=createTracer(renderer)
        if(first){
          first=false
          const {width,height}=renderer.domElement
          tracer.tiles.set(Math.ceil(width/490),Math.ceil(height/490))
          if(this.geometryDirty)model.geometry(source)
          if(this.lightDirty)model.lighting(source)
          if(this.geometryDirty)tracer.setScene(model.scene,eye)
          else{
            if(this.lightDirty){
              tracer.updateLights()
              tracer.updateMaterials()
              tracer.updateEnvironment()
            }
            tracer.updateCamera()
          }
          this.geometryDirty=this.lightDirty=false
        }
        tracer.renderSample()
        if(tracer.samples>=2&&Number.isInteger(tracer.samples)){
          denoise.filter(renderer,tracer.target,guide,depth)
          denoise.output.render(renderer)
          if(!this.percent){
            const gl=renderer.getContext()
            if(gl.getError()!==gl.NO_ERROR)throw new Error('Path tracing failed on this GPU')
          }
          this.progress(Math.floor(100*tracer.samples/samples))
        }
        if(tracer.samples<samples)this.frame=requestAnimationFrame(sample)
      }catch(error){
        console.warn('Path tracing unavailable',error)
        this.reset(false)
        renderer.setRenderTarget(null)
        this.onError?.()
      }
    }
    this.timer=window.setTimeout(sample,350)
  }
  present(renderer:T.WebGLRenderer){
    if(!this.percent||!this.resources)return false
    this.resources.denoise.output.render(renderer)
    return true
  }
}
