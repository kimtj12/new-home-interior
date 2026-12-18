import * as T from 'three'
import {box,mesh,oval,rod} from './geometry.ts'
import {finish} from './materials.ts'

// 규격표 https://gi.esmplus.com/ramiesbed/osby/OSBY9.jpg
export function osbyTable(g:T.Group,color:string,width:number){
  const ash=finish(color,'ash',.52),half=width/2
  // 라운드 사각 상판의 9 mm 세라믹과 그 아래에서 안쪽으로 깎이는 원목 테두리.
  const shape=new T.Shape(),r=.094
  for(const [x,z,a] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){
    shape.absarc(x*(half-r),z*(.4-r),r,a*Math.PI/2,(a+1)*Math.PI/2,false)
  }
  shape.closePath()
  for(const ceramic of [true,false]){
    const h=ceramic?.009:.019,bevel=ceramic?.001:.003
    const slab=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:12})
    slab.rotateX(-Math.PI/2).translate(0,bevel,0)
    const {position:p,uv}=slab.attributes
    for(let j=0;j<p.count;j++){
      const inset=bevel+(ceramic?0:.001+.013*(1-p.getY(j)/h))
      p.setX(j,p.getX(j)*(1-inset/half))
      p.setZ(j,p.getZ(j)*(1-inset/.4))
      uv.setXY(j,p.getX(j)/width+.5,p.getZ(j)+.5)
    }
    slab.computeVertexNormals()
    mesh(g,slab,ceramic?finish('#f8efdf','feature',.46):ash,0,ceramic?.736:.717)
  }
  const inset=width===1.4?.1375:.1325
  for(const s of [-1,1]){
    box(g,ash,width-2*inset+.046,.079,.027,0,.68,s*.34,.008)
    box(g,ash,.624,.079,.027,s*(half-.078),.68,0,.008).rotation.y=Math.PI/2
    for(const t of [-1,1]){
      // 네 모서리의 판재를 대각선으로 세우고 긴 축을 따라 나뭇결을 낸다.
      const leg=box(g,ash,.72,.116,.035,s*(half-inset+.049),.36,t*.318,.011)
      leg.rotation.set(0,s*t*Math.PI/4,Math.PI/2,'YXZ')
    }
  }
}

// 좌판과 등받이의 단면을 따라 가장자리에서 중앙까지 볼륨을 만들고 바깥 둘레에 파이핑을 두른다.
function cushion(g:T.Group,width:number,depth:number,height:number,z:number,back:boolean){
  const points:number[]=[],uv:number[]=[],faces:number[]=[],seam:T.Vector3[]=[]
  const count=80,steps=16,thickness=back?.046:.064
  const curve=(v:number,n:number)=>Math.sign(v)*Math.pow(Math.abs(v),n)
  for(let row=0;row<=steps;row++){
    const angle=(row/steps-.5)*Math.PI
    const radius=row===0||row===steps?0:curve(Math.cos(angle),.49)
    const bulge=curve(Math.sin(angle),.78)*thickness/2
    for(let k=0;k<count;k++){
      const a=k*2*Math.PI/count
      const c=Math.cos(a),s=Math.sin(a),n=width>1?8:3.8
      const scale=radius/Math.pow(Math.abs(c)**n+Math.abs(s)**n,1/n)
      const u=c*scale
      const v=s*scale
      const x=u*width/2
      const p=back
        ?new T.Vector3(x,height-.0015-depth/2+v*depth/2+u*u*(.015-.023*v),
          z+bulge+(width>1?.012:.033)*u*u-.027*v)
        :new T.Vector3(x,height-thickness/2+bulge,z-v*depth/2)
      points.push(p.x,p.y,p.z)
      uv.push(x*2,(back?p.y:p.z)*2)
      if(row===steps/2)seam.push(p)
      if(row===steps)continue
      const i=row*count+k,j=row*count+(k+1)%count
      faces.push(i,j,i+count,j,j+count,i+count)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(g,geo,finish('#dfd2bf','leather',.58))
  mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(seam,true),128,.0016,6,true),finish('#cbbca7','',.64))
}

export function osbySeat(g:T.Group,color:string,width:number,bench:boolean){
  const ash=finish(color,'ash',.52),half=width/2
  const seat=bench?.465:.47,front=bench?.235:.29,rear=bench?-.148:-.164
  const x=half-(bench?.063:.084),z=front-.087
  // 다리의 단면을 수평으로 유지해 벌어진 발도 바닥에 평평하게 닿게 한다.
  function post(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,r0:number,r1:number){
    const geo=new T.CylinderGeometry(r1,r0,y1-y0,20)
    const {position:p,uv}=geo.attributes
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)/(y1-y0)+.5
      p.setX(i,p.getX(i)+(x1-x0)*t)
      p.setZ(i,p.getZ(i)+(z1-z0)*t)
      uv.setXY(i,t,uv.getX(i)*.56)
    }
    geo.computeVertexNormals()
    mesh(g,geo,ash,x0,(y0+y1)/2,z0)
    if(y0>0)oval(g,ash,2*r1,2*r1,2*r1,x1,y1,z1)
  }
  for(const s of [-1,1]){
    const foot=s*(half-.029),upright=s*(bench?x:.113)
    post(foot,0,front-.04,s*x,seat-.048,z,.014,.022)
    post(foot,0,-front+.014,upright,.48,rear,.014,.021)
    oval(g,ash,.042,.045,.042,upright,.48,rear)
    post(upright,.477,rear,s*(bench?x-.017:.08),.711,rear-(bench?.047:.06),.021,.015)
    box(g,ash,z-rear,.052,.028,s*x,seat-.085,(z+rear)/2,.009).rotation.y=Math.PI/2
    rod(g,ash,.01,[s*(x+.022),.25,z+.018],[s*(bench?x+.023:.159),.25,rear-.052])
  }
  for(const side of [z,rear])box(g,ash,x*2,.055,.029,0,seat-.086,side,.008)
  if(bench){
    rod(g,ash,.011,[-x-.019,.274,z+.014],[x+.019,.274,z+.014])
    for(const s of [-1,1])post(s*x/3,.37,rear,s*x/3,.71,rear-.052,.02,.015)
  }else rod(g,ash,.016,[-.113,.485,rear],[.113,.485,rear])
  cushion(g,width-.003,bench?.381:.44,seat,front-(bench?.192:.2215),false)
  cushion(g,width-(bench?.074:.034),bench?.202:.194,bench?.76:.77,rear-.027,true)
}
