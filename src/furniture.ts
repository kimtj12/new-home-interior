import * as T from 'three'
import {black, bronze, chrome, fabric, finish, shade, walnut} from './materials.ts'
import {box, group, mesh, oval, rod, cylinder, tube, ring, books, paletteBooks, vase, monitor, plant, pillow, combine} from './geometry.ts'
import {products,radians,type Item} from './model.ts'
import {weatherLegs,weatherChair} from './weather.ts'
import {osbySeat,osbyTable} from './osby.ts'

function sofa(g:T.Group,c:string){
  const mat=fabric(c), lower=fabric(shade(c,.78))
  box(g,walnut('#503929'),2.54,.115,.76,0,.066,0,.02)
  box(g,lower,2.8,.21,.955,0,.205,0,.086)
  box(g,mat,2.714,.48,.212,0,.481,-.386,.094)
  for(const side of [-1,1]){
    box(g,mat,.226,.43,.951,side*1.293,.407,.001,.096)
    box(g,mat,.232,.124,.923,side*1.293,.61,.018,.058)
  }
  for(const i of [-1,0,1]){
    box(g,mat,.773,.194,.746,i*.788,.378,.118,.087)
    const back=box(g,mat,.788,.483,.232,i*.788,.6,-.218,.1)
    back.rotation.x=-.193
  }
  const colors=['#3e6052','#b9683e','#e5d7b7']
  pillow(g,colors[0],-.9,.641,-.015,.462,.424,.193,-.26,.22).rotation.z=.1
  pillow(g,colors[1],-.624,.593,.07,.395,.332,.17,-.35,.02).rotation.z=-.13
  pillow(g,colors[0],.92,.653,-.037,.462,.425,.202,-.26,-.21).rotation.z=-.12
  pillow(g,colors[2],.723,.605,.072,.383,.355,.17,-.34,-.2).rotation.z=.07
}
function lounge(g:T.Group,c:string){
  const wood=walnut('#845632'),mat=fabric(c)
  for(const s of [-1,1]){
    rod(g,wood,.026,[s*.346,.016,.32],[s*.336,.507,.211])
    rod(g,wood,.026,[s*.346,.016,-.36],[s*.336,.55,-.191])
    rod(g,wood,.02,[s*.34,.244,-.313],[s*.34,.31,.298])
    box(g,wood,.086,.057,.66,s*.348,.52,-.003,.026).rotation.x=.058
  }
  box(g,mat,.625,.205,.625,0,.323,.063,.099).rotation.x=.084
  box(g,mat,.694,.523,.165,0,.488,-.252,.081).rotation.x=-.28
  pillow(g,shade(c,1.22),0,.483,-.095,.47,.19,.116,-.28)
}
function coffee(g:T.Group,c:string){
  const m=walnut(c)
  for(const s of [-1,1]){
    const b=cylinder(g,walnut(shade(c,.82)),.142,.14,.313,s*.286,.161,0)
    b.scale.z=1.32
  }
  cylinder(g,m,.58,.568,.035,0,.337,0,64).scale.z=.565
  books(g,-.19,.355,.02,.93)
  vase(g,'#e9dfc7',.206,.355,-.05,.64)
  cylinder(g,finish('#655747'),.065,.04,.037,.19,.373,.105)
  cylinder(g,'#292a1f',.057,.057,.006,.19,.392,.105)
}
function chair(g:T.Group,c:string){
  const m=walnut(c)
  for(const s of [-1,1]){
    rod(g,m,.019,[.21*s,.01,.196],[s*.17,.426,.146])
    rod(g,m,.019,[.2*s,.012,-.185],[s*.171,.435,-.159])
    rod(g,m,.018,[.17*s,.407,-.155],[s*.197,.739,-.206])
  }
  box(g,m,.444,.059,.434,0,.411,.013,.028)
  box(g,fabric('#d2b88d'),.44,.058,.415,0,.453,.022,.028)
  for(let j=0;j<3;j++)tube(g,m,.027,[[-.216,.694+.034*j,-.128],[-.166,.7+.034*j,-.196],[0,.7+.034*j,-.225],[.166,.7+.034*j,-.196],[.216,.694+.034*j,-.128]])
}
function swivel(g:T.Group,c:string){
  const dark=black()
  for(let j=0;j<5;j++){
    const a=group(g,0,0,0,Math.PI*2*j/5)
    rod(a,dark,.018,[0,.122,0],[.263,.065,0])
    cylinder(a,dark,.032,.032,.034,.256,.035,0,12).rotation.x=Math.PI/2
  }
  cylinder(g,chrome(),.027,.037,.357,0,.238,0)
  box(g,fabric(c),.512,.101,.466,0,.439,0,.05)
  box(g,fabric(c),.501,.494,.087,0,.689,-.213,.044).rotation.x=-.127
  for(const s of [-1,1]){
    rod(g,dark,.014,[s*.26,.421,-.051],[s*.26,.635,-.051])
    box(g,dark,.064,.037,.272,s*.26,.632,-.024,.018)
  }
}
function ceramicTop(g:T.Group,wood:T.Material,width:number){
  // 직선 구간만 늘려 모든 규격에서 끝 반지름 450 mm와 세라믹 두께 9 mm를 유지한다.
  const x=width/2-.45
  function slab(radius:number,thickness:number){
    const shape=new T.Shape()
    shape.absarc(x,0,radius,-Math.PI/2,Math.PI/2,false)
    shape.absarc(-x,0,radius,Math.PI/2,Math.PI*1.5,false)
    shape.closePath()
    return new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:32}).rotateX(-Math.PI/2)
  }
  const ceramic=slab(.45,.009),tex=ceramic.attributes.uv
  for(let j=0;j<tex.count;j++)tex.setXY(j,tex.getX(j)/width+.5,tex.getY(j)/.9+.5)
  mesh(g,ceramic,finish('#f8efdf','feature',.49),0,.741)
  const base=slab(.449,.023),pos=base.attributes.position
  for(let j=0;j<pos.count;j++)if(pos.getY(j)<.001){
    pos.setX(j,pos.getX(j)*.983);pos.setZ(j,pos.getZ(j)*.967)
  }
  base.computeVertexNormals()
  mesh(g,base,wood,0,.718)
}
function dune(g:T.Group,c:string,width:number){
  const wood=walnut(c)
  ceramicTop(g,wood,width)

  // 프레임 내경은 전체 길이에서 520 mm를 뺀 값이다. 판재 곡선은 제품 사진 기준.
  for(const side of [-1,1]){
    const foot=group(g,side*(width/2-.26+.016),0,0,side===1?0:Math.PI)
    const outer=new T.Shape()
    outer.moveTo(0,0);outer.lineTo(.3,0)
    outer.quadraticCurveTo(.299,.394,.127,.718);outer.lineTo(0,.718)
    const inner=new T.Shape()
    inner.moveTo(0,0);inner.lineTo(.3,0);inner.lineTo(.3,.718);inner.lineTo(.191,.718)
    inner.quadraticCurveTo(.186,.296,0,.107)
    for(const panel of [outer,inner]){
      panel.closePath()
      const geo=new T.ExtrudeGeometry(panel,{depth:.032,bevelEnabled:false,curveSegments:24})
      geo.translate(0,0,-.016)
      const uv=geo.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j),uv.getX(j)*2)
      mesh(foot,geo,wood).rotation.y=panel===outer?.88:-Math.PI/2
    }
  }
}
function table(g:T.Group,c:string,round:boolean){
  const m=walnut(c)
  if(round){
    cylinder(g,m,.16,.269,.688,0,.354,0,56)
    for(let i=0;i<36;i++){
      const p=group(g,0,0,0,i*Math.PI/18)
      rod(p,m,.012,[.265,.026,0],[.16,.7,0])
    }
    cylinder(g,m,.55,.546,.048,0,.726,0,64)
    cylinder(g,m,.265,.271,.023,0,.016,0)
  }else{
    box(g,m,1.6,.062,.82,0,.719,0,.031)
    for(const s of [-1,1])box(g,m,.097,.7,.649,.557*s,.35,0,.036)
  }
  vase(g,finish('#b66e45','',.43),.016,.75,-.031,.947)
  for(const s of [-1,1]){
    for(const x of round?[-.19,.19]:[-.53,0,.53]){
      const a=group(g,round?s*.298:x,.754,round?x:s*.229,round?s*Math.PI/2:s===1?0:Math.PI)
      cylinder(a,'#f6eede',.131,.098,.018,0,.01,0)
      cylinder(a,'#e5d8bf',.096,.067,.024,0,.03,0)
      rod(a,chrome(),.006,[.155,.01,-.085],[.155,.01,.081])
    }
  }
  for(let i=0;i<9;i++){
    const a=group(g,.016,.957,-.031,i*2.4)
    const h=.16+.061*Math.sin(i*43)
    rod(a,'#6b7244',.002,[0,0,0],[i*.018,h,0])
    oval(a,i%2?'#e0a652':'#f0e2c3',.054,.03,.05,i*.018,h,0)
    oval(a,'#687a48',.055,.012,.027,i*.012,h*.6,0).rotation.z=.69
  }
}
// 침대 단면에 완만한 물결과 옆으로 늘어진 이불을 만든다.
function blanket(g:T.Group,width:number,color:string){
  const geo=new T.PlaneGeometry(1,1,68,26), pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2,v=pos.getY(i),e=Math.max(0,Math.abs(u)-.8)*5
    const x=width*.5*Math.sign(u)*(Math.min(1,Math.abs(u)/.8)*.982 + .043*Math.sin(e*1.8))
    const ripple=.01*Math.sin(15*u+2*v)+.005*Math.sin(25*u-3*v)+.008*Math.cos(12*u-4*v)
    pos.setXYZ(i,x,.599-.24*e**1.55+ripple+.019*Math.cos(v*5),.591-v*.62+.024*Math.sin(u*4.1-v))
  }
  geo.computeVertexNormals()
  const m=fabric(color);m.side=T.DoubleSide
  mesh(g,geo,m)
}
function bed(g:T.Group,c:string,single:boolean){
  const width=single?1.14:1.78,d=single?2.11:2.18,h=single?.94:1.06
  const bedColor=fabric('#c5af94')
  box(g,walnut(),width-.18,.142,d-.18,0,.079,0,.016)
  box(g,bedColor,width-.025,.212,d-.02,0,.21,0,.046)
  box(g,bedColor,width,h-.1,.118,0,h/2+.05,-d/2+.06,.052)
  for(const s of [-1,1])box(g,bedColor,width*.489,h*.69,.073,s*width*.245,h*.638,-d/2+.127,.034)
  box(g,fabric('#fff9f0'),width-.082,.202,d-.162,0,.393,.072,.061)
  box(g,fabric('#f2ebdd'),width-.016,.143,d-.581,0,.494,.233,.069)
  box(g,fabric('#e8ddcd'),width-.036,.097,.273,0,.568,-.384,.046)
  for(const s of single?[0]:[-1,1]){
    pillow(g,'#fff9f0',s*width*.24,.655,-d/2+.368,single?.741:.767,.475,.207,-.69)
    pillow(g,shade(c,1.18),s*width*.224,.649,-d/2+.557,single?.638:.591,.269,.191,-.496,.025*s)
  }
  blanket(g,width,c)
}
function nightstand(g:T.Group,c:string){
  const m=walnut(c)
  cylinder(g,m,.167,.18,.072,0,.037,0)
  cylinder(g,m,.208,.21,.34,0,.234,0)
  cylinder(g,walnut(shade(c,1.15)),.219,.216,.036,0,.429,0)
  cylinder(g,bronze(),.061,.081,.022,0,.46,0)
  cylinder(g,bronze(),.012,.015,.196,0,.574,0)
  const shadeMat=finish('#f1cf94','',.79)
  shadeMat.emissive.set('#ffdb99').multiplyScalar(.37)
  oval(g,shadeMat,.272,.188,.272,0,.689,0)
  cylinder(g,bronze(),.025,.025,.014,0,.781,0)
}
function storage(g:T.Group,c:string,w:number,h:number,d:number,doors:number,drawers:number){
  const paint=h>2?finish(c):walnut(c)
  box(g,shade(c,.55),w-.112,.098,d-.083,0,.06,0)
  box(g,paint,w,h-.103,d-.026,0,h*.5+.051,-.011,.009)
  const dw=(w-.02)/doors,dh=(h-.135)/drawers
  for(let j=0;j<doors;j++){
    for(let k=0;k<drawers;k++){
      const x=dw*(j-(doors-1)/2),y=.102+dh*(k+.5)
      box(g,paint,dw-.008,dh-.008,.028,x,y,d/2-.012,.005)
      if(h>2)box(g,bronze(),.013,.34,.018,x+dw*.425*(j%2?-1:1),1,d/2+.012,.005)
      else if(drawers>1)box(g,bronze(),.138,.012,.018,x,y+.042,d/2+.013,.005)
    }
  }
}
function shelves(g:T.Group,c:string){
  const m=walnut(c)
  box(g,walnut(shade(c,.77)),1.45,1.78,.014,0,.918,-.154)
  for(const s of [-1,0,1])box(g,m,.035,1.81,.323,.705*s,.905,0,.005)
  for(let k=0;k<=5;k++)box(g,m,1.432,.033,.323,0,.066+.345*k,0,.006)
  for(let k=0;k<5;k++){
    paletteBooks(g,-.66,.084+.345*k,0,4+k%3*3)
    if(k%2===0)vase(g,k===0?'#dbc3a1':'#7a916e',.2,.084+k*.345,0)
    else books(g,.24,.084+k*.345,0)
    paletteBooks(g,.386,.084+.345*k,0,5)
  }
}
function trofast(g:T.Group,c:string){
  const pine=finish(c,'wood',.55),plastic=finish('#ffffff','',.39)
  for(const y of [.009,.521])box(g,pine,.894,.018,.44,0,y,0,.002)
  for(const y of [.037,.493])for(const z of [-.211,.211])box(g,pine,.894,.038,.018,0,y,z,.002)
  // 측판과 칸막이에 수납함 테두리가 들어갈 홈을 세 줄 남긴다.
  for(const x of [-.456,-.152,.152,.456]){
    const outer=Math.abs(x)>.4
    let bottom=outer?0:.018
    for(const top of [.175,.305,.435,outer?.53:.512]){
      box(g,pine,.018,.44,top-bottom,x,(top+bottom)/2,0,.001).rotation.x=Math.PI/2
      if(top<.5)box(g,pine,outer?.01:.003,.016,.44,outer?x+Math.sign(x)*.004:x,top+.008,0)
      bottom=top+.016
    }
  }
  function rounded(x:number,z:number,r:number){
    const path=new T.Shape()
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      path.absarc((i===0||i===3?1:-1)*(x-r),(i<2?1:-1)*(z-r),r,a,a+Math.PI/2,false)
    }
    return path
  }
  function extrude(shape:T.Shape,depth:number){
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:6}).rotateX(-Math.PI/2)
  }
  // 수납함은 위가 열려 있고 바닥 쪽으로 좁아진다.
  const lip=rounded(.15,.21,.014)
  lip.holes.push(rounded(.134,.194,.04))
  const rim=extrude(lip,.01)
  const wall=rounded(.137,.197,.043)
  const base=extrude(wall,.003)
  wall.holes.push(rounded(.134,.194,.04))
  for(const [top,height] of [[.448,.10],[.318,.23]]){
    const body=extrude(wall,height-.01)
    const pos=body.attributes.position
    const scale=1-(height-.01)*.32
    for(let j=0;j<pos.count;j++){
      const taper=scale+pos.getY(j)*.32
      pos.setXYZ(j,pos.getX(j)*taper,pos.getY(j),pos.getZ(j)*taper)
    }
    body.computeVertexNormals()
    for(const x of [-.304,0,.304]){
      mesh(g,body,plastic,x,top-height)
      mesh(g,rim,plastic,x,top-.01)
      mesh(g,base,plastic,x,top-height).scale.set(scale,1,scale)
    }
  }
}
function desk(g:T.Group,c:string){
  const m=walnut(c)
  for(const s of [-1,1]){
    for(const t of [-1,1])rod(g,m,.029,[.687*s,.01,.292*t],[.62*s,.726,.226*t])
    rod(g,m,.019,[.667*s,.21,-.251],[.667*s,.21,.251])
  }
  box(g,m,1.5,.054,.71,0,.731,0,.023)
  box(g,m,1.168,.073,.535,0,.666,-.027,.01)
  monitor(g,0,.762,-.147)
  box(g,'#cdcec5',.406,.018,.135,.022,.776,.169,.008)
  for(let j=0;j<5;j++)box(g,'#67706b',.375,.003,.013,.02,.786,.121+j*.022)
  oval(g,'#464743',.066,.045,.115,.324,.784,.15)
  plant(g,-.582,.76,-.121,.215,'#bd7f4b');books(g,.548,.76,-.11,.88)
}
function media(g:T.Group,c:string){
  storage(g,c,2,.381,.387,4,1)
  box(g,black(),1.644,.956,.054,0,.942,-.128,.019)
  box(g,finish('#223031','',.17,.26),1.617,.924,.007,0,.948,-.098)
  for(const s of [-1,1])rod(g,black(),.011,[s*.595,.47,-.125],[s*.671,.39,.027])
  box(g,black(),.902,.05,.079,0,.409,.098,.019)
  vase(g,'#d6c8a8',-.88,.38,.039,.837)
  books(g,.78,.381,.057,.73)
}
function laundry(g:T.Group,c:string){
  for(const y of [0,.94]){
    box(g,finish(c,'',.39),.695,.931,.759,0,.47+y,0,.035)
    box(g,black(),.653,.106,.02,0,y+.835,.379,.008)
    cylinder(g,chrome(),.044,.044,.024,-.18,y+.834,.392).rotation.x=Math.PI/2
    cylinder(g,black(),.264,.25,.041,0,y+.423,.372,48).rotation.x=Math.PI/2
    cylinder(g,finish('#39444a','',.18,.39),.194,.196,.027,0,y+.423,.388,48).rotation.x=Math.PI/2
    ring(g,chrome(),.238,.008,0,y+.423,.398).rotation.x=0
  }
}
export function furniture(i:Item){
  const g=new T.Group(), c=i.color
  switch(i.kind){
    case 'sofa': sofa(g,c);break
    case 'lounge':lounge(g,c);break
    case 'coffee':coffee(g,c);break
    case 'dining':case 'table':table(g,c,i.kind==='dining');break
    case 'dune1800':case 'dune2000':dune(g,c,products[i.kind][1]/1000);break
    case 'osby1400':case 'osby1600':case 'osby1800':case 'osby2000':
      osbyTable(g,c,products[i.kind][1]/1000);break
    case 'osbychair':case 'osbybench1100':case 'osbybench1200':case 'osbybench1400':
      osbySeat(g,c,products[i.kind][1]/1000,i.kind!=='osbychair');break
    case 'weather1800':case 'weather2000':case 'weather2200':{
      const width=products[i.kind][1]/1000,wood=walnut(c)
      ceramicTop(g,wood,width)
      weatherLegs(g,wood,width);break
    }
    case 'goldenchair':case 'amanchair':case 'solvchair':weatherChair(g,walnut(c),i.kind);break
    case 'chair':chair(g,c);break
    case 'swivel':swivel(g,c);break
    case 'bed':case 'single':bed(g,c,i.kind==='single');break
    case 'nightstand':nightstand(g,c);break
    case 'shelves':shelves(g,c);break
    case 'trofast':trofast(g,c);break
    case 'desk':desk(g,c);break
    case 'media':media(g,c);break
    case 'wardrobe':storage(g,c,1.5,2.18,.605,4,1);break
    case 'dresser':storage(g,c,1.25,.775,.43,2,3);vase(g,'#e1d3b6',.312,.775,.021);books(g,-.336,.775,0);break
    case 'plant':plant(g,0,0,0,1,c);break
    case 'lamp':{
      cylinder(g,bronze(),.171,.176,.026,0,.018,0)
      rod(g,bronze(),.014,[0,0,0],[0,1.41,0])
      const mat=finish(c,'',.703);mat.emissive.set('#ffd492').multiplyScalar(.31)
      cylinder(g,mat,.138,.22,.318,0,1.38,0)
      ring(g,bronze(),.138,.005,0,1.541,0)
      ring(g,bronze(),.216,.005,0,1.223,0)
      break
    }
    case 'rug':box(g,finish(c,'rug',1),2.7,.015,2.04,0,.009,0,.006);break
    case 'ottoman':
      cylinder(g,fabric(c),.278,.278,.346,0,.196,0)
      oval(g,fabric(c),.57,.134,.57,0,.365,0)
      ring(g,fabric(shade(c,.77)),.277,.005,0,.345,0);break
    case 'laundry': laundry(g,c);break
    case 'custom':box(g,c,.85,.84,.55,0,.42,0,.023);break
  }
  combine(g)
  g.name=i.id
  place(g,i)
  return g
}
export function place(g:T.Group,i:Item) {
  const [,w,d,h]=products[i.kind]
  g.scale.set(i.w/w,i.h/h,i.d/d)
  g.rotation.y=-radians(i.angle)
  g.position.set(i.x/1000,0,i.z/1000)
}
