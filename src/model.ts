import plan from '../docs/plan.json' with { type: 'json' }
import osbyLayout from '../docs/views/osby1800.json' with { type: 'json' }
export { plan }
export type Room = keyof typeof plan.rooms
export type Space = Room | 'all'
export const houseWidth = 14390
export const roomKeys = Object.keys(plan.rooms) as Room[]
export const mainRooms = ['living', 'kitchen', 'bed1', 'bed2', 'bed3'] as const
export const center = ([x,z,r,b]:number[]) => ({x:(x+r)/2, z:(z+b)/2})
export const radians = (degrees:number) => degrees * Math.PI/180
export const flipX = (x:number, reversed:boolean) => reversed ? houseWidth-x : x

// 원도면 좌표(㎜)는 유지하고 렌더링할 때만 방향을 바꾼다.
export const products = {
  sofa: ['living', 2820, 990, 830, '#e6d6bb'],
  lounge: ['living', 800, 810, 750, '#ab5e35'],
  coffee: ['living', 1160, 660, 355, '#aa7850'],
  media: ['living', 2000, 390, 1420, '#a7744e'],
  dining: ['kitchen', 1100, 1100, 750, '#ae754c'],
  dune1800: ['kitchen', 1800, 900, 750, '#764b34'],
  dune2000: ['kitchen', 2000, 900, 750, '#764b34'],
  osby1400: ['kitchen', 1400, 800, 745, '#d4a673'],
  osby1600: ['kitchen', 1600, 800, 745, '#d4a673'],
  osby1800: ['kitchen', 1800, 800, 745, '#d4a673'],
  osby2000: ['kitchen', 2000, 800, 745, '#d4a673'],
  osbychair: ['kitchen', 480, 580, 770, '#d4a673'],
  osbybench1100: ['kitchen', 1100, 470, 760, '#d4a673'],
  osbybench1200: ['kitchen', 1200, 470, 760, '#d4a673'],
  osbybench1400: ['kitchen', 1400, 470, 760, '#d4a673'],
  weather1800: ['kitchen', 1800, 900, 750, '#764b34'],
  weather2000: ['kitchen', 2000, 900, 750, '#764b34'],
  weather2200: ['kitchen', 2200, 900, 750, '#764b34'],
  goldenchair: ['kitchen', 525, 570, 770, '#764b34'],
  amanchair: ['kitchen', 580, 540, 735, '#764b34'],
  solvchair: ['kitchen', 530, 520, 800, '#764b34'],
  chair: ['kitchen', 490, 510, 790, '#99613d'],
  bed: ['bedroom', 1780, 2180, 1060, '#809387'],
  single: ['bedroom', 1140, 2110, 940, '#8097ad'],
  nightstand: ['bedroom', 440, 420, 450, '#a57854'],
  dresser: ['bedroom', 1250, 430, 775, '#a47951'],
  wardrobe: ['bedroom', 1500, 605, 2180, '#ece4d6'],
  desk: ['study', 1500, 710, 760, '#b5855d'],
  swivel: ['study', 610, 610, 940, '#3a4543'],
  shelves: ['study', 1450, 325, 1810, '#a47450'],
  trofast: ['study', 930, 440, 530, '#f5e2c4'],
  plant: ['decor', 620, 620, 1540, '#e1d5be'],
  lamp: ['decor', 445, 445, 1560, '#f2ddb6'],
  rug: ['decor', 2700, 2040, 15, '#e4cfac'],
  ottoman: ['living', 570, 570, 430, '#9f6346'],
  table: ['kitchen', 1600, 820, 750, '#bd9264'],
  laundry: ['utility', 700, 780, 1890, '#e0e2de'],
  custom: ['utility', 850, 550, 840, '#c5b7a7'],
} as const
export type Kind = keyof typeof products
export const dunes=['dune1800','dune2000'] as const
const osbyTables=['osby1400','osby1600','osby1800','osby2000'] as const
const weatherTables=['weather1800','weather2000','weather2200'] as const
export const diningTables=[...dunes,...osbyTables,...weatherTables] as const
// 저장 파일은 규격별 식별자를 유지하고, 목록에서만 같은 제품을 한데 묶는다.
export const catalog:readonly (readonly Kind[])[]=[
  dunes,osbyTables,['osbybench1100','osbybench1200','osbybench1400'],['osbychair'],
  weatherTables,['goldenchair'],['amanchair'],['solvchair'],['trofast']
]
export const kinds = Object.keys(products) as Kind[]
export type Item = {
  id:string, kind:Kind, w:number, d:number, h:number,
  x:number, z:number, angle:number, color:string, name?:string
}
export type Layout = { items: Item[], reversed:boolean }
export function item(kind:Kind,id:string, x:number, z:number, angle=0, overrides:Partial<Item>={}):Item{
  const [,w,d,h,color] = products[kind]
  return {kind,id,x,z,angle,w,d,h,color,...overrides}
}

export function initial(example:'osby1800'|typeof dunes[number]='osby1800',gap=0):Layout {
  if(example==='osby1800')return parseLayout(osbyLayout)!
  const z=plan.fixed.island[3]+gap+products[example][1]/2
  return {items:[item(example,'i7',8270,z,90)],reversed:true}
}

// 이전 자동 저장본 판별과 기존 안내서의 비교 이미지 재생성에 사용한다.
export function legacyExample(example:'round'|'six'|typeof dunes[number],gap=0):Layout {
  const sixSeats=example==='six'
  const items:Item[]=[]
  function add(kind:Kind, x:number, z:number, angle=0, overrides?:Partial<Item>){
    items.push(item(kind, 'i'+items.length,x,z,angle,overrides))
  }
  add('rug',8350,6880,90,{w:2740,d:2570})
  add('sofa',6740,sixSeats?6810:6840,270,sixSeats?{w:3100,d:1050}:undefined)
  add('media',10310,6870,90)
  add('coffee',8230,6980,90)
  add('plant',9950,8340)
  add('lamp',6490,sixSeats?8600:8540)
  if(sixSeats){
    add('table',8310,4150,90,{w:1800,d:850})
    for(const x of [7610,9010]){
      for(const z of [3550,4150,4750])add('chair',x,z,x===7610?270:90)
    }
  }else{
    add('lounge',9220,5580,40,{w:715,d:700,color:'#b66b42'})
    const z=example==='round'?3700:plan.fixed.island[3]+gap+products[example][1]/2
    add(example==='round'?'dining':example,8270,z,example==='round'?0:90)
    for (const x of [7510,9030]) {
      for (const offset of [-300,300]) add('chair',x,z+offset,x===7510 ? 270:90,{d:410,w:450})
    }
  }
  add('bed',13220,5810,90)
  add('rug',12760,5800,90,{w:2490,d:1930,color:'#d3c1ae'})
  add('nightstand',14100,4620,90)
  add('nightstand',14100,7010,90)
  add('plant',11160,6680,0,{w:530,d:530,h:1290})
  add('single',3810,6610)
  add('desk',5500,7980,90,{w:1360,d:610,color:'#c7a37a'})
  add('chair',4870,7980,270,{color:'#7a8b90'})
  add('rug',4480,7350,0,{w:1600,d:1660,color:'#b3bfb9'})
  add('nightstand',4690,5700)
  add('desk',1410,8360,180,{w:1640})
  add('swivel',1420,7550,0)
  add('shelves',220,6310,270)
  add('lounge',1240,6140,335,{color:'#5c7567'})
  add('plant',2610,8320)
  add('laundry',4210,2130,180)
  return {items, reversed:true}
}
export function roomAt(x:number,z:number):Room {
  if(x>3730&&x<5760&&z>1690&&z<2590)return 'utility'
  if(x>12800&&z>=2630&&z<4020)return 'dress'
  if(x>=6150&&x<10540&&z>4040&&z<5200)return 'kitchen'
  return roomKeys.find(id=>{
    const r=plan.rooms[id]
    return x>=r[0] && x<=r[2] && z>=r[1] && z<=r[3]
  }) ?? (z>4000?'hall':x<6300?'utility':'kitchen')
}

type Footprint = Pick<Item,'x'|'z'|'angle'|'w'|'d'>
export function extent(f:Footprint){
  const a = radians(f.angle), c=Math.abs(Math.cos(a)), s=Math.abs(Math.sin(a))
  const dx=(f.w*c+f.d*s)/2, dz=(f.w*s+f.d*c)/2
  return [f.x-dx, f.z-dz, f.x+dx, f.z+dz]
}
function rect([l,t,r,b]:number[]):Footprint {
  return {x:(l+r)/2,z:(t+b)/2,w:r-l,d:b-t,angle:0}
}
// 회전한 사각형 양쪽의 네 축에 투영해 실제로 겹치는지 확인한다.
export function overlaps(a:Footprint,b:Footprint) {
  if(Math.abs(a.x-b.x)>(a.w+a.d+b.w+b.d)/2 || Math.abs(a.z-b.z)>(a.w+a.d+b.w+b.d)/2) return false
  const aa=radians(a.angle), ab=radians(b.angle)
  const c=Math.abs(Math.cos(aa-ab)),s=Math.abs(Math.sin(aa-ab))
  const dx=2*(a.x-b.x),dz=2*(a.z-b.z)
  return Math.abs(dx*Math.cos(aa)+dz*Math.sin(aa)) < a.w+b.w*c+b.d*s-0.01 &&
    Math.abs(dz*Math.cos(aa)-dx*Math.sin(aa)) < a.d+b.d*c+b.w*s-0.01 &&
    Math.abs(dx*Math.cos(ab)+dz*Math.sin(ab)) < b.w+a.w*c+a.d*s-0.01 &&
    Math.abs(dz*Math.cos(ab)-dx*Math.sin(ab)) < b.d+a.d*c+a.w*s-0.01
}
const walls=plan.walls.map(rect)
const fixed=Object.values(plan.fixed).map(rect)
const reserved=Object.values(plan.reserved).map(rect)
const surfaces=[...walls,...fixed,...plan.windows.map(rect),rect([-240,2550,0,3600])]

// 가구의 각 면 중앙에서 수직으로 잰 거리다. 문 여유 구역과 러그는 측정에서 제외한다.
export function gaps(i:Item,items:Item[]) {
  const targets=[...surfaces,...items.filter(p=>p.id!==i.id&&p.kind!=='rug')]
  return [0,90,180,270].map(turn=>{
    const a=radians(i.angle+turn),vx=Math.cos(a),vz=Math.sin(a)
    const half=(turn%180===0?i.w:i.d)/2
    const start={x:i.x+vx*half,z:i.z+vz*half}
    let length=Infinity
    for(const target of targets){
      const b=radians(target.angle),c=Math.cos(b),s=Math.sin(b)
      const x=start.x-target.x,z=start.z-target.z
      let near=0,far=length
      // 광선을 대상 가구의 좌표로 변환한 다음 두 축의 교차 구간을 겹친다.
      for(const [origin,v,h] of [[x*c+z*s,vx*c+vz*s,target.w/2],[z*c-x*s,vz*c-vx*s,target.d/2]]){
        if(Math.abs(v)<1e-9){
          if(Math.abs(origin)>h)far=-1
          continue
        }
        const u=(-h-origin)/v,w=(h-origin)/v
        near=Math.max(near,Math.min(u,w));far=Math.min(far,Math.max(u,w))
      }
      if(near<=far)length=near
    }
    return {start,end:{x:start.x+length*vx,z:start.z+length*vz},length}
  }).filter(g=>Number.isFinite(g.length))
}
export function problem(a:Item,items:Item[]){
  const [x,z,r,b]=extent(a)
  if (x<-.01 || r>houseWidth+.01 || z<-.01 || b>8840.01 || walls.some(p=>overlaps(a,p))) return 'wall'
  if (reserved.some(p=>overlaps(a,p))) return 'door'
  if (fixed.some(p=>overlaps(a,p))) return 'fixed'
  if (items.some(p=>p.id!==a.id && (p.kind==='rug')===(a.kind==='rug') && overlaps(a,p))) return 'occupied'
  return null
}

// 목표 지점에서 가까운 빈 곳부터 찾는다. 문 앞은 항상 비운다.
export function nearby(a:Item, items:Item[], maxDistance=14000, room?:Room):Item|undefined{
  const fits=(p:Item)=>(!room || roomAt(p.x,p.z)===room) && !problem(p,items)
  if(fits(a)) return a
  for(let r=1; r*100<=maxDistance;r++){
    for(let t=-r; t<r; t++){
      for(const [i,j] of [[t,-r],[r,t],[-t,r],[-r,-t]]){
        const x=a.x+100*i,z=a.z+100*j
        if(x<0||z<0||x>houseWidth||z>8840) continue
        const b={...a,x,z}
        if(fits(b)) return b
      }
    }
  }
}
export function parseLayout(raw:unknown):Layout|undefined{
  if(!raw || typeof raw!=='object' || !('plan' in raw) || raw.plan!==plan.id ||
    !('reversed' in raw) || typeof raw.reversed!=='boolean' ||
    !('items' in raw) || !Array.isArray(raw.items) || raw.items.length>120) return
  const items:Item[]=[]
  for(const entry of raw.items as unknown[]){
    if(!entry || typeof entry!=='object')return
    const i=entry as Record<string,unknown>
    if(typeof i.id!=='string' || !/^[a-z0-9-]{1,45}$/i.test(i.id) || items.some(p=>p.id===i.id) ||
      typeof i.kind!=='string' || !Object.hasOwn(products,i.kind) ||
      typeof i.color!=='string' || !/^#[a-f0-9]{6}$/i.test(i.color) ||
      (i.name!==undefined && (typeof i.name!=='string' || i.name.length>32)) ||
      ![i.x,i.z,i.w,i.d,i.h,i.angle].every(v=>typeof v==='number' && Number.isFinite(v)))return
    const {id,kind,x,z,w,d,h,color,angle,name}=entry as Item
    const p={kind,id,x,z,angle,w,d,h,color,name}
    if(w<50 || w>6000 || d<50 || d>6000 || h<5 || h>plan.estimatedHeight ||
        angle<0 || angle>=360 || problem(p,items)) return
    items.push(p)
  }
  return {items,reversed:raw.reversed}
}
export const encode = (layout:Layout) => JSON.stringify({plan:plan.id,...layout},null,2)

