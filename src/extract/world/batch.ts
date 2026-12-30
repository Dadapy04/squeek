import { finishes, mantle, velvet } from './finish.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'

const shapes = {
  leftHem:mantle(-1), rightHem:mantle(1),
  pack: new RoundedBoxGeometry(1,1,1,1,0.14),
  metal: new T.SphereGeometry(0.5,24,14),
  masonry: new T.PlaneGeometry().rotateY(Math.PI),
  block: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(0.56),
  oval: new T.SphereGeometry(0.5, 12, 8),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  point: new T.ConeGeometry(0.5, 1, 6),
  gem: new T.OctahedronGeometry(0.56),
  fire: new T.OctahedronGeometry(0.56),
  loop: new T.RingGeometry(0.477, 0.5, 56).rotateX(-Math.PI / 2),
  pool: new T.CircleGeometry(0.5, 32).rotateX(-Math.PI / 2),
  shade: new T.PlaneGeometry().rotateX(-Math.PI / 2),
  halo: new T.PlaneGeometry(),
}
type Shape = keyof typeof shapes
const alloy = new T.MeshStandardMaterial({ roughness:0.33, metalness:0.46 })
const solid = new T.MeshStandardMaterial({ roughness:0.56, metalness:0.12 })
const wall = new T.MeshStandardMaterial({roughness:0.88, metalness:0.04, bumpScale:1.55})
const cheapWall = new T.MeshLambertMaterial()
let loading = false
function loadMasonry() {
  if (loading) return
  loading=true
  new T.TextureLoader().load(new URL('./masonry.webp',import.meta.url).href, texture=>{
    texture.colorSpace=T.SRGBColorSpace
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.repeat.set(1.5,1)
    wall.map=wall.bumpMap=cheapWall.map=texture
    wall.needsUpdate=cheapWall.needsUpdate=true
  })
}
let surfaces:ReturnType<typeof finishes>|undefined
const fast = new T.MeshLambertMaterial()
const lit = new T.MeshBasicMaterial()
const thin = new T.MeshBasicMaterial({ transparent:true, opacity:0.34, depthWrite:false })
const pixels = new Uint8Array(64*64*4)
for (let i=0; i<4096; i++) {
  const d = Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  pixels.set([255,255,255, Math.round(255 * Math.max(0,1-d*d)**3)],i*4)
}
const map = new T.DataTexture(pixels,64,64)
map.magFilter = T.LinearFilter
map.needsUpdate = true
const halo = new T.MeshBasicMaterial({ map, transparent:true, opacity:0.42, blending:T.AdditiveBlending, depthWrite:false })
const shade = new T.MeshBasicMaterial({ map, transparent:true, opacity:0.86, depthWrite:false })

/** One draw per silhouette. Bones pose in local space, simulation stays in X/Z. */
export class Batch {
  private meshes = new Map<Shape,T.InstancedMesh>()
  private root = new T.Object3D()
  private frame = new T.Matrix4()
  private local = false
  private part = new T.Object3D()
  private color = new T.Color()
  private scene: T.Scene
  constructor(scene: T.Scene) { this.scene = scene }

  private detailed = true
  private fine = false
  private material(s:Shape) {
    if(s==='leftHem'||s==='rightHem') return velvet
    if(s==='masonry') return this.detailed?wall:cheapWall
    if(s==='halo'||s==='shade'||s==='pool') return s==='halo'?halo:s==='shade'?shade:thin
    if(s==='loop'||s==='fire') return lit
    if(!this.detailed) return fast
    if(this.fine && (s==='oval'||s==='metal'||s==='pack'||s==='block')) return (surfaces??=finishes())[s]
    return s==='metal'?alloy:solid
  }
  detail(on:boolean, fine:boolean) {
    this.detailed=on
    this.fine=fine
    for(const [shape,mesh] of this.meshes) mesh.material=this.material(shape)
  }
  begin() {
    for (const m of this.meshes.values()) m.count = 0
    this.at(0,0)
  }
  at(x:number, z:number, yaw=0, y=0, scale=1, tilt=0) {
    this.root.position.set(x,y,z)
    this.root.rotation.set(tilt,yaw,0,'YXZ')
    this.root.scale.setScalar(scale)
    this.root.updateMatrix()
    if (this.local) this.root.matrix.premultiply(this.frame)
  }
  /** Pose a rig relative to the current root, leaving ground effects in world space. */
  inFrame(draw: () => void) {
    this.frame.copy(this.root.matrix)
    this.local = true
    try { draw() } finally {
      this.local = false
      this.root.matrix.copy(this.frame)
    }
  }
  add(s:Shape, tint:number, x:number,y:number,z:number,w:number,h:number,d:number, rz=0,rx=0,ry=0) {
    let mesh = this.meshes.get(s)
    if (!mesh) {
      if (s==='masonry') loadMasonry()
      const material = this.material(s)
      mesh = new T.InstancedMesh(shapes[s], material, s==='leftHem'||s==='rightHem'?1:s==='block'||s==='stone'?1024:512)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = !material.transparent && material!==lit && s!=='masonry'
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.scene.add(mesh)
      this.meshes.set(s,mesh)
    }
    if (mesh.count >= mesh.instanceMatrix.count) return
    this.part.position.set(x,y,z)
    this.part.scale.set(w,h,d)
    this.part.rotation.set(rx,ry,rz,'YXZ')
    this.part.updateMatrix()
    mesh.setMatrixAt(mesh.count, this.part.matrix.premultiply(this.root.matrix))
    mesh.setColorAt(mesh.count++,this.color.setHex(tint))
  }
  // Local joint endpoints. The cylinder's long axis is +Y.
  link(tint:number, x:number,y:number,z:number, u:number,v:number,w:number, diameter:number) {
    const dx=u-x,dy=v-y,dz=w-z
    const yz=Math.hypot(dy,dz)
    this.add('rod',tint,(x+u)/2,(y+v)/2,(z+w)/2,diameter,Math.hypot(dx,yz),diameter,
      -Math.atan2(dx,yz),Math.atan2(dz,dy))
  }
  finish() {
    for (const m of this.meshes.values()) {
      m.visible = m.count > 0
      if (!m.visible) continue
      for (const a of [m.instanceMatrix,m.instanceColor!]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0,m.count*a.itemSize)
        a.needsUpdate = true
      }
    }
  }
}
