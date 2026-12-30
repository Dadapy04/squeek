import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'

const shapes = {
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
  private part = new T.Object3D()
  private color = new T.Color()
  private scene: T.Scene
  constructor(scene: T.Scene) { this.scene = scene }

  private detailed = true
  detail(on:boolean) {
    this.detailed = on
    for (const mesh of this.meshes.values()) {
      if (mesh.material===wall || mesh.material===cheapWall) mesh.material=on?wall:cheapWall
      if (mesh.material===alloy || mesh.material===solid || mesh.material===fast)
        mesh.material=on?(mesh.geometry===shapes.metal?alloy:solid):fast
    }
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
  }
  add(s:Shape, tint:number, x:number,y:number,z:number,w:number,h:number,d:number, rz=0,rx=0,ry=0) {
    let mesh = this.meshes.get(s)
    if (!mesh) {
      if (s==='masonry') loadMasonry()
      const material = s==='masonry'?(this.detailed?wall:cheapWall):s==='halo'?halo:s==='shade'?shade:s==='loop'||s==='fire'?lit:s==='pool'?thin:s==='metal'?alloy:solid
      mesh = new T.InstancedMesh(shapes[s], material, s==='block'||s==='stone'?1024:512)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = material===solid || material===alloy
      if (!this.detailed && mesh.castShadow) mesh.material=fast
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
