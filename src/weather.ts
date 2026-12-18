import * as T from 'three'
import {box,mesh} from './geometry.ts'
import {finish} from './materials.ts'

// 규격표 https://gi.esmplus.com/ramiesbed/Weather/Weather13.jpg
export function weatherLegs(g:T.Group,wood:T.Material,width:number){
  // 프레임 내경은 전체 폭에서 745 mm를 뺀 값이다. 판은 바닥으로 갈수록 넓어지고 바깥으로 기운다.
  for(const side of [-1,1]){
    const leg=new T.CylinderGeometry(1,1,.718,64)
    const {position:p,uv}=leg.attributes
    for(let i=0;i<p.count;i++){
      const t=.5-p.getY(i)/.718,x=p.getX(i),z=p.getZ(i)
      const radius=.055+.016*t
      p.setX(i,radius*(1+x)+.062*t-.026*z*z)
      p.setZ(i,z*(.207+.093*t))
      uv.setXY(i,t,uv.getX(i)*1.8)
    }
    leg.computeVertexNormals()
    mesh(g,leg,wood,side*(width-.745)/2,.359).rotation.y=side===1?0:Math.PI
  }
}

// 구의 각 축을 둥근 사각형에 가깝게 펼쳐 좌판과 등받이의 모서리를 부드럽게 잇는다.
function panel(g:T.Group,mat:T.Material,power:number,shape:(x:number,y:number,z:number)=>[number,number,number]){
  const geo=new T.SphereGeometry(1,48,32)
  const {position:p,uv}=geo.attributes
  const round=(v:number)=>Math.sign(v)*Math.abs(v)**power
  for(let i=0;i<p.count;i++){
    const [x,y,z]=shape(round(p.getX(i)),round(p.getY(i)),round(p.getZ(i)))
    p.setXYZ(i,x,y,z)
    uv.setXY(i,x+.5,y+z)
  }
  geo.computeVertexNormals()
  mesh(g,geo,mat)
}

export function weatherChair(g:T.Group,wood:T.Material,kind:'goldenchair'|'amanchair'|'solvchair'){
  const aman=kind==='amanchair',solv=kind==='solvchair'
  const radius=solv?.0175:.015
  const seat=aman?.39:solv?.443:.414
  const front=aman?.252:solv?.185:.17,rear=aman?.228:solv?.199:.155
  const depth=aman?.27:solv?.26:.285

  function post(x:number,z:number,topX:number,topZ:number,height:number){
    const geo=new T.CylinderGeometry(.019,radius,height,20)
    const {position:p,uv}=geo.attributes
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)/height+.5
      p.setX(i,p.getX(i)+(topX-x)*t)
      p.setZ(i,p.getZ(i)+(topZ-z)*t)
      uv.setXY(i,t,uv.getX(i)*.5)
    }
    geo.computeVertexNormals()
    mesh(g,geo,wood,x,height/2,z)
  }
  for(const s of [-1,1]){
    post(s*(aman?.275:solv?.21:.214),depth-radius,s*front,aman?.177:.184,aman?.619:seat+.006)
    post(s*(aman?.262:solv?.23:.194),-depth+radius,s*rear,aman?-.151:solv?-.15:-.208,aman?.62:solv?.745:.721)
    const end=aman?-.188:solv?-.19:-.236
    box(g,wood,.034,.055,.19-end,s*front,seat-.023,(.19+end)/2,.006)
  }
  for(const z of [-.145,.18])box(g,wood,front*2,.048,.029,0,seat-.022,z,.006)

  if(aman){
    // 네 개의 누빔이 있는 가죽 좌판과 등받이에서 이어지는 낮은 팔걸이.
    const leather=finish('#87604b','leather',.59)
    panel(g,leather,.42,(x,y,z)=>[.244*x,.404+.014*y,.048+.222*z])
    for(const row of [-1.5,-.5,.5,1.5]){
      const width=Math.abs(row)>1?.235:.244
      panel(g,leather,.56,(x,y,z)=>[width*x,.423+.027*y,.048+.106*row+.063*z])
    }
    panel(g,wood,.45,(x,y,z)=>[.258*x,.677+.058*y-.058*x**6,-.229+.127*x*x-.019*y+.012*z])
    for(const s of [-1,1]){
      panel(g,wood,.55,(x,y,z)=>[s*.258+.032*x,.617+.012*y+.006*z*z,.037+.202*z])
    }
  }else if(solv){
    panel(g,wood,.63,(x,y,z)=>[.226*x,.443+.014*y+.026*x*x,.05+.21*z])
    const rail=new T.CylinderGeometry(.019,.019,.53,20,24).rotateZ(Math.PI/2)
    const p=rail.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+1.34*p.getX(i)**2)
    rail.computeVertexNormals()
    mesh(g,rail,wood,0,.742,-.222)
    panel(g,wood,.83,(x,y,z)=>[.185*x,.71+.09*y+.028*x*x,-.206+.08*x*x-.026*y+.012*z])
  }else{
    panel(g,finish('#8c634e','leather',.59),.75,(x,y,z)=>[.24*x,.444+.031*y,.06+.225*z])
    panel(g,wood,.7,(x,y,z)=>[.2625*x,.701+.069*y-.028*x*x,-.25+.121*x*x-.018*y+.012*z])
  }
}
