import * as T from 'three'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
import {N8AOPass} from 'n8ao'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

export function setup(canvas:HTMLCanvasElement) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.setClearColor(0x000000,0)
  const scene=new T.Scene()
  const pmrem=new T.PMREMGenerator(renderer)
  const room=new RoomEnvironment()
  scene.environment=pmrem.fromScene(room,.032).texture
  scene.environmentIntensity=.27
  pmrem.dispose();room.dispose()
  return {renderer,scene}
}
export function ambientOcclusion(renderer:T.WebGLRenderer, scene:T.Scene,camera:T.Camera, radius:number,high=false){
  const w=renderer.domElement.width,h=renderer.domElement.height
  if(!renderer.extensions.has('EXT_color_buffer_float'))return null
  const ao=new N8AOPass(scene,camera,w,h)
  ao.renderToScreen=true
  Object.assign(ao.configuration,{
    aoRadius:radius, intensity:3.35, distanceFalloff:1.15,
    color:new T.Color('#5b3c28'),aoSamples:high?32:16,denoiseSamples:8,denoiseRadius:8,
    transparencyAware:false, depthMips:false
  })
  if(renderer.capabilities.maxSamples>=4)ao.beautyRenderTarget.samples=4
  return ao
}

// AO까지 선형 HDR로 합성한 뒤 창밖과 직사광의 밝은 부분을 한 번만 압축한다.
export function develop(renderer:T.WebGLRenderer){
  const hdr=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const output=new FullScreenQuad(new T.ShaderMaterial({
    uniforms:{frame:{value:hdr.texture}},
    vertexShader:`
      varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frame;
      varying vec2 tex;
      void main(){
        vec3 scene=texture2D(frame,tex).rgb;
        vec3 glow=textureLod(frame,tex,4.).rgb*.62+textureLod(frame,tex,6.).rgb*.38;
        vec2 radial=tex-.5;
        scene+=max(glow-.63,vec3(0.))*.115;
        scene*=1.-.48*dot(radial,radial);
        gl_FragColor=vec4(scene,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  return (ao:N8AOPass)=>{
    hdr.setSize(renderer.domElement.width,renderer.domElement.height)
    ao.configuration.gammaCorrection=false
    ao.renderToScreen=false
    ao.render(renderer,hdr)
    renderer.setRenderTarget(null)
    output.render(renderer)
    return hdr.texture
  }
}
