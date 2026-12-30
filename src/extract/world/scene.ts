import { swordTrail } from './trail.ts'
import { blasts } from './blast.ts'
import { profiles, renderSize, type Level } from './quality.ts'
import * as T from 'three'
import { Batch } from './batch.ts'
import { knight, monster } from './actors.ts'
import { encounters, attackZone } from './encounters.ts'
import { cavern, palette } from './cavern.ts'
import { HP_MAX, foeView, HUNTER, type Run } from '../sim.ts'
import { t } from '../i18n.ts'
import { doorPad, roomAt } from '../dungeon.ts'

const floors = import.meta.glob<string>('./stone/*.webp',{eager:true, query:'?url', import:'default'})

export function expedition(board:HTMLCanvasElement, portrait:HTMLCanvasElement) {
  const context=board.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'})
  if (!context) return null
  const renderer=new T.WebGLRenderer({canvas:board, context, alpha:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  const scene=new T.Scene()
  const trail=swordTrail(scene)
  const camera=new T.PerspectiveCamera(55,1,1,650)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rocks=new Batch(scene), actors=new Batch(scene)
  const floor=new T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial|T.MeshLambertMaterial>(new T.PlaneGeometry(454,302),new T.MeshStandardMaterial({color:0x47576b, roughness:0.43, metalness:0.21, bumpScale:0.85}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  const sun=new T.DirectionalLight(0xffe5c7,2.3)
  sun.position.set(-95,192,83)
  Object.assign(sun.shadow.camera,{left:-185,right:185,top:190,bottom:-190,near:1,far:500})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=0.44
  sun.shadow.bias=-0.0004
  sun.castShadow=true
  renderer.shadowMap.type=T.PCFShadowMap
  const sky=new T.HemisphereLight(0xe0f1ff,0x857692,1.65)
  const lantern=new T.PointLight(0xffb259,2100,102,2)
  const rim=new T.PointLight(0x54faff,8800,148,2)
  const fog=new T.FogExp2(0x102233,0.0049)
  scene.fog=fog
  scene.background=fog.color
  // Restrict the extra warm light to the nearest gate on the two upper tiers.
  const firelight=new T.PointLight(0xff9938,0,140,2)
  scene.add(floor,sky,sun,lantern,rim,firelight)
  const point=new T.Vector3()
  let lastRoom='', depth=0, wallKey='', heading=0, lastTime=0, prev:Run|null=null
  let fx=0,fz=0,prevX=0,prevZ=0,stride=0,guard=0,side=0,forward=1
  const loader=new T.TextureLoader()
  const frustum=new T.Frustum()
  const viewProjection=new T.Matrix4()
  const bounds=new T.Sphere()
  const fallbackFloor=new T.MeshLambertMaterial()
  const detailedFloor=floor.material
  // Reuse the existing stone sample. Dark seams trap water, the tops stay matte.
  detailedFloor.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      #if defined(USE_MAP) && defined(USE_BUMPMAP)
        float stone = dot(sampledDiffuseColor.rgb, vec3(0.22,0.68,0.10));
        float damp = 1.0 - smoothstep(0.03,0.17,stone);
        roughnessFactor = mix(0.58,0.19,damp);
        diffuseColor.rgb *= 1.0-0.32*damp;
      #endif
    `)
  }
  let lastQuality:Level|undefined

  // Reuse the gameplay rig and GL context once, then let the title idle.
  renderer.setSize(560,560,false)
  camera.position.set(0,28,53)
  camera.lookAt(0,16,0)
  scene.background=null
  floor.visible=false
  scene.fog=null
  lantern.position.set(-21,42,23)
  rim.position.set(15,30,-14)
  actors.begin()
  knight(actors,{x:0,y:0,age:0,gait:0,stepping:false,hurt:0,swing:0,dodge:0,
    spear:null,blade:null,shield:4,sword:true,blocking:false}, -0.61,true)
  actors.finish()
  renderer.render(scene,camera)
  portrait.width=560
  portrait.height=560
  portrait.getContext('2d')?.drawImage(board,0,0)
  floor.visible=true
  scene.background=fog.color
  scene.fog=fog
  renderer.setClearAlpha(1)

  return function paint(r:Run,ctx:CanvasRenderingContext2D,w:number,h:number,yaw:number,lift:number,level:Level,reducedPixels:boolean) {
    if(context.isContextLost()) return false
    const profile=profiles[level]
    const low=level==='low'
    const [rw,rh]=renderSize(level,w,h,window.devicePixelRatio,reducedPixels)
    if(board.width!==rw || board.height!==rh) renderer.setSize(rw,rh,false)
    if (level!==lastQuality) {
      firelight.visible=profile.shadow>0
      if (detailedFloor.map) {
        detailedFloor.map.anisotropy=Math.min(profile.anisotropy,renderer.capabilities.getMaxAnisotropy())
        detailedFloor.map.needsUpdate=true
        detailedFloor.bumpMap=profile.shadow?detailedFloor.map:null
        detailedFloor.needsUpdate=true
      }
      lastQuality=level
      renderer.shadowMap.enabled=sun.castShadow=profile.shadow>0
      sun.shadow.map?.dispose()
      sun.shadow.map=null
      sun.shadow.mapSize.set(profile.shadow,profile.shadow)
      actors.detail(!low,profile.shadow>0)
      rocks.detail(!low,profile.shadow>0)
      floor.material=low?fallbackFloor:detailedFloor
    }
    const [accent,,skyColor]=palette[r.depth-1]
    if(depth!==r.depth) {
      depth=r.depth
      fog.color.setHex(skyColor)
      const mat=detailedFloor
      const url=floors['./stone/'+depth+'.webp']
      loader.load(url,texture=>{
        if (depth!==r.depth || floors['./stone/'+depth+'.webp']!==url) {texture.dispose();return}
        texture.colorSpace=T.SRGBColorSpace
        texture.anisotropy=Math.min(profiles[lastQuality!].anisotropy,renderer.capabilities.getMaxAnisotropy())
        mat.map?.dispose()
        mat.map=fallbackFloor.map=texture
        mat.bumpMap=profiles[lastQuality!].shadow?texture:null
        fallbackFloor.needsUpdate=true
        mat.color.setHex(0xffffff)
        mat.needsUpdate=true
      })
    }
    const nextRoom=r.seed+'/'+r.depth+'/'+r.roomId
    const jump=r!==prev || lastRoom!==nextRoom || r.age<lastTime
    const dt= Math.min(0.06,Math.max(0,r.age-lastTime))
    const ease=jump || reduced.matches ? 1 : 1-Math.exp(-dt*17)
    const target=Math.PI/2-r.facing
    heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(r.swing||r.blocking?1:ease)
    const moved=jump?0:Math.min(126*dt,Math.hypot(r.x-prevX,r.y-prevZ))
    prevX=r.x
    prevZ=r.y
    const walking=r.stepping && !jump && !reduced.matches
    const speed=walking && dt>0 ? moved/dt : 0
    const phase=r.stridePhase??0
    // Aiming and a committed swing can turn the torso away from the path of travel.
    const headingDelta=heading+(r.moveHeading??r.facing)
    if (walking) {
      side+=(Math.cos(headingDelta)-side)*ease
      forward+=(Math.sin(headingDelta)-forward)*ease
    }
    stride+=((speed/97)-stride)*ease
    guard+=(Number(r.blocking)-guard)*ease
    fx+=(r.x-fx)*ease
    fz+=(r.y-fz)*ease
    lastRoom=nextRoom
    lastTime=r.age
    prev=r
    const time=reduced.matches?0:r.age
    const x=Math.sin(yaw),z=Math.cos(yaw)
    const dist=94+Math.max(0,1.6-w/h)*28
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    camera.position.set(fx+dist*x,57+lift,fz+dist*z)
    camera.lookAt(fx-36*x,11,fz-36*z)
    if (!reduced.matches && r.shake) {
      camera.position.x+=Math.sin(time*72)*r.shake*3
      camera.position.y+=Math.cos(time*59)*r.shake*3
    }
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const key=[nextRoom,level,r.slain.length,r.flags?.length,(r.roomClock??0)>8,
      Math.abs(camera.position.x)>106?Math.sign(camera.position.x):0,
      Math.abs(camera.position.z)>146?Math.sign(camera.position.z):0].join(':')
    if(wallKey!==key) {
      cavern(rocks,r,camera.position.x,camera.position.z,low)
      wallKey=key
    }
    const room=r.chart && roomAt(r.chart,r.roomId)
    firelight.intensity=0
    let nearest=Infinity
    if (firelight.visible) for(const door of room?.doors??[]) {
      const p=doorPad(door.dir)
      const score=(p.x-r.x)**2+(p.y-r.y)**2
      if (score>=nearest) continue
      nearest=score
      firelight.position.set(p.x*0.86,33,p.y*0.86)
      firelight.intensity=r.gloom?800:11000+Math.sin(time*5)*190
    }
    sky.intensity=r.gloom?0.38:1.06
    sun.intensity=r.gloom?0.3:2.22
    fog.density=r.gloom?0.008:0.0034
    lantern.position.set(r.x+6*x-23*z,42,r.y+6*z+23*x)
    lantern.color.setHex(r.hurt?0xff381a:r.channel?0x7dffcd:0xffc180)
    lantern.intensity=2350+Math.sin(time*9)*110
    rim.intensity=r.gloom?1350:10800
    rim.color.setHex(accent)
    rim.position.set(r.x-64*x,31,r.y-64*z)
    actors.begin()
    encounters(actors,r,yaw,time,accent)
    knight(actors,r,heading,reduced.matches,phase,stride,guard,side,forward)
    const foes=foeView(r)
    for(const f of foes) {
      const behind=(f.x-r.x)*x+(f.y-r.y)*z
      const blocksHero=behind>9 && Math.abs((f.x-r.x)*z-(f.y-r.y)*x)<22
      bounds.center.set(f.x,13,f.y)
      bounds.radius=f.kind==='boss'?120:42
      if (frustum.intersectsSphere(bounds)) monster(actors,f,r,accent,reduced.matches,blocksHero)
      attackZone(actors,f,yaw)
      if (f.wind>0 && (f.id===HUNTER||f.kind==='boss')) {
        rim.color.setHex(0xff3517)
        rim.position.set(f.x,22,f.y)
      }
    }
    trail(r,heading,reduced.matches)
    blasts(actors,r,yaw,low,reduced.matches)
    const core=r.soul?.center, boom=r.booms?.at(-1)
    if (core && core.room===r.roomId && r.soul!.embers>0) {
      rim.position.set(core.x,36,core.y)
      rim.color.setHex(0x57fff5)
      rim.intensity+=43000*r.soul!.embers**2
    } else if (boom && (!boom.room || boom.room===r.roomId)) {
      rim.position.set(boom.x,22,boom.y)
      rim.color.setHex(0xff6a2a)
      rim.intensity+=33000*boom.life
    }
    actors.at(0,0)
    if (profile.shadow && !r.gloom) {
      // Two layers of light through the rafters, billboarded around the vertical.
      actors.at(46,47,yaw)
      actors.add('halo',0x35577e,0,44,0,45,160,1,-0.45)
      actors.add('halo',0x6190b8,9,58,0,10,166,1,-0.45)
      actors.add('halo',0x3a5e91,-11,46,0,6,137,1,-0.45)
      actors.at(0,0)
      actors.add('halo',0x497a98,26,0.32,47,65,76,1,0,-Math.PI/2)
    }
    for(let i=0;i<profile.particles;i++) {
      const a=(i*89)%214-107+Math.sin(i+time)*3
      const b=(i*163)%300-150
      actors.add('fire',i%2?accent:0xffd691,a,(i*17+time*4)%65,b,0.64,1.2,0.64)
    }
    if (!low && !reduced.matches && (r.depth===2 || r.depth===6)) {
      // Rain through the roots and condensation under the frozen canopy.
      for (let i=1;i<=24;i++) {
        const h=78-(i*41+time*82)%78
        actors.add('fire',0x78bccf,(i*71)%218-109,h,(i*107)%282-141,0.27,4,0.27)
      }
    }
    actors.finish()
    renderer.render(scene,camera)
    if (board.dataset.calls!==String(renderer.info.render.calls)) board.dataset.calls=String(renderer.info.render.calls)
    if (board.dataset.triangles!==String(renderer.info.render.triangles)) board.dataset.triangles=String(renderer.info.render.triangles)
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.textAlign='center'
    ctx.font='bold 12px system-ui'
    const project=(a:number,b:number,c:number)=>{
      point.set(a,b,c).project(camera)
      point.x=(point.x+1)*w/2
      point.y=(1-point.y)*h/2
      return point.z<1 && point.z>-1 && point.x>22 && point.x<w-22 && point.y>44 && point.y<h-14
    }
    function tag(label:string,color:string) {
      ctx.fillStyle='#071624d9'
      const half=ctx.measureText(label).width/2+8
      if (Math.abs(point.x-w/2)<half+0.13*h && point.y>h*0.39 && point.y<h*0.79) return
      if (point.x>w-200-half && point.y>h-185) return
      if (point.y<85 && (point.x<262+half || point.x>w-215-half)) return
      if (point.x<half || point.x>w-half) return
      ctx.beginPath()
      if (ctx.roundRect) ctx.roundRect(point.x-half,point.y-14,half*2,20,6)
      else ctx.rect(point.x-half,point.y-14,half*2,20)
      ctx.fill()
      ctx.fillStyle=color
      ctx.fillText(label,point.x,point.y)
    }
    if (room?.role==='extract'||room?.role==='fast'||r.zone==='pangkalan') {
      if(!r.channel && project(0,10,-80)) tag(t('result.extract'),'#8fffc1')
    }
    for(const d of room?.doors??[]) {
      const p=doorPad(d.dir)
      const dest=roomAt(r.chart!,d.to)
      if(!dest || !project(p.x,23,p.y)) continue
      const home=dest.role==='extract'||dest.role==='fast'||dest.role==='start'
      tag(home?t('result.extract'):t(dest.zone==='tambang'?'zone.mine':dest.zone==='reruntuhan'?'zone.ruins':dest.zone==='sarang'?'zone.nest':'zone.side'),home?'#85ffcb':'#ffe0a1')
    }
    for(const f of foes) {
      const behind=(f.x-r.x)*x+(f.y-r.y)*z
      if (behind<28 && project(f.x,f.kind==='boss'?49:f.id===HUNTER?38:28,f.y)) {
        ctx.fillStyle='#160f1c'
        ctx.fillRect(point.x-17,point.y,34,5)
        ctx.fillStyle=f.wind?'#ffd34d':'#ff6661'
        ctx.fillRect(point.x-16,point.y+1,32*Math.min(1,f.hp/(f.maxHp??f.hp)),3)
        if (f.wind) ctx.fillText('!',point.x,point.y-3)
      } else if (f.wind||f.id===HUNTER||Math.hypot(f.x-r.x,f.y-r.y)<65) {
        const dx=f.x-r.x,dy=f.y-r.y
        const direction=Math.atan2(dx*x+dy*z,dx*z-dy*x)
        ctx.save()
        ctx.translate(w/2+Math.cos(direction)*h*0.26,h*0.59+Math.sin(direction)*h*0.23)
        ctx.rotate(direction)
        ctx.fillStyle=f.wind?'#ff3c24':'#ffae5a'
        ctx.beginPath()
        ctx.moveTo(10,0);ctx.lineTo(-5,8);ctx.lineTo(-5,-8);ctx.fill()
        ctx.restore()
      }
    }
    if(r.hurt || r.hp<HP_MAX*0.35) {
      const edge=ctx.createRadialGradient(w/2,h/2,h*0.25,w/2,h/2,Math.hypot(w,h)*0.53)
      edge.addColorStop(0,'transparent')
      const beat=time%0.84
      const pulse=reduced.matches?0:Math.max(0,1-beat*7,0.66-Math.abs(beat-0.16)*7)
      edge.addColorStop(1,r.hurt?'#e11919a8':'rgba(169,13,27,'+(0.34+pulse*0.19)+')')
      ctx.fillStyle=edge
      ctx.fillRect(0,0,w,h)
    }
    const line=r.floats.at(-1)
    if (line && line.life>0.18) {
      ctx.fillStyle=line.dim?'#bdd6dc':'#ffefc8'
      ctx.shadowColor='#04131a'
      ctx.shadowBlur=4
      ctx.fillText(line.text,w*0.5,h*0.405,Math.min(w*0.48,330))
    }
    ctx.restore()
    return true
  }
}
