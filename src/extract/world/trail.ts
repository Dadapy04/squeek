import * as T from 'three'
import { SWING_ACTIVE, SWING_TOTAL, SWING_WIND, type Run } from '../sim.ts'
import { cut } from './motion.ts'

/** A tapered edge and translucent wake, one streaming mesh shared by all sword attacks. */
export function swordTrail(scene:T.Scene) {
  const segments=24, bands=4
  const vertices=new Float32Array((segments+1)*bands*3)
  const colors=new Float32Array((segments+1)*bands*4)
  const pos=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
  const tint=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',tint)
  const indices:number[]=[]
  for(let i=0;i<segments;i++) for(let j=0;j<bands-1;j++) {
    const n=i*bands+j
    indices.push(n,n+1,n+bands,n+1,n+1+bands,n+bands)
  }
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false,fog:false,forceSinglePass:true,
  }))
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  const inner=new T.Color(), outer=new T.Color(0xfffcd0)
  const widths=[-14,-3,0,1.4], opacities=[0,0.7,1,0]
  return (r:Run,yaw:number,reduced:boolean)=>{
    const elapsed=SWING_TOTAL-r.swing, end=SWING_WIND+SWING_ACTIVE
    mesh.visible=!r.spear && !reduced && elapsed>SWING_WIND && elapsed<end+0.097
    if(!mesh.visible) return
    mesh.position.set(r.x,0,r.y)
    mesh.rotation.y=yaw
    inner.setHex(r.blade?0xff891d:0x32bdff)
    const start=Math.max(SWING_WIND,elapsed-0.097)
    const duration=Math.min(end,elapsed)-start
    for(let i=0;i<=segments;i++) {
      const t=start+duration*i/segments
      const p=cut(t,!!r.backhand)
      const strength=1-(elapsed-t)/0.097
      const s=Math.sin(p.angle), c=Math.cos(p.angle)
      for(let j=0;j<bands;j++) {
        const radius=29+widths[j]!*strength
        const d=radius*Math.cos(p.pitch)
        pos.setXYZ(i*bands+j,p.gripX+d*s,p.gripY-radius*Math.sin(p.pitch),p.gripZ+p.shift+d*c)
        const color=j>=2?outer:inner
        tint.setXYZW(i*bands+j,color.r,color.g,color.b,opacities[j]!*strength)
      }
    }
    pos.needsUpdate=tint.needsUpdate=true
  }
}
