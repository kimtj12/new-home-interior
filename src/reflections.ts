import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {maps} from './materials.ts'

// 창문과 맞은편 벽이 금속·유리에 실제 위치로 반영되도록 방을 바꿀 때만 환경맵을 갱신한다.
export function reflections(renderer:T.WebGLRenderer,scene:T.Scene,eye:T.PerspectiveCamera){
  const studio=scene.environment
  const probe=new T.CubeCamera(.06,eye.far,new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType}))
  let lastRoom=''
  return (room:string)=>{
    if(!renderer.extensions.has('EXT_color_buffer_float'))return
    if(!room||lastRoom!==room||renderer.shadowMap.needsUpdate){
      lastRoom=room
      scene.environment=studio
      if(!room)return
      probe.position.copy(eye.position)
      probe.update(renderer,scene)
      scene.environment=probe.renderTarget.texture
    }
  }
}

// 유리와 마루는 시점에 맞춰 반사하고, 마루의 도막 반사는 결을 따라 흐리게 한다.
export function reflectionPlane(geometry:T.BufferGeometry,floor:boolean){
  const mirror=new Reflector(geometry,{
    textureWidth:640,textureHeight:430,multisample:0,
    shader:{
      uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},grain:{value:null}},
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 projected;
        varying vec2 tex;
        void main(){
          projected=textureMatrix*vec4(position,1.);
          tex=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D tDiffuse,grain;
        varying vec4 projected;
        varying vec2 tex;
        void main(){
          vec2 coord=projected.xy/projected.w;
          ${floor?`
            float oak=texture2D(grain,tex).g;
            float amount=clamp(.115+.33*(oak-.75),.045,.165);
            vec3 reflected=textureLod(tDiffuse,coord,3.6).rgb;
            reflected+=textureLod(tDiffuse,coord+vec2(0.,.041),4.).rgb;
            reflected+=textureLod(tDiffuse,coord-vec2(0.,.041),4.).rgb;
            gl_FragColor=vec4(reflected/3.,amount);
          `:`
            vec3 reflected=textureLod(tDiffuse,coord,0.7).rgb;
            gl_FragColor=vec4(reflected,.115);
          `}
        }`
    }
  })
  const target=mirror.getRenderTarget()
  target.texture.generateMipmaps=true
  target.texture.minFilter=T.LinearMipmapLinearFilter
  const mat=mirror.material as T.ShaderMaterial
  mat.uniforms.grain.value=maps.oak
  mat.depthWrite=false;mat.transparent=true
  // 실내 카메라만 반사면을 본다. 반사 속에 다른 반사 패스가 중첩되지 않는다.
  mirror.layers.set(2)
  return mirror
}
