import * as T from 'three'
import {black,finish,bronze,chrome,walnut} from './materials.ts'
import {box,group,oval,cylinder,rod,tube,ring,surface,plant,books,vase,combine} from './geometry.ts'
import type {Cut} from './architecture.ts'
import {plan} from './model.ts'

const quarter=Math.PI/2
const glass=new T.MeshStandardMaterial({color:'#b9d5d2',transparent:true,depthWrite:false,opacity:.26,roughness:.17})
const mirror=()=>finish('#afc1bf','',.14,.54)
const white=()=>finish('#fbfaf6','',.285)
const door=()=>finish('#f6f5ee')
const stone=()=>finish('#fff','worktop',.36)
function cabinet(g:T.Group,x:number,z:number,w:number,d:number,h:number,count:number,angle=0,rows=1){
  const a=group(g,x,0,z,angle)
  const base=.075, cw=w/count,ch=(h-base-.02)/rows
  box(a,'#b8ab96',w-.062,base,d-.072,0,base/2,-.018)
  box(a,'#ded7c8',w-.004,h-base,d-.039,0,(h+base)/2,-.017)
  for(let j=0;j<count;j++)for(let i=0;i<rows;i++){
    box(a,door(),cw-.012,ch-.013,.03,(j-(count-1)/2)*cw,base+ch*(i+.5),d/2-.015,.006)
  }
  box(a,door(),w-.002,.022,d,0,h-.012,0)
  return a
}
function faucet(g:T.Group,x:number,y:number,z:number,scale=1){
  const a=group(g,x,y,z)
  a.scale.setScalar(scale)
  cylinder(a,chrome(),.032,.041,.159,0,.081,0)
  tube(a,chrome(),.018,[[0,.12,0],[0,.296,0],[0,.362,.093],[0,.313,.18],[0,.252,.184]])
  rod(a,chrome(),.013,[.02,.114,0],[.103,.208,0])
}
function kitchen(g:T.Group,upper:T.Group,inside:T.Group){
  const x=8.325
  cabinet(g,x,.375,3.748,.726,.87,7)
  box(g,stone(),3.754,.049,.763,x,.892,.381,.011)
  cabinet(g,8.27,2.16,1.594,.671,.86,3,Math.PI,2)
  box(g,stone(),1.653,.056,.729,8.27,.888,2.16,.013)
  box(g,door(),1.594,.769,.038,8.27,.476,plan.fixed.island[3]/1000-.019,.007)
  for(const dx of [-.783,.783])box(g,door(),.038,.852,.693,8.27+dx,.437,2.16)
  surface(g,finish('#ffffff','splashGrid',.48),3.75,.239,x,1.035,.005,1.56,.2)
  for(const dx of [-1.32,1.32]){
    const w=1.108
    surface(inside,finish('#ffffff','splashGrid',.48),w,1.139,x+dx,1.727,.005,w/2.4,.94)
    if(dx<0)cabinet(inside,x+dx,.181,w,.348,.88,2).position.y=1.48
  }
  cabinet(inside,x,.172,1.531,.341,.574,3).position.y=1.799
  box(g,chrome(),.938,.024,.513,8.185,.927,.431,.012)
  box(g,'#5b6666',.872,.022,.446,8.185,.937,.431,.011)
  box(g,chrome(),.789,.021,.376,8.185,.939,.431,.01)
  cylinder(g,black(),.041,.045,.007,8.13,.951,.398)
  faucet(g,8.18,.925,.169)
  box(g,black(),.656,.043,.498,9.605,.94,.41,.014)
  for(const [dx,dz,r] of [[-.155,-.11,.094],[-.155,.115,.08],[.143,.04,.138]]){
    ring(g,chrome(),r,.01,9.605+dx,.97,.41+dz)
    cylinder(g,'#353330',r*.76,r*.76,.026,9.605+dx,.972,.41+dz)
    for(let j=0;j<3;j++){
      const a=group(g,9.605+dx,.992,.41+dz,j*Math.PI/3)
      box(a,black(),r*2.39,.015,.011,0,0,0,.003)
    }
  }
  box(inside,chrome(),.884,.059,.553,9.605,1.695,.29,.014)
  box(inside,chrome(),.331,.67,.26,9.605,2.056,.136,.012)
  box(inside,black(),.864,.022,.024,9.605,1.682,.563)
  // 냉장고는 무상 상부장 아래에 놓을 수 있는 가전 예시다.
  const fridge=group(g,10.574,0,2.796,-quarter)
  box(fridge,'#877f75',1.881,1.771,.758,0,.914,0,.024)
  for(let j=0;j<4;j++){
    const dx=(j-1.5)*.468
    box(fridge,finish('#d4d5cf','',.32,.21),.453,1.008,.067,dx,1.292,.39,.012)
    box(fridge,finish('#bfc4bf','',.32,.22),.453,.704,.067,dx,.415,.39,.012)
  }
  cabinet(inside,10.58,2.796,2.071,.769,.505,4,-quarter).position.y=1.841
  cabinet(g,6.22,2.866,2.017,.477,.869,4,quarter)
  box(g,stone(),.501,.037,2.024,6.22,.888,2.866)
  plant(g,6.214,.91,2.184,.289,'#b66e43')
  box(g,black(),.281,.361,.298,6.198,1.096,3.238,.027)
  box(g,chrome(),.061,.27,.239,6.332,1.085,3.238,.009)
  cabinet(upper,6.22,2.866,2.018,.444,.768,4,quarter).position.y=1.55
  box(g,walnut(),.444,.031,.359,7.798,.939,2.207,.015)
  cylinder(g,'#976243',.232,.125,.089,8.651,.962,2.155)
  for(const [j,c]of ['#cf7c2a','#a4a742','#dfa53a','#b44d21','#ddb34c'].entries()){
    oval(g,c,.134,.128,.13,8.65+Math.sin(1.26*j)*.115,1.026,2.16+Math.cos(1.26*j)*.115)
  }
  vase(g,'#f3dfc7',6.826,.917,.221)
  plant(g,7.241,.917,.204,.273,'#ede2c5')
}
function vanity(g:T.Group,full:T.Group,x:number,z:number,rot:number,w:number){
  const p=group(g,x,0,z,rot)
  const m=group(full,x,0,z,rot)
  cabinet(p,0,0,w,.472,.562,2).position.y=.253
  box(p,stone(),w,.049,.51,0,.842,0,.012)
  oval(p,white(),.519,.077,.338,0,.883,.04)
  oval(p,'#cfd2cb',.407,.034,.247,0,.91,.044)
  faucet(p,0,.863,-.164,.54)
  box(m,mirror(),w-.016,.901,.109,0,1.568,-.193,.015)
  box(m,door(),.014,.901,.116,0,1.568,-.191)
}
function toilet(g:T.Group,x:number,z:number,rot=0){
  const p=group(g,x,0,z,rot)
  oval(p,white(),.344,.484,.545,0,.225,-.047)
  box(p,white(),.375,.604,.153,0,.366,-.236,.064)
  oval(p,'#d6d8d4',.403,.132,.606,0,.379,.035)
  oval(p,white(),.399,.091,.596,0,.43,.04)
  cylinder(p,chrome(),.023,.023,.013,.07,.67,-.236)
}
function bath(g:T.Group,full:T.Group){
  const tile=finish('#fff','bathGrid',.57)
  const showerTile=finish('#fff','showerGrid',.59)
  toilet(g,3.116,2.235)
  vanity(g,full,3.907,3.293,-quarter,1.044)
  box(g,'#e9e5d9',.892,.05,1.081,2.196,.024,3.318)
  box(g,chrome(),.113,.016,.113,2.021,.058,3.629)
  box(g,glass,.014,1.932,1.105,2.668,.983,3.312)
  box(g,chrome(),.017,1.921,.026,2.67,.992,3.836)
  rod(g,chrome(),.019,[1.865,.669,3.21],[1.865,1.776,3.21])
  rod(g,chrome(),.021,[1.865,1.775,3.21],[2.138,1.775,3.21])
  cylinder(g,chrome(),.101,.101,.035,2.14,1.759,3.21)
  rod(g,chrome(),.032,[1.853,.825,3.096],[1.853,.825,3.368])
  toilet(g,11.58,3.511,quarter)
  vanity(g,full,11.463,2.82,quarter,.774)
  box(g,white(),1.483,.477,.733,11.962,.246,2.113,.048)
  box(g,'#c1cbcb',1.351,.022,.593,11.962,.483,2.109,.011)
  box(g,white(),1.244,.054,.515,11.958,.48,2.12,.026)
  faucet(g,11.377,.479,1.827,.736)
  for(const [x,z,w,mat,rotation] of [
    [11.96,1.743,1.52,tile,0],[11.206,2.773,2.044,tile,quarter],
    [12.715,2.395,1.302,tile,-quarter],[11.96,3.815,1.52,tile,Math.PI],
    [3.119,1.855,.911,showerTile,0],[1.844,3.3,1.103,showerTile,quarter],
    [4.171,3.301,1.1,showerTile,-quarter],[3.768,2.735,.784,showerTile,0]
  ] as const)surface(full,mat,w,2.391,x,1.2,z,w/2.4,2).rotation.y=rotation
}
function openShelves(g:T.Group,x:number,z:number,w:number,d:number,h:number,turn=0){
  const m=finish('#f1f0e6')
  const p=group(g,x,0,z,turn)
  for(let i=0;i<4;i++){
    const y=.137+i*(h-.27)/3
    box(p,m,w,.029,d,0,y,0,.005)
    for(let j=0;j<Math.floor(w/.45);j++){
      const dx=-w/2+.254+.452*j
      const color=['#bbad99','#ccbfaf','#a7a999','#e3dcd1'][(i+j)%4]
      box(p,color,.366,.214,d*.8,dx,y+.122,0,.011)
      box(p,'#7b6a59',.096,.023,.017,dx,y+.149,d*.403,.006)
    }
  }
  for(const s of [-1,1])box(p,bronze(),.029,h,.03,s*(w/2-.027),h/2,d/2-.02)
}
// 기본형의 다용도실 수전과 안방 앞 발코니 전동 건조대. 위치와 치수는 추정이다.
function utility(g:T.Group,inside:T.Group){
  rod(g,chrome(),.04,[1.84,.958,1.244],[1.93,.958,1.244])
  rod(g,chrome(),.017,[1.93,.958,1.244],[1.93,.886,1.244])
  rod(g,chrome(),.017,[1.915,.959,1.244],[1.915,1.039,1.244])
  box(g,chrome(),.072,.015,.027,1.917,1.038,1.244,.007)
  box(g,chrome(),.137,.012,.137,2.023,.013,1.308)
  for(let j=-3;j<=3;j++)box(g,'#69675f',.098,.002,.006,2.023,.02,1.308+j*.014)
  const rack=group(inside,11.709,2.326,8.591)
  box(rack,door(),1.168,.108,.333,0,0,0,.019)
  box(rack,chrome(),.337,.019,.196,0,-.053,0,.008)
  for(const dx of [-.46,.46]){
    for(const dir of [-1,1])rod(rack,chrome(),.012,[dx,-.049,dir*.11],[dx,-.237,-dir*.11])
    box(rack,door(),.054,.041,.615,dx,-.245,0,.009)
  }
  for(const dz of [-.26,-.086,.086,.26])rod(rack,chrome(),.013,[-.713,-.246,dz],[.713,-.246,dz])
}
export function fixtures(root:T.Group){
  const g=group(root), high=group(root), inside=group(root)
  kitchen(g,high,inside)
  bath(g,inside)
  utility(g,inside)
  cabinet(g,1.395,3.039,1.649,.421,1.165,4,-quarter)
  cabinet(high,1.395,3.039,1.649,.421,1.174,4,-quarter).position.y=1.15
  openShelves(g,.217,1.604,.864,.418,1.75,quarter)
  openShelves(g,1.398,1.604,.864,.418,1.75,-quarter)
  openShelves(g,5.019,2.947,1.281,.405,1.75)
  openShelves(g,4.539,3.513,.706,.399,1.75,quarter)
  openShelves(g,11.513,.798,1.487,.4,1.75,-quarter)
  openShelves(g,10.835,.216,.919,.408,1.75)
  openShelves(g,14.16,1.285,2.517,.431,1.927,-quarter)
  openShelves(g,12.177,.35,.555,.611,1.927)
  for(const [x,z,w,angle] of [[.802,2.125,.852,0],[5.277,3.938,.922,0],[10.264,1.153,.742,-quarter],[13.315,2.665,.877,0]]){
    for(const s of [-1,1]){
      const dx=s*w*.25
      const a=group(g,x,0,z,angle)
      box(a,door(),w/2-.009,1.075,.046,dx,.551,0,.005)
      box(a,bronze(),.015,.196,.024,s*.04,.932,.032,.006)
      box(group(high,x,0,z,angle),door(),w/2-.009,1.176,.046,dx,1.677,0,.006)
    }
  }
  cabinet(g,14.075,3.311,1.105,.59,.76,2,-quarter)
  box(g,stone(),.625,.048,1.144,14.073,.78,3.316)
  box(inside,mirror(),.034,1.181,1.092,14.321,1.415,3.318)
  books(g,14.016,.81,3.606,.673)
  // 실외기 루버와 피난구 덮개
  box(g,'#cad0ca',1.127,.853,.522,.718,.434,.35,.033)
  for(let i=0;i<10;i++)box(g,'#898b87',.95,.027,.04,.716,.152+.064*i,.612)
  for(const x of [13.181,14.061]) {
    box(g,'#d0ccc4',.689,.021,.73,x,.017,8.862)
    box(g,'#ebe8e2',.648,.014,.692,x,.037,8.862)
    box(g,chrome(),.121,.019,.042,x,.05,9.137)
  }
  combine(g);combine(high);combine(inside)
  return (cut:Cut)=>{high.visible=cut==='full';inside.visible=cut==='full'}
}
