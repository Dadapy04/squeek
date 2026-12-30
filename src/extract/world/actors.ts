import { Batch } from './batch.ts'
import { HUNTER, SWING_TOTAL, syncCentipede, type Foe, type Run } from '../sim.ts'
import { cut, foot, thrust } from './motion.ts'

const iron=0x414d66, trim=0xffc457, hide=0x74412b, scarf=0xcc2e28, steel=0xc8dfed
const pi=Math.PI
type KnightPose = Pick<Run, 'age'|'stepping'|'gait'|'hurt'|'swing'|'spear'|'sword'|'blade'|'shield'|'blocking'|'dodge'|'x'|'y'|'soul'|'backhand'|'guardImpact'>
export function knight(b:Batch,r:KnightPose,yaw:number,reduce:boolean, phase=0, stride=0, guard=0, side=0, forward=1) {
  const t = reduce ? 0 : r.age
  const pace = Math.cos(phase)*stride
  const clash=(r.guardImpact??0)/0.22
  const brace=reduce?0:Math.sin(pi*clash)*clash
  const sway=reduce?0:Math.sin(phase)*stride*0.68
  const blink=reduce?1:1-0.91*Math.max(0,1-Math.abs(t%3.73-3.51)/0.082)
  const elapsed = SWING_TOTAL-r.swing
  const pose = r.spear ? thrust(r.swing) : cut(elapsed,!!r.backhand)
  const dodge = Math.sin(pi*r.dodge/0.26)
  const recoil = reduce ? 0 : Math.sin(pi*r.hurt/0.18)
  const bob = reduce ? 0 : -0.52*stride*Math.cos(2*phase)+Math.sin(t*3)*0.14
    -1.8*dodge-0.86*pose.contact-0.8*guard
  const lean = 0.087*stride*forward-0.14*brace+0.36*dodge+0.09*pose.contact-0.12*recoil
  const twist = pose.turn - 0.115*pace + 0.22*guard
  const weight = pose.shift - 1.6*recoil - 2.2*brace
  const ox=r.x+Math.sin(yaw)*weight+Math.cos(yaw)*sway, oz=r.y+Math.cos(yaw)*weight-Math.sin(yaw)*sway
  const fur = r.hurt > 0 ? 0xff6a52 : 0xd59558
  b.at(r.x,r.y,yaw)
  b.add('shade',0x010309,0,0.26,-1,42,1,30)
  b.add('shade',0x010309,3,0.24,2,24,1,20)
  if (r.soul?.guard || r.soul?.cast) {
    b.add('loop',0x8fffea,0,1,0,38,1,38)
    for(let i=0;i<10;i++) b.add('fire',0x85fffa,Math.cos(i+t*4)*14,2+i*2,Math.sin(i+t*4)*14,2,5,2)
  }
  for (const j of [-1,1]) {
    const step=foot(phase,j,stride)
    const z=step.z*forward-j*(1+pose.contact*3+dodge*3)
    const ankle=2+step.lift
    const knee=2.4+z*0.55+step.lift*0.62+weight*0.5
    const hip=3.5*j
    const toe=hip+step.z*side
    const joint=hip+step.z*side*0.5
    if (!reduce && stride>0.3) {
      const since=(phase/pi+(j===1?0:1))%2
      if(since<0.48) {
        const dust=1-since/0.48
        b.add('halo',0x9d886d,toe,0.34,z,11*dust,12*dust,1,0,-pi/2)
      }
    }
    b.link(iron,hip+sway,9+bob,weight,joint,5.5,knee,4.7)
    b.link(hide,joint,5.5,knee,toe,ankle,z,4.6)
    b.add('metal',iron,joint,5.3,knee,5.1,4.2,5.6)
    b.add('pack',hide,toe,ankle,z+0.7,5.4,3.5,7.4,0,step.pitch)
    b.add('pack',0x211c22,toe,ankle-1.25,z+0.7,5.5,1.3,7.6,0,step.pitch)
  }
  b.at(ox,oz,yaw+twist,bob,1,lean)
  b.add('oval',iron,0,11,0,14,15,10)
  b.add('rod',hide,0,9,0,15,2,11)
  b.add('block',trim,0,9,5.3,4,3,1)
  // The eyes track the target ahead of the shoulders.
  b.at(ox,oz,yaw+twist*0.49,bob*0.7,1,lean*0.66)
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
    const ear=reduce?0:0.35*Math.sin(t*4.1+j)+0.46*pace*j
    b.add('oval',fur,8.6*j,27.6+ear,0,9.4,9.8,5.4)
    b.add('oval',0xf0816d,8*j,27+ear,1.6,6.5,6.5,2.2)
    b.add('oval',0x190f13,4.8*j,22.5,6.8,2.2,3.5*blink,2)
    b.add('fire',0xffffff,4.9*j,23,7.8,0.9,blink,0.8)
  }
  b.at(ox,oz,yaw+twist,bob,1,lean)
  for (const j of [-1,1]) {
    b.add('metal',steel,7*j,14,0,7,6,8)
    b.add('rod',trim,7*j,13,0,7.5,1,8)
  }
  // Split trailing scarf, riveted explorer pack and bedroll.
  b.add('rod',scarf,0,16.3,0,17,4,15)
  for(const j of [-1,1]) {
    const a=0.28+0.27*stride+0.18*pose.contact+j*0.1*twist+0.08*pace+Math.sin(t*4+j)*0.048
    b.add(j<0?'leftHem':'rightHem',0xffffff,0,15.7,-5,1,0.77,1,j*0.07,a)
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
  b.add('rod',0x526361,0,17,-8,4,14,4,pi/2)
  for (const j of [-1,1]) {
    b.add('pack',hide,6.4*j,10.6,-8,3.3,6,5)
    b.add('block',trim,6.4*j,11.4,-10.7,2.9,0.62,0.4)
    for(let i=0;i<5;i++) b.add('block',0xd9a66b,j*5.7,12+i*0.86,-12.1,0.24,0.44,0.28)
  }
  b.add('rod',trim,6.3,10,-11,3,4,3,pace*0.18)
  b.add('fire',0xffd686,6.3,10,-12,2,3,2)
  b.add('halo',0xffac39,6.3,10,-13,10,10,1,0,0,pi)
  for(const j of [-1,1]) b.add('rod',hide,j*4,17,-8,4.4,1,4.4,pi/2)
  // Keep the hand on the grip. Resolve elbows in actor space independently of chest yaw.
  const carry=pace*(1-pose.engaged)
  const handY=pose.gripY+bob
  const handZ=pose.gripZ-2.3*carry
  const offX=9-7*guard, offZ=4+8*guard+2.6*carry-3.2*brace
  b.at(ox,oz,yaw)
  for (const j of [-1,1]) {
    const x=j<0?pose.gripX:offX, y=j<0?handY:10+bob+2*guard, z=j<0?handZ:offZ
    const sx=7*j*Math.cos(twist), sz=14*lean-7*j*Math.sin(twist)
    const ex=(sx+x)/2+2*j, ey=(14+bob+y)/2-2.4, ez=(sz+z)/2-2
    b.link(iron,sx,14+bob,sz,ex,ey,ez,4.7)
    b.link(hide,ex,ey,ez,x,y,z,4.1)
    b.add('oval',hide,x,y,z,5,5,5)
  }
  if (r.shield) {
    for (const [c,size,offset] of [[trim,15,0],[iron,13,1],[trim,6,2]]) {
      b.add('rod',c,offX,11+bob+2*guard,offZ+1+offset,size,2,size,0,pi/2,0.55*(1-guard))
    }
  }
  if (clash>0) {
    b.add('halo',r.shield?0x72eeff:0xff733d,offX,12,offZ+2,32*clash,32*clash,1,0,0,pi)
    if(!reduce) for(let i=0;i<10;i++){
      const a=i*2.4, d=4+(1-clash)*(10+i)
      b.add('fire',i%2?trim:steel,offX+Math.cos(a)*d,12+Math.sin(a)*d,offZ+3,1,6*clash,1,a-pi/2)
    }
  }
  if (!(r.sword || r.blade || r.spear)) return
  const wx=ox+pose.gripX*Math.cos(yaw)+handZ*Math.sin(yaw)
  const wz=oz-pose.gripX*Math.sin(yaw)+handZ*Math.cos(yaw)
  b.at(wx,wz,yaw+pose.angle,handY,1,pose.pitch+carry*0.11)
  const tip=r.spear?22*pose.contact:0
  b.add('rod',hide,0,0,tip,r.spear?1.8:2,r.spear?53:11,2,0,pi/2)
  if (!r.spear) {
    b.add('pack',trim,0,0,5,10,2.2,2)
    b.add('metal',trim,0,0,-5,3,3,3)
    b.add('gem',r.blade?trim:steel,0,0,15,4,1.6,24)
    b.add('gem',steel,0,0,21,3.4,1.3,15)
    b.add('fire',0xd9f6ff,0,0.76,15,0.44,0.4,19)
  } else b.add('gem',steel,0,0,tip+29,4,2,13)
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
  const impact=reduce?0:Math.sin(pi*Math.min(0.92,(f.flash??0)/0.14))
  const brace=reduce?0:Math.min(1,f.wind*6)
  const y=(wing?15+Math.sin(t*5)*3:Math.abs(Math.sin(t*7))*1.4)+1.5*impact
  b.at(f.x,f.y,yaw,y,scale,f.stun?0.46:-0.25*brace-0.28*impact)
  if (impact>0) for(let i=0;i<7;i++){
    const a=i*2.4, dist=4+17*(1-f.flash/0.14)
    b.add('fire',i%2?0xffe79a:0xff8b42,dist*Math.cos(a),12+dist*Math.sin(a),10,1.2,6*impact,1,a-pi/2)
  }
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
