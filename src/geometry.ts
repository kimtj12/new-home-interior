import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {finish,fabric,shade,black,walnut,random} from './materials.ts'

export type Paint=string|T.Material
type Point=[number,number,number]
const plainBox=new T.BoxGeometry()
const ball=new T.SphereGeometry(1,20,14)
const unitRod=new T.CylinderGeometry(1,1,1,16)
export function group(parent:T.Object3D,x=0,y=0,z=0,rotation=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g)
  return g
}
export function mesh(g:T.Object3D, geo:T.BufferGeometry,paint:Paint,x=0,y=0,z=0){
  const mat=typeof paint==='string'?finish(paint):paint
  const m=new T.Mesh(geo,mat)
  m.castShadow=!mat.transparent;m.receiveShadow=true
  m.position.set(x,y,z);g.add(m)
  return m
}
export function box(g:T.Object3D,mat:Paint,w:number,h:number,d:number,x:number,y:number,z:number,r=0){
  const geo=r ? new RoundedBoxGeometry(w,h,d, r>.045?3:1, Math.min(r,w/2,h/2,d/2)) : plainBox
  const m=mesh(g,geo,mat,x,y,z)
  if(!r)m.scale.set(w,h,d)
  return m
}
export function oval(g:T.Object3D,mat:Paint,w:number,h:number,d:number,x:number,y:number,z:number){
  const m=mesh(g,ball,mat,x,y,z)
  m.scale.set(w/2,h/2,d/2)
  return m
}
export function cylinder(g:T.Object3D,mat:Paint,top:number,bottom:number,h:number,x:number,y:number,z:number,segments=32){
  return mesh(g,new T.CylinderGeometry(top,bottom,h,segments),mat,x,y,z)
}
export function ring(g:T.Object3D,mat:Paint,r:number,t:number,x:number,y:number,z:number){
  const m=mesh(g,new T.TorusGeometry(r,t,8,40),mat,x,y,z)
  m.rotation.x=Math.PI/2
  return m
}
export function rod(g:T.Object3D,mat:Paint,r:number,from:Point,to:Point){
  const a=new T.Vector3(...from),b=new T.Vector3(...to)
  const m=mesh(g,unitRod,mat)
  m.position.lerpVectors(a,b,.5)
  m.scale.set(r,a.distanceTo(b),r)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return m
}
export function tube(g:T.Object3D,mat:Paint,r:number,points:Point[],closed=false){
  return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed),Math.max(12,points.length*3),r,7,closed),mat)
}
export function surface(g:T.Object3D,mat:Paint,w:number,h:number,x:number,y:number,z:number,u=1,v=1,horizontal=false){
  const geo=new T.PlaneGeometry(w,h)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)
  const plane=mesh(g,geo,mat,x,y,z)
  if(horizontal)plane.rotation.x=-Math.PI/2
  plane.castShadow=false
  return plane
}
export function vase(g:T.Object3D,mat:Paint,x:number,y:number,z:number,scale=1){
  const pts=[[0,0],[.08,0],[.099,.018],[.106,.085],[.086,.149],[.046,.195],[.042,.223],[.043,.252],[.036,.252],[.033,.221],[0,.075]]
  const geometry=new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r*scale,h*scale)),28)
  mesh(g,geometry,mat,x,y,z)
}
export function books(g:T.Object3D,x:number,y:number,z:number,size=1){
  const p=group(g,x,y,z,.09);p.scale.setScalar(size)
  for(const [i,c] of ['#514936','#dec29c','#e2e3dd'].entries()){
    const a=group(p,0,i*.037,0,i*.11)
    box(a,c,.29,.036,.218,0,.018,0,.004)
    box(a,'#ebe5d8',.28,.023,.215,0,.018,.003)
    box(a,c,.285,.025,.009,0,.018,.106)
  }
}
export function pillow(g:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number,tilt=-.24,lean=0){
  const p=group(g,x,y,z,lean)
  p.rotation.x=tilt
  const mat=fabric(color)
  const geo=new RoundedBoxGeometry(w,h,d,5,Math.min(h,w,d)*.44)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i)
    const u=px*2/w,v=py*2/h,k=pz*2/d
    const bulge=(1-u*u)*(1-v*v)
    pos.setXYZ(i,px*(1+.047*(1-v*v)),py*(1+.062*(1-u*u)),
      pz+.14*d*k*bulge-.009*k*Math.cos(18*u+v)*Math.pow(v,6))
  }
  geo.computeVertexNormals();mesh(p,geo,mat)
  const a=w*.49,b=h*.49
  tube(p,shade(color,.82),.0035,[[-a,-b*.81,0],[-a*.94,b*.94,0],[0,b*1.055,0],[a*.94,b*.94,0],[a,-b*.81,0],[a*.7,-b,0],[0,-b*1.05,0],[-a*.7,-b,0]],true)
  return p
}
export function plant(g:T.Object3D,x:number,y:number,z:number,size=1,pot='#e1d5be'){
  const p=group(g,x,y,z);p.scale.setScalar(size)
  cylinder(p,pot,.188,.138,.34,0,.174,0,36)
  ring(p,pot,.18,.009,0,.343,0)
  cylinder(p,'#544132',.176,.17,.02,0,.322,0)
  const rng=random(304)
  const colors=['#476d3f','#7b944e','#345d3f','#678852','#446539']
  const total=size<.5?22:57
  for(let j=0;j<5;j++){
    const az=j*2.39, v=Math.sin(az)*.093, u=Math.cos(az)*.093
    const tall=1.4-j*.14
    tube(p,'#745334',.010,[[u*.14,.31,v*.14],[u*.8,.65,v*.6],[u,tall-.24,v],[u*.82,tall,v*.88]])
    for(let n=j;n<total;n+=5){
      const theta=n*2.39+rng()*.9, px=Math.cos(theta), pz=Math.sin(theta)
      const height=tall-.44*(n/total)
      const centerY=height+.07*rng()
      rod(p,'#5c7435',.0038,[u,height-.08,v],[u+px*.075,centerY,v+pz*.075])
      const leaf=group(p,u+px*.055,centerY,v+pz*.055,-theta)
      leaf.rotation.z=.09+.7*rng()
      const l=.124+rng()*.105, w=.041+rng()*.033
      const geo=new T.PlaneGeometry(1,1,8,4),pos=geo.attributes.position
      for(let i=0;i<pos.count;i++){
        const t=pos.getX(i)+.5,s=pos.getY(i)*2
        pos.setXYZ(i,t*l, (.053*Math.sin(t*Math.PI)-.044*t*t)+.017*Math.abs(s),w*s*Math.sin(t*Math.PI)**.68)
      }
      geo.computeVertexNormals()
      const m=finish(colors[n%5],'',.56)
      m.side=T.DoubleSide
      mesh(leaf,geo,m)
    }
  }
  return p
}
export function monitor(g:T.Object3D,x:number,y:number,z:number,scale=1){
  const p=group(g,x,y,z);p.scale.setScalar(scale)
  box(p,black(),.23,.015,.17,0,.009,0,.008)
  box(p,black(),.044,.24,.045,0,.117,-.016,.009)
  box(p,black(),.64,.39,.039,0,.322,0,.016)
  box(p,'#253943',.62,.362,.006,0,.326,.02)
}
export function paletteBooks(g:T.Object3D,x:number,y:number,z:number,count:number){
  const rng=random(120+count)
  const colors=['#4c5042','#dbcba9','#a76241','#d9d2bf','#7d8f81','#4c3f38','#e4c887']
  let dx=x
  for(let j=0;j<count;j++){
    const w=.025+rng()*.032,h=.169+.1*rng()
    box(g,colors[j%7],w,h,.186,dx+w/2,y+h/2,z)
    if(j%2===0)box(g,'#e7dcbf',w*.67,.007,.002,dx+w/2,y+h*.78,z+.094)
    dx+=w+.003
  }
}
export function picture(g:T.Object3D,map:T.Texture,x:number,y:number,z:number,w:number,h:number,rot=0){
  const p=group(g,x,y,z,rot)
  box(p,walnut('#74543b'),w,h,.041,0,0,0,.005)
  box(p,'#f9f5e9',w-.035,h-.035,.01,0,0,.022)
  surface(p,new T.MeshStandardMaterial({map,roughness:.8}),w*.86,h*.88,0,0,.028)
}
// 같은 소재의 조각들을 합쳐서 식물 잎과 가구 디테일의 그리기 비용을 낮춘다.
export function combine(g:T.Group){
  const buckets=new Map<T.Material,T.BufferGeometry[]>()
  g.updateWorldMatrix(true,true)
  const inverse=g.matrixWorld.clone().invert()
  g.traverse(o=>{
    if(!(o instanceof T.Mesh) || !(o.material instanceof T.Material))return
    const geom:T.BufferGeometry=o.geometry
    const geo=geom.index ? geom.toNonIndexed() : geom.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    const list=buckets.get(o.material)??[]
    list.push(geo);buckets.set(o.material,list)
  })
  g.clear()
  for(const [mat,list] of buckets)mesh(g,mergeGeometries(list),mat)
  return g
}
export function freeGeometry(g:T.Object3D) {
  g.traverse(o=>{if(o instanceof T.Mesh && o.geometry!==plainBox && o.geometry!==unitRod && o.geometry!==ball)o.geometry.dispose()})
}
