import { Batch } from './batch.ts'
import { HUNTER, SWING_TOTAL, syncCentipede, type Foe, type Run } from '../sim.ts'
import { SPEAR_TOTAL } from '../spear.ts'

const iron=0x374359, trim=0xffc457, hide=0x663829, scarf=0xcc2e28, steel=0xc8dfed
const pi=Math.PI
type KnightPose = Pick<Run, 'age'|'stepping'|'gait'|'hurt'|'swing'|'spear'|'sword'|'blade'|'shield'|'blocking'|'dodge'|'x'|'y'|'soul'>
export function knight(b:Batch,r:KnightPose,yaw:number,reduce:boolean) {
  const t = reduce ? 0 : r.age
  const pace = r.stepping ? Math.sin(r.gait*1.23) : 0
  const bob = reduce ? 0 : Math.abs(pace)*0.54+Math.sin(t*3)*0.14
  const fur = r.hurt > 0 ? 0xff6a52 : 0xe6963b
  const progress = r.swing > 0 ? 1-r.swing/(r.spear?SPEAR_TOTAL:SWING_TOTAL) : 0
  const swing = Math.sin(progress*pi)
  b.at(r.x,r.y,yaw)
  b.add('shade',0x010309,0,0.26,-1,42,1,30)
  b.add('shade',0x010309,3,0.24,2,24,1,20)
  if (r.soul?.guard || r.soul?.cast) {
    b.add('loop',0x8fffea,0,1,0,38,1,38)
    for(let i=0;i<10;i++) b.add('fire',0x85fffa,Math.cos(i+t*4)*14,2+i*2,Math.sin(i+t*4)*14,2,5,2)
  }
  b.at(r.x,r.y,yaw,bob,1,r.dodge>0?0.44:r.stepping?0.1:0)
  b.add('oval',iron,0,11,0,14,15,10)
  b.add('rod',hide,0,9,0,15,2,11)
  b.add('block',trim,0,9,5.3,4,3,1)
  b.add('oval',fur,0,22,0,18,15,16)
  b.add('oval',0xffe3aa,0,19.7,6,12,7,8)
  b.add('oval',0x3c242a,0,21.2,10,3,2,2)
  b.add('metal',iron,0,25.1,-1.1,19,12,17)
  for(let i=0;i<12;i++) {
    const angle=i*pi/6
    b.add('oval',trim,9.3*Math.sin(angle),25.5,-1+8.3*Math.cos(angle),0.86,0.86,0.86)
  }
  b.add('rod',trim,0,31,-1,5,1.2,5)
  b.add('fire',0xffe9ac,0,32,-1,3,2.7,3)
  b.add('metal',trim,0,31.4,-1,4,2.1,4)
  b.add('rod',trim,0,24.7,-0.8,20,1.3,18)
  b.add('metal',trim,0,26.2,-1,2,10.1,17.9)
  b.add('rod',hide,0,27,7,6,3,6,0,pi/2)
  b.add('fire',0xfff7cd,0,27,9,5,5,4)
  for (const j of [-1,1]) {
    b.add('oval',fur,8.6*j,27,0,9.4,9.4,5.4)
    b.add('oval',0xf0816d,8*j,27,1.6,6.5,6.5,2.2)
    b.add('oval',0x190f13,4.8*j,22.5,6.8,2.2,3.5,2)
    b.add('fire',0xffffff,4.9*j,23,7.8,0.9,1,0.8)
    b.add('metal',steel,7*j,14,0,7,6,8)
    b.add('rod',trim,7*j,13,0,7.5,1,8)
    b.add('oval',hide,j*8,10,-pace*j*2.4+2,5,7,5)
    b.add('rod',iron,3.7*j,5,pace*j*2,5,7,5,0,pace*j*0.6)
    b.add('oval',hide,3.7*j,2+Math.max(0,pace*j)*2,1+pace*j*4,6,5,8)
  }
  // Split trailing scarf, riveted explorer pack and bedroll.
  b.add('rod',scarf,0,16.3,0,17,4,15)
  for(const j of [-1,1]) {
    // Tapered cape segments share a hem, with small gait-driven offsets.
    let y=15, z=-5
    for (let i=0;i<4;i++) {
      const a=0.23+i*0.15 + (reduce?0:(0.1*pace+0.06*Math.sin(4*t+i))*i/3)
      const cy=Math.cos(a)*1.78, cz=Math.sin(a)*1.78
      const width=6.5+i*0.93
      b.add('block',i%2?0xb22c2a:0xa32224,j*width*0.535,y-cy,z-cz,width,4.15,0.9,0,a)
      b.add('block',trim,j*width,y-cy,z-cz,0.4,4,1,0,a)
      y-=2*cy
      z-=2*cz
      if (i===3) b.add('block',trim,j*width*0.535,y,z,width,0.54,1,0,a)
    }
  }
  b.add('pack',hide,0,12,-8,12.8,10,7)
  b.add('pack',0x9a5632,0,14,-11,13,5,2)
  b.add('pack',0x324848,0,9.5,-11,7,3,3)
  b.add('block',trim,0,12.5,-12,2,2,1)
  for (const j of [-1,1]) {
    b.add('block',0x4e2b25,j*4,12,-12,1.4,9,1)
    b.add('block',trim,j*4,12,-12.5,1.8,1.6,0.55)
    b.add('block',hide,j*4,12,-12.9,1,0.8,0.35)
  }
  b.add('rod',0x368481,0,17,-8,4,14,4,pi/2)
  b.add('rod',trim,6.3,10,-11,3,4,3,pace*0.18)
  b.add('fire',0xffd686,6.3,10,-12,2,3,2)
  b.add('halo',0xffac39,6.3,10,-13,10,10,1,0,0,pi)
  for(const j of [-1,1]) b.add('rod',hide,j*4,17,-8,4.4,1,4.4,pi/2)
  if (r.shield) {
    const x=r.blocking?1:10, z=r.blocking?11:4
    for (const [c,size,offset] of [[trim,15,0],[iron,13,1],[trim,6,2]]) {
      b.add('rod',c,x,11,z+offset,size,2,size,0,pi/2,r.blocking?0:0.55)
    }
  }
  if (!(r.sword || r.blade || r.spear)) return
  // Pivot at the paw. The thrust and slash have different travel.
  const arm = yaw + (r.spear?-0.1:r.swing?progress*3.8-1.9:-0.82)
  b.at(r.x-11*Math.cos(yaw)+3*Math.sin(yaw),r.y+11*Math.sin(yaw)+3*Math.cos(yaw),arm,10+bob,1,
    r.spear?-0.24+swing*0.23:-0.88+swing*1.0)
  const tip = r.spear?15*swing:0
  b.add('rod',hide,0,0,tip,r.spear?1.8:2,r.spear?43:11,2,0,pi/2)
  if (!r.spear) b.add('block',trim,0,0,5,9,2,2)
  b.add('gem',r.blade?0xffdd69:steel,0,0,tip+(r.spear?25:14),4,2,r.spear?11:21)
  b.add('fire',0xb4fcff,0,0.8,tip+(r.spear?25:14),1,1,r.spear?10:18)
  if (swing>0.65 && !r.spear) for(let i=0;i<10;i++) {
    const a=-i*0.1
    b.add('fire',i<3?0xfff7ce:0x7eeaff,Math.sin(a)*25,0,Math.cos(a)*25,4,1.6-i*0.14,1,0,0,a)
  }
}

export function monster(b:Batch,f:Foe,r:Run,accent:number,reduce:boolean,occluding=false) {
  const boss=f.kind==='boss', hunter=f.id===HUNTER
  const kind=String(f.breed||f.kind)
  const wing=/moth|spitter|wisp/.test(kind)
  const spider=/web|laba|crab|swarm/.test(kind)
  const t=reduce?0:r.age
  const yaw=pi/2-(f.wind||f.dash?f.aim:Math.atan2(r.y-f.y,r.x-f.x))
  const scale=occluding?0.76:boss?1.85:hunter?1.36:f.elite?1.25:wing?0.78:1
  const red=0xff3624
  const shell=f.flash>0?0xfff4de:hunter?0x841831:boss?accent:wing?0x8953ca:spider?0xae492b:0x53637a
  const bone=0xf2cda0, ink=0x241b30
  b.at(f.x,f.y,yaw,0,scale)
  b.add('shade',0x010308,0,0.15,0,40,1,32)
  if (f.hidden) { b.add('stone',hide,0,0,0,18,8,18); return }
  const y=wing?15+Math.sin(t*5)*3:Math.abs(Math.sin(t*7))*1.4
  b.at(f.x,f.y,yaw,y,scale,f.stun?0.46:f.wind?-0.24:0)
  b.add('stone',ink,0,9,0,18,14,21)
  b.add('stone',shell,0,13,-3,19,13,19)
  for(const j of [-1,1]) {
    b.add('fire',f.stun?0x80eaff:0xff8f42,j*4,11,9,5,2.7,3,-j*0.34)
    b.add('point',bone,j*5,6,10,3,7,3,pi-j*0.22)
    b.add('point',shell,j*7,17,3,5,13,6,-j*0.37,-0.48)
    b.add('metal',shell,j*4.6,14,-3,9,11,18,-j*0.21)
    b.add('halo',red,j*4,11,10,10,9,1)
    if (wing) {
      b.add('oval',accent,j*15,15,0,27,2,16,j*Math.sin(t*21)*0.74)
    } else if (hunter || /brute|crusher|mole|mondok/.test(kind)) {
      b.add('stone',shell,j*11,13,1,10,11,12)
      b.add('stone',iron,j*12,7,6,9,10,9)
      b.add('oval',ink,j*5,3,0,8,8,11)
      b.add('point',bone,j*13,20,1,4,12,4,-j*0.6)
      if (hunter) b.add('fire',red,j*7,16,-6,3,11,5,-j*0.3)
    } else {
      for(let i=-1;i<=1;i++) {
        b.add('rod',ink,j*11,9,i*6,3,10,3,j*1.28)
        b.add('point',shell,j*16,5+Math.sin(t*12+i*2)*1.5,i*8,4,13,4,pi+j*0.3)
      }
      if (spider) b.add('stone',shell,j*10,8,13,8,7,10)
    }
  }
  if (/spora|spore|jelly/.test(kind)) b.add('oval',accent,0,18,0,26,11,26)
  if (/kumbang|beetle/.test(kind)) b.add('point',bone,0,16,10,5,19,5,0,0.52)
  if (/mulut|liang/.test(kind)) for(let i=0;i<12;i++) {
    const a=i*pi/6
    b.add('point',bone,Math.cos(a)*10,11+Math.sin(a)*10,11,3.4,9,4,a+pi/2,0.6)
  }
  if (boss && !occluding && r.depth===1) {
    for (const [i,p] of syncCentipede(f).entries()) {
      if (!i) continue
      b.at(p.x,p.y,yaw)
      b.add('stone',i%2?0x9e442c:0xbe652f,0,11,0,27,23,25)
      b.add('point',bone,0,24,0,6,12,6,0,-0.35)
    }
  }
}
