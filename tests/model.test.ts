import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { furniture } from '../src/furniture.ts'
import { plan, mainRooms, catalog, initial, legacyExample, extent, item, encode, parseLayout, overlaps, problem, nearby, flipX, gaps, roomAt } from '../src/model.ts'
import sources from '../docs/references/sources.json' with {type:'json'}

test('all local source copies are unchanged',()=>{
  assert.equal(sources.assets.length,17)
  for (const a of sources.assets){
    assert.equal(createHash('sha256').update(readFileSync('docs/references/'+a.file)).digest('hex'), a.sha256)
  }
})
test('dimensioned spans and mirrored order match the selected home',()=>{
  const widths:Record<string,number[]>={living:[4390,3640],kitchen:[4950,3340],bed1:[3600,3600],bed2:[2700,3430],bed3:[3000,3430]}
  for (const id of mainRooms){
    const [l,t,r,b]=plan.rooms[id]
    assert.deepEqual([r-l,b-t],widths[id])
    assert.deepEqual([r-l,b-t],plan.dimensions[id])
  }
  const flip=initial().reversed
  const [master, living, second, third, entry]=[plan.rooms.bed1,plan.rooms.living,plan.rooms.bed2,plan.rooms.bed3,plan.rooms.entry].map(b=>flipX(b[0],flip))
  assert.ok(master<living && living<second && second<third && entry>living)
  assert.equal(flipX(flipX(master,true),true),master)
})
test('initial layout and a full exported copy have no blocked placements',()=>{
  const home=initial()
  for (const i of home.items)assert.equal(problem(i,home.items),null,i.kind)
  assert.deepEqual(JSON.parse(encode(parseLayout(JSON.parse(encode(home)))!)),JSON.parse(encode(home)))
  assert.equal(nearby(item('chair','new',6750,6750),home.items)?.kind,'chair')
})
test('doors, fixed furniture, escape routes and wall crossings are rejected',()=>{
  const chair=item('chair','one',200,6100)
  assert.equal(problem(chair,[]),'wall')
  assert.equal(problem({...chair,x:6000},[]),'wall')
  assert.equal(problem({...chair,x:2520,z:5900},[]),'door')
  assert.equal(problem({...chair,x:11700,z:8140},[]),'door')
  assert.equal(problem({...chair,x:8100,z:2150},[]),'fixed')
  assert.equal(problem({...chair,x:8270,z:3420},initial().items),'occupied')
  assert.equal(problem({...chair,x:1250,z:7860},[]),null)
})
test('oriented boxes distinguish touching and crossing, and rugs can go under furniture',()=>{
  const c=item('chair','a',1350,7000,0,{w:500,d:500})
  const d={...c,id:'b',x:1850}
  assert.ok(!overlaps(c,d))
  assert.ok(overlaps(c,{...d,angle:45}))
  assert.equal(problem({...c,kind:'rug',id:'c'},[c]),null)
})
test('invalid imports do not replace layouts',()=>{
  const home=initial()
  const raw=JSON.parse(encode(home)) as unknown
  for(const x of [null,{},home,{...home,plan:plan.id,items:[home.items[0],home.items[0]]}])assert.equal(parseLayout(x),undefined)
  for(const v of [{kind:'constructor'},{id:'<img>'},{w:Infinity},{d:-12},{color:'red'},{z:-1},{name:{}}]){
    assert.equal(parseLayout({...home,plan:plan.id,items:[{...home.items[0],...v}]}),undefined)
  }
  assert.ok(parseLayout(raw))
})
test('sofa centre-line gaps reach the table, window and backing wall, ignoring the rug',()=>{
  const {items}=legacyExample('round'),sofa=items.find(i=>i.kind==='sofa')!
  const distances=gaps(sofa,items).map(g=>Math.round(g.length))
  assert.deepEqual(distances,[4680,665,590,95])
  assert.equal(Math.round(gaps(sofa,items.filter(i=>i.kind!=='coffee'))[1].length),2880)
})
test('the laundry recess is separate from the L-shaped bathroom',()=>{
  const {items}=legacyExample('round'),appliance=items.find(i=>i.kind==='laundry')!
  assert.equal(roomAt(appliance.x,appliance.z),'utility')
  assert.equal(problem(appliance,items),null)
  assert.equal(problem({...appliance,z:3060},items),'wall')
  assert.equal(nearby(item('sofa','new',2000,7000),items,500,'bath2'),undefined)
})
test('catalog lists each product once and groups only widths of the same model',()=>{
  assert.deepEqual(catalog,[
    ['dune1800','dune2000'],['osby1400','osby1600','osby1800','osby2000'],
    ['osbybench1100','osbybench1200','osbybench1400'],['osbychair'],
    ['weather1800','weather2000','weather2200'],['goldenchair'],['amanchair'],['solvchair'],['trofast']
  ])
})
test('Weather, Osby and TROFAST catalog and rendered dimensions match the specification in mm',()=>{
  for(const [kind,w,d,h] of [
    ['trofast',930,440,530],
    ['weather1800',1800,900,750],['weather2000',2000,900,750],['weather2200',2200,900,750],
    ['goldenchair',525,570,770],['amanchair',580,540,735],['solvchair',530,520,800],
    ['osby1400',1400,800,745],['osby1600',1600,800,745],
    ['osby1800',1800,800,745],['osby2000',2000,800,745],
    ['osbychair',480,580,770],['osbybench1100',1100,470,760],
    ['osbybench1200',1200,470,760],['osbybench1400',1400,470,760]
  ] as const){
    const i=item(kind,'test',0,0)
    assert.deepEqual([i.w,i.d,i.h],[w,d,h],kind)
    const bounds=new Box3().setFromObject(furniture(i))
    assert.deepEqual(bounds.getSize(new Vector3()).toArray().map(n=>Math.round(n*1000)),[w,h,d],kind)
    assert.ok(Math.abs(bounds.min.y)<.001,kind)
  }
})
test('TROFAST bins stay white when the frame is recolored',()=>{
  const model=furniture(item('trofast','test',0,0,0,{color:'#345678'}))
  const colors=model.children.flatMap(part=>part instanceof Mesh && part.material instanceof MeshStandardMaterial
    ? [part.material.color.getHexString()] : [])
  assert.deepEqual(colors.sort(),['345678','ffffff'])
})
test('the default matches the saved Osby set against the island',()=>{
  const home=initial()
  assert.deepEqual(JSON.parse(encode(home)),JSON.parse(readFileSync('docs/views/osby1800.json','utf8')))
  assert.equal(home.items.length,5)
  const kitchen=home.items.filter(i=>roomAt(i.x,i.z)==='kitchen')
  const table=kitchen.find(i=>i.kind==='osby1800')!
  assert.equal(extent(table)[1],plan.fixed.island[3])
  assert.equal(kitchen.filter(i=>i.kind==='osbybench1400').length,1)
  assert.equal(kitchen.filter(i=>i.kind==='osbychair').length,3)
})
test('the Dune example touches the island without crossing it',()=>{
  const {items}=initial('dune1800')
  const table=items.find(i=>i.kind==='dune1800')!
  assert.equal(extent(table)[1],plan.fixed.island[3])
  assert.equal(gaps(table,items)[2].length,0)
  assert.equal(problem({...table,z:table.z-1},items),'fixed')
  assert.equal(Math.round(new Box3().setFromObject(furniture(table)).min.z*1000),plan.fixed.island[3])
  assert.equal(items.length,1)
  assert.equal(gaps(initial('dune1800',630).items[0],[])[2].length,630)
})
test('the six-seat alternative fits with chairs and keeps the table clear of the island',()=>{
  const layout=legacyExample('six')
  assert.equal(layout.items.filter(i=>i.kind==='chair'&&roomAt(i.x,i.z)==='kitchen').length,6)
  assert.equal(layout.items.length,29)
  assert.ok(parseLayout(JSON.parse(encode(layout))))
  const table=layout.items.find(i=>i.kind==='table')!
  assert.equal(Math.round(gaps(table,layout.items)[2].length),730)
})
for(const [kind,width,gap,clearance] of [['dune1800',1800,280,507],['dune2000',2000,180,407]] as const){
  test(kind+' matches the product dimensions and fits both kitchen positions',()=>{
    const model=furniture(item(kind,'test',0,0))
    const size=new Box3().setFromObject(model).getSize(new Vector3())
    assert.deepEqual(size.toArray().map(n=>Math.round(n*1000)),[width,750,900])
    const home=legacyExample('round')
    const round=home.items.find(i=>i.kind==='dining')!
    const sameCenter=item(kind,round.id,round.x,round.z,90)
    assert.equal(problem(sameCenter,home.items),null)
    assert.equal(Math.round(gaps(sameCenter,home.items)[2].length),gap)
    const layout=legacyExample(kind,630)
    assert.ok(parseLayout(JSON.parse(encode(layout))))
    const table=layout.items.find(i=>i.kind===kind)!
    assert.equal(Math.round(gaps(table,layout.items)[2].length),630)
    const chairs=layout.items.filter(i=>i.kind==='chair'&&roomAt(i.x,i.z)==='kitchen')
    assert.equal(chairs.length,4)
    const lounge=layout.items.find(i=>i.kind==='lounge')!
    const seat=chairs.find(i=>i.x>table.x&&i.z>table.z)!
    assert.equal(Math.round(extent(lounge)[1]-extent(seat)[3]),clearance)
  })
}
