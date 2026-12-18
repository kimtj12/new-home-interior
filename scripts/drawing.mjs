import {plan,houseWidth,center,mainRooms} from '../src/model.ts'
import {writeFile,mkdir} from 'node:fs/promises'
import ko from '../src/ko.json' with {type:'json'}

// 실제 A4 인쇄 시 도면의 1,000 mm가 종이 위에서 10 mm가 되도록 구성한다.
const ink='#253d36',green='#487366',grey='#53615d',warm='#ad5932'
const rect=([x,z,r,b],color)=>'<rect x="'+x+'" y="'+z+'" width="'+(r-x)+'" height="'+(b-z)+'" fill="'+color+'"/>'
const line=(x,z,r,b,col=ink,w=18)=>'<line x1="'+x+'" y1="'+z+'" x2="'+r+'" y2="'+b+'" stroke="'+col+'" stroke-width="'+w+'"/>'
const text=(x,z,str,size=260,col=ink,weight=520)=>'<text x="'+x+'" y="'+z+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+col+'">'+str+'</text>'
const points=plan.outline.map(p=>p.join(',')).join(' ')
let base='<polygon points="'+points+'" fill="#faf8f3"/>'
for(const key of ['utility','bath1','bath2','entry','outdoor','escape','balcony'])base+=rect(plan.rooms[key],'#e8f0ee')
base+=rect([3730,1690,5760,2590],'#e8f0ee')
for(const [id,r] of Object.entries(plan.fixed))if(!id.startsWith('bath'))base+=rect(r,'#ddd6c7')
for(const r of plan.walls)base+=rect(r,ink)
for(const [x,z,r,b] of plan.windows){
  const mid=(z+b)/2
  base+=rect([x,z,r,b],'#dfecee')+line(x,mid-36,r,mid-36,green,27)+line(x,mid+36,r,mid+36,green,27)
  for(const i of [0,.5,1])base+=line(x+(r-x)*i,mid-48,x+(r-x)*i,mid+48,green,30)
}
for(const [x,z,r,b] of plan.doors){
  const len=Math.hypot(r-x,b-z),px=x+b-z,pz=z-r+x
  base+=line(x,z,px,pz,green,36)
  base+='<path d="M'+r+' '+b+' A'+len+' '+len+' 0 0 0 '+px+' '+pz+'" stroke="#77988c" stroke-width="14" stroke-dasharray="40 30" fill="none"/>'
}
base+=line(-130,2550,-130,3600,warm,77)
for(const [x,z,r,b] of [[340,2140,1180,2140],[4810,3945,5760,3945],[10270,810,10270,1500],[12880,2660,13750,2660]])base+=line(x,z,r,b,'#746b59',36)
let labels=''
for(const id of mainRooms){
  const {x,z}=center(plan.rooms[id])
  const y=id==='kitchen'?z+890:z
  labels+=text(houseWidth-x,y-87,ko.rooms[id],335,ink,720)
  labels+=text(houseWidth-x,y+294,plan.dimensions[id].map(n=>n.toLocaleString('en-US')).join(' × '),255,green,580)
}
for(const [id,x,z] of [['entry',575,3230],['hall',4920,4670],['utility',3330,1220],['dress',13410,1490],['balcony',11690,8820],['bath1',3120,3090],['bath2',11950,2970],['escape',13610,8820],['outdoor',781,517]]){
  labels+=text(houseWidth-x,z,ko.rooms[id],id==='dress'?216:244,grey,550)
}
labels+=text(houseWidth-8250,2250,ko.island,223,grey)
labels+=text(7230,10171,ko.frontSide,278,green,670)
labels+='<path d="M15650 3070h-1040m235 -181 -235 181 235 181" fill="none" stroke="'+warm+'" stroke-width="46"/>'
labels+='<g transform="translate(15280 500) scale(.8) rotate(-45)"><circle r="486" fill="none" stroke="#90a39d" stroke-width="21"/><path d="M0 -393 173 271 0 170 -173 271Z" fill="'+green+'"/>'+text(0,-583,'N',266,ink,660)+'</g>'
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1405 -1100 17200 11800" width="172mm" height="118mm" font-family="Pretendard,Apple SD Gothic Neo,Malgun Gothic,sans-serif" text-anchor="middle"><g transform="translate('+houseWidth+' 0) scale(-1 1)">'+base+'</g>'+labels+'</svg>'
await mkdir('docs/views',{recursive:true})
await writeFile('docs/views/plan.svg',svg)
