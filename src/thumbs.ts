import * as T from 'three'
import {loadSurfaces} from './materials.ts'
import {kinds,item} from './model.ts'
import {furniture} from './furniture.ts'
import {ambientOcclusion,setup} from './renderer.ts'
import {freeGeometry} from './geometry.ts'

async function renderCatalog(){
  await loadSurfaces()
  const canvas=document.createElement('canvas')
  const {scene,renderer}=setup(canvas)
  const width=840,height=650,ratio=width/height
  renderer.setSize(width,height)
  const camera=new T.OrthographicCamera(-ratio,ratio,1,-1,.01,25)
  camera.position.set(4.1,3.5,7)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const ao=ambientOcclusion(renderer,scene,camera,.42,true)
  scene.add(new T.HemisphereLight('#fffdf3','#f1e6dc',1.41))
  const key=new T.DirectionalLight('#fff6eb',2.26)
  key.position.set(-4,6,4)
  key.castShadow=true;key.shadow.mapSize.set(2048,2048)
  key.shadow.normalBias=.002
  scene.add(key)
  const fill=new T.DirectionalLight('#fff2de',.85)
  fill.position.set(4,3,-4);scene.add(fill)
  const output=document.createElement('canvas')
  output.width=420;output.height=325
  const ctx=output.getContext('2d')!
  for(const kind of kinds){
    const g=furniture(item(kind,'p',0,0))
    scene.add(g)
    g.updateMatrixWorld()
    const bounds=new T.Box3()
    g.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const pos:T.BufferAttribute=o.geometry.attributes.position
      const v=new T.Vector3()
      for(let i=0;i<pos.count;i+=2)bounds.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse))
    })
    const midpoint=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
    const span=Math.max(size.x/ratio,size.y)*.61
    camera.left=midpoint.x-span*ratio;camera.right=midpoint.x+span*ratio
    camera.top=midpoint.y+span;camera.bottom=midpoint.y-span
    camera.updateProjectionMatrix()
    if(ao){
      ao.configuration.aoRadius=span*.36
      ao.render(renderer)
    }else renderer.render(scene,camera)
    ctx.clearRect(0,0,420,325)
    ctx.save()
    ctx.translate(209,151+size.y/span*75)
    ctx.scale(size.x/span*77,19)
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,'rgba(48,37,21,.24)')
    gradient.addColorStop(1,'rgba(90,61,20,0)')
    ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore()
    ctx.drawImage(canvas,0,0,420,325)
    const el=new Image()
    el.id=kind;el.src=output.toDataURL('image/webp',.94)
    el.width=200
    document.body.append(el)
    scene.remove(g);freeGeometry(g)
  }
  renderer.dispose()
  document.body.dataset.ready='true'
}
renderCatalog()
