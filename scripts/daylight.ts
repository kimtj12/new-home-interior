import plan from '../docs/plan.json' with {type:'json'}

// 실내 어디에서든 채광을 조회할 수 있도록 125 × 120 × 125 mm 격자에서 계산한다.
// 경계의 한 칸은 바닥과 천장이다. 이동식 가구는 넣지 않는다.
const width=128,height=22,depth=84,layer=width*height
const count=width*height*depth,steps=[1,-1,width,-width,layer,-layer]
const samples=384

function building(){
  const cells=new Float32Array(count)
  function solid([l,t,r,b]:number[],value:number,low=0,high=plan.estimatedHeight){
    for(let z=Math.round(t/125)+4;z<Math.round(b/125)+4;z++){
      for(let y=Math.round(low/120)+1;y<Math.round(high/120)+1;y++){
        for(let x=Math.round(l/125)+4;x<Math.round(r/125)+4;x++)cells[x+y*width+z*layer]=value
      }
    }
  }
  // 양수는 확산 반사율, 음수는 외부에서 들어오는 빛이다.
  cells.fill(.7)
  solid([0,0,14390,9310],0)
  for(const rect of plan.walls)solid(rect,.73)
  for(const rect of plan.windows){
    const [,z,,,sill,head]=rect
    solid(rect,.74)
    solid(rect,z===7620?0:-1,sill,head)
  }
  for(const [l,t,r,b] of plan.doors)solid([Math.min(l,r)-70,Math.min(t,b)-70,Math.max(l,r)+70,Math.max(t,b)+70],0,0,2160)
  for(const [name,rect] of Object.entries(plan.fixed)){
    if(name.startsWith('bath'))continue
    solid(rect,.61,0,['counter','display','island','dresser'].includes(name)?910:2320)
  }
  for(let z=0;z<depth;z++){
    cells.fill(.47,z*layer,z*layer+width)
    cells.fill(.8,(z+1)*layer-width,(z+1)*layer)
  }
  return cells
}

// 모든 격자 중심에서 광선의 상대 경로가 같으므로 면을 통과하는 순서만 한 번 구한다.
function direction(i:number){
  const y=2*(i+.5)/samples-1,r=Math.sqrt(1-y*y),a=i*2.39996323
  const vector=[r*Math.cos(a),y,r*Math.sin(a)]
  const delta=vector.map((v,axis)=>(axis===1?120:125)/Math.abs(v)),next=delta.map(x=>x/2)
  const offsets=[],faces=[]
  let offset=0
  for(let s=0;s<width+height+depth;s++){
    const axis=next.indexOf(Math.min(...next))
    const face=axis*2+Number(vector[axis]<0)
    next[axis]+=delta[axis]
    offset+=steps[face]
    offsets.push(offset);faces.push(face)
  }
  return {vector,offsets,faces}
}

export function daylight(){
  const cells=building(),probes=[],walls=[]
  for(let p=0;p<count;p++)if(cells[p]===0){
    probes.push(p)
    if(steps.some(s=>cells[p+s]>0))walls.push(p)
  }
  const rays=Array.from({length:samples},(_,i)=>direction(i))
  let radiance=new Float32Array(count*6)
  const field=new Float32Array(count*4)
  // 반구 코사인 가중치로 벽면의 반사광을 세 차례 전파한 뒤 각 지점에서 천공광과 분리한다.
  for(let pass=0;pass<=3;pass++){
    const next=new Float32Array(count*6)
    for(const {vector:[x,y,z],offsets,faces} of rays){
      for(const p of pass===3?probes:walls){
        let k=0
        while(cells[p+offsets[k]]===0)k++
        const hit=p+offsets[k],face=faces[k]
        const sky=cells[hit]<0
        const light=sky?(.72+.6*y):cells[hit]*radiance[(hit-steps[face])*6+face]
        if(pass===3){
          if(sky){
            field[p*4]+=x*light
            field[p*4+1]+=y*light
            field[p*4+2]+=z*light
          }else field[p*4+3]+=light
        }else{
          const f=4*light/samples
          next[p*6+Number(x>0)]+=Math.abs(x)*f
          next[p*6+2+Number(y>0)]+=Math.abs(y)*f
          next[p*6+4+Number(z>0)]+=Math.abs(z)*f
        }
      }
    }
    radiance=next
  }
  // 경계까지 채워 보간할 때 벽 안쪽의 빈 값이 섞이지 않게 한다.
  const result=Buffer.alloc(count*4)
  for(let p=0;p<count;p++){
    const neighbors=[p,...steps.map(s=>p+s)].filter(q=>cells[q]===0)
    for(let c=0;c<4;c++){
      const mean=neighbors.reduce((sum,q)=>sum+field[q*4+c],0)/Math.max(1,neighbors.length)/samples
      const v=c===3?mean*4:0.5+mean*1.75
      result[p*4+c]=Math.round(Math.max(0,Math.min(1,v))*255)
    }
  }
  return result
}
