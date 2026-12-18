import * as T from 'three'
import {maps} from './materials.ts'
import {houseWidth} from './model.ts'

declare const DAYLIGHT:string

// 도면 기준의 채광 격자는 배치를 바꿔도 재사용한다.
function daylightVolume(){
  const data=Uint8Array.from(atob(DAYLIGHT),c=>c.charCodeAt(0))
  const texture=new T.Data3DTexture(data,128,22,84)
  texture.format=T.RGBAFormat
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// 바닥에서 위로 보이는 가장 가까운 면을 높이에 따라 세 범위로 기록한다.
// 높은 물체일수록 넓게 퍼지는 그림자를 밉맵에서 읽는다.
function contactMap(renderer:T.WebGLRenderer,scene:T.Scene){
  const target=new T.WebGLRenderTarget(2048,1280,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const camera=new T.OrthographicCamera(-8,8,5,-5,.02,2.2)
  camera.position.set(7.2,-.1,4.6)
  camera.up.set(0,0,1)
  camera.lookAt(7.2,0,4.6)
  camera.layers.set(1)
  const height=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying float h;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        h=max(p.y,0.);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying float h;
      void main(){gl_FragColor=vec4(exp(-h*vec3(28.,5.,1.2)),1.);}`
  })
  return {
    texture:target.texture,
    update(){
      const previous=renderer.getRenderTarget()
      const shadow=renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate=false
      scene.overrideMaterial=height
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(previous)
      scene.overrideMaterial=null
      renderer.shadowMap.needsUpdate=shadow
    }
  }
}

export function indirectLight(renderer:T.WebGLRenderer,scene:T.Scene){
  const contact=contactMap(renderer,scene)
  const uniforms={
    uDaylight:{value:daylightVolume()},uContact:{value:contact.texture},
    uMirror:{value:0},uSky:{value:0},uInside:{value:0}
  }
  const prepared=new WeakSet<T.Material>()
  function prepare(root:T.Group){
    root.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return
      const m=o.material
      const ground=m.map===maps.rug||m.map===maps.oak||o.userData.floor
      if(!ground&&!m.transparent)o.layers.enable(1)
      if(prepared.has(m))return
      prepared.add(m)
      m.customProgramCacheKey=()=>ground?'ground':'interior'
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms)
        shader.fragmentShader=`
          uniform highp sampler3D uDaylight;
          uniform sampler2D uContact;
          uniform float uMirror,uSky,uInside;
        `+shader.fragmentShader.replace('#include <lights_fragment_maps>',`
          #include <lights_fragment_maps>
          vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec3 n=inverseTransformDirection(geometryNormal,viewMatrix);
          vec3 q=p+n*.103;
          q.x=mix(q.x,${houseWidth/1000}-q.x,uMirror);
          n.x*=1.-2.*uMirror;
          vec4 probe=texture(uDaylight,(q+vec3(.5,.12,.5))/vec3(16.,2.64,10.5));
          vec3 sky=(probe.rgb-.5);
          float direct=max(0.,dot(n,sky)+.12*length(sky));
          irradiance+=uSky*(vec3(.84,.922,1.)*direct*2.95+vec3(.91,.856,.803)*probe.a);
          iblIrradiance*=1.-.93*uInside;
          totalEmissiveRadiance*=1.+uInside*(1.+6.*(1.-smoothstep(0.,3.,uSky)));
        `)
        if(ground)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
          #include <aomap_fragment>
          vec2 uvContact=(p.xz+vec2(.8,.4))/vec2(16.,10.);
          vec2 fromWindow=vec2(sky.x*(1.-2.*uMirror),sky.z)*uSky*.73;
          float shadow=.81*textureLod(uContact,uvContact,1.45).r
            +.49*textureLod(uContact,uvContact,3.25).g
            +.33*textureLod(uContact,uvContact,5.05).b
            +.61*textureLod(uContact,uvContact+fromWindow/vec2(16.,10.),5.87).b;
          reflectedLight.indirectDiffuse*=exp(-shadow*1.32);
          reflectedLight.directDiffuse*=exp(-shadow*.91);
          reflectedLight.indirectSpecular*=exp(-shadow);
        `)
      }
    })
  }
  return {prepare,refresh:contact.update,uniforms}
}
