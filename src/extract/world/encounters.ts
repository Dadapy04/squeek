import { pickup } from './loot.ts'
import { Batch } from './batch.ts'
import { bossPattern } from '../depths.ts'
import { roomAt } from '../dungeon.ts'
import {
  EXTRACT_TIME, EXTRACT_ZONE, BLAST_RADIUS, HUNTER, STAIRS, runCrates, slowZones, stairsOpen, type Run, type Foe,
} from '../sim.ts'

const gold=0xffc45b, flame=0xff5133, mint=0x67ffbd, iron=0x39445a, wood=0x8b4930

function circle(b:Batch,x:number,z:number,r:number,color:number) {
  b.at(x,z)
  b.add('pool',color,0,0.29,0,r*2,1,r*2)
  b.add('loop',color,0,0.35,0,r*2,1,r*2)
}

export function attackZone(b:Batch,f:Foe,angle:number) {
  for(const m of f.marks??[]) circle(b,m.x,m.y,f.kind==='bomber'?36:16,flame)
  if (f.bolt) {
    b.at(f.bolt.x,f.bolt.y,angle)
    b.add('fire',gold,0,9,0,7,7,7)
    b.add('halo',flame,0,9,1,29,29,1)
  }
  if ((!f.wind && !f.dash) || f.stun) return
  const pattern=f.kind==='boss' ? bossPattern(String(f.breed),f.pattern,f.phase??0).kind : f.kind
  if (f.hidden && f.lurk) { circle(b,f.lurk.x,f.lurk.y,26,flame);return }
  if (f.id===HUNTER || f.kind==='crab') {
    const a=f.id===HUNTER?Math.acos(0.4):0.7, radius=f.id===HUNTER?48:42
    for(let i=-10;i<=10;i++) {
      b.at(f.x,f.y,Math.PI/2-f.aim+i*a/10)
      b.add('block',flame,0,0.6,radius,5,0.8,1.4)
      if(Math.abs(i)===10) b.add('block',flame,0,0.6,radius/2,1.4,0.8,radius)
    }
  } else if (/charge|bolt|snare|brute|beetle|spore|web|spitter/.test(pattern)) {
    b.at(f.x,f.y,Math.PI/2-f.aim)
    for (const j of [-1,1]) b.add('block',flame,7*j,0.65,54,1.4,1,108)
  } else circle(b,f.x,f.y,pattern==='ring'?64:f.kind==='boss'?52:40,flame)
}

function chest(b:Batch,x:number,z:number,opened:boolean,rare=false) {
  b.at(x,z)
  b.add('shade',0x030509,0,0.15,0,44,1,38)
  b.add('block',rare?0x5b3072:wood,0,5,0,20,10,14)
  b.add('block',iron,0,0.8,0,21,1.6,15)
  if (opened) {
    b.add('block',iron,0,14,-6,21,10,3)
    b.add('block',0x1b1423,0,10,0,17,0.3,12)
  } else {
    b.add('rod',iron,0,10,0,8,21,14,Math.PI/2)
    for(const i of [-1,1]) b.add('rod',gold,i*7,10,0,8.6,1.7,15,Math.PI/2)
  }
  for(const i of [-1,1]) {
    b.add('block',opened?iron:gold,i*7,5,0,1.6,10,15)
    b.add('block',gold,0,8,i*7,5,5,2)
    b.add('block',iron,0,8,i*8,1.4,2.5,0.4)
  }
  if (!opened) b.add('fire',rare?0xff93eb:gold,0,19,0,5,8,5)
}

export function encounters(b:Batch,r:Run,angle:number,time:number,accent:number) {
  const here=r.chart && roomAt(r.chart,r.roomId)
  if (r.zone==='pangkalan'||here?.role==='extract'||here?.role==='fast') {
    circle(b,EXTRACT_ZONE.x,EXTRACT_ZONE.y,EXTRACT_ZONE.r,mint)
    if(r.channel>0) {
      // Energy closes around the point where the player is banking loot.
      const progress=Math.min(1,r.channel/EXTRACT_TIME)
      const diameter=EXTRACT_ZONE.r*2*(1-progress)
      b.add('loop',0xddfff6,0,0.65,0,diameter,1,diameter)
      b.add('halo',0x69fadc,0,0.6,0,84,84,1,0,-Math.PI/2)
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+time*0.4, height=2+progress*32
        b.add('fire',mint,36*Math.cos(a),height/2,36*Math.sin(a),1.4,height,1.4)
      }
    }
    for(let i=0;i<18;i++) {
      const a=i*Math.PI/9+time*0.21
      b.add('fire',mint,39*Math.cos(a),4+3*Math.sin(i+time*2),39*Math.sin(a),1,9,1)
    }
  }
  if (r.zone==='sarang' && r.depth<7) {
    circle(b,STAIRS.x,STAIRS.y,STAIRS.r,stairsOpen(r)?gold:iron)
    for(let i=0;i<5;i++) b.add('block',iron,0,i*2,12-i*6,28,2,6)
  }
  if (r.soul?.phase==='live' && r.soul.zone===r.zone) {
    b.at(r.soul.x,r.soul.y,angle)
    b.add('rod',iron,0,5,0,14,10,14)
    b.add('rod',gold,0,10,0,15,1,15)
    b.add('fire',0x91fff5,0,21+Math.sin(time*3),0,9,17,9,0,0,time)
    b.add('halo',0x47efeb,0,20,1,50,50,1)
  }
  for(const s of slowZones(r)) circle(b,s.x,s.y,s.r,0xbc91f5)
  for(const c of runCrates(r)) if (c.zone===r.zone && !(c.id.startsWith('boss-chest')&&r.bossVanish!>0.12))
    chest(b,c.x,c.y,r.opened.includes(c.id),/boss|relic/.test(c.id))
  for (const v of r.chart?.veins??[]) if (v.room===r.roomId && v.hp>0) {
    b.at(v.x,v.y)
    b.add('stone',iron,0,4,0,20,13,16)
    for(let i=-1;i<=1;i++) b.add('gem',v.big?gold:accent,i*4,10,0,5,12,5,-i*0.3)
  }
  for(const p of r.chart?.props??[]) {
    if (p.room!==r.roomId) continue
    b.at(p.x,p.y)
    if (p.state==='spent') {
      if (p.kind==='barrel') b.add('shade',0x080204,0,0.16,0,79,1,76)
      continue
    }
    switch(p.kind) {
      case 'root':
        for(let i=0;i<5;i++) {
          const a=i*1.25
          b.link(0x6c4932,0,0,0,18*Math.sin(a),5,18*Math.cos(a),4)
          b.add('gem',0x7ea447,13*Math.sin(a),5,13*Math.cos(a),5,10,4,a)
        }
        break
      case 'web': case 'cocoon':
        for(let i=0;i<5;i++) b.add('block',0xacd1da,0,0.62,0,1,0.35,34,0,0,i*0.63)
        for(const d of [10,21,31]) b.add('loop',0xbfd1e7,0,0.63,0,d,1,d)
        if (p.kind==='cocoon') {
          b.add('oval',0x77779e,0,8,0,14,22,14)
          for(let i=0;i<4;i++) b.add('rod',0xcedbe5,0,4+i*3,0,14,1.5,14,i%2?0.17:-0.24)
        }
        break
      case 'crate':
        b.add('pack',wood,0,7,0,16,14,15)
        for(const j of [-1,1]) {
          b.add('block',0xd49b62,0,7,j*7.5,18,2,2,j*0.72)
          b.add('block',iron,0,7+j*6,0,17,2,16)
        }
        break
      case 'chest': chest(b,p.x,p.y,p.state==='open',p.lock==='key');break
      case 'barrel':
        if (p.fuse) circle(b,p.x,p.y,BLAST_RADIUS,flame)
        b.add('shade',0x180204,0,0.18,0,32,1,28)
        b.add('rod',0xb93622,0,8,0,14,16,14)
        for(let i=0;i<8;i++) b.add('rod',0x651811,7*Math.sin(i*0.785),8,7*Math.cos(i*0.785),0.6,14,0.6)
        b.at(p.x,p.y,angle)
        b.add('block',0xffdb83,0,8,7,6,6,0.8,0.785)
        for(const j of [-1,1]) b.add('block',0x511616,0,8,7.6,5,1,0.5,j*0.785)
        b.add('rod',0x311b17,1,18,0,1.4,5,1.4,-0.5)
        for(const y of [3,13]) {
          b.add('rod',iron,0,y,0,14,2,14)
          b.add('rod',gold,0,y+1,0,14.2,0.42,14.2)
        }
        b.add('fire',p.fuse?flame:gold,2,20,0,3,5,3)
        if (p.fuse) {
          const pulse=35+Math.sin(time*26)*12
          b.add('halo',flame,2,20,0,pulse,pulse,1)
          for(let i=0;i<5;i++) b.add('fire',gold,2+4*Math.cos(time*13+i),21+(time*16+i*2)%8,0,1,3,1,i)
        }
        break
      case 'vendor':
        b.add('pack',wood,0,6,0,23,12,13)
        for (const j of [-1,1]) b.add('rod',gold,j*10,14,0,1.3,26,1.3)
        for(let i=-2;i<=2;i++) b.add('block',i%2?0xb33530:0xffd798,i*5.5,26,0,5.5,3,19,0,0.12)
        b.add('fire',gold,0,17,0,7,8,3)
        break
      case 'shrine':
        b.add('rod',iron,0,5,0,16,9,16)
        b.add('rod',gold,0,10,0,18,2,18)
        b.at(p.x,p.y,angle)
        for(const a of [0,Math.PI/2]) b.add('block',mint,0,18,0,4,12,3,a)
        b.add('halo',mint,0,18,0,34,34,1)
        break
      case 'lever':
        b.add('block',iron,0,5,0,13,10,12)
        b.add('rod',gold,0,14,0,2,13,2,0.45)
        b.add('fire',gold,-3,21,0,8,8,8)
        break
      case 'crack': case 'debris':
        if (p.state==='open') { b.add('loop',mint,0,0.5,0,24,1,24); break }
        if (p.kind==='debris') circle(b,p.x,p.y,18,flame)
        for(let i=-1;i<=1;i++) b.add('stone',iron,i*8,3,0,10,16,13,i*0.22)
        if (p.kind==='crack') b.add('fire',gold,0,8,0,4,14,4,0.2)
        break
      case 'cart':
        b.add('pack',iron,0,10,0,24,12,16)
        b.add('block',flame,0,14,0,25,2,17)
        for(const j of [-1,1]) for(const k of [-1,1]) b.add('rod',wood,j*8,4,k*8,8,2,8,0,Math.PI/2)
        break
      case 'vent':
        circle(b,p.x,p.y,30,p.fuse?flame:iron)
        for(let i=-2;i<=2;i++) {
          b.add('block',iron,4*i,1,0,2,1,17)
          if(p.fuse) b.add('fire',gold,4*i,4,0,3,p.fuse<0.45?44:7,4)
        }
        break
      case 'pod':
        if (!p.tickAt && (p.fuse??1)<0.9) circle(b,p.x,p.y,44,flame)
        b.add('oval',p.tickAt?iron:0xde722a,0,8,0,19,17,19)
        b.add('fire',gold,0,14,0,8,11,8)
        break
      case 'cloud':
        circle(b,p.x,p.y,22,0x91c12c)
        b.at(p.x,p.y,angle)
        for(let i=0;i<5;i++) b.add('halo',0xc4eb39,11*Math.cos(i*4),9+4*Math.sin(time*3+i),0,30,24,1)
        break
      case 'puddle': case 'lava':
        circle(b,p.x,p.y,18,p.kind==='lava'?flame:0x7ed87d)
        for(let i=0;i<5;i++) b.add('fire',p.kind==='lava'?gold:mint,11*Math.sin(i*3),1+(time*6+i)%4,10*Math.cos(i*4),2,3,2)
        break
      case 'thorn':
        circle(b,p.x,p.y,18,flame)
        for(let i=-1;i<=1;i++) b.add('point',0xffac96,i*6,5,0,5,10,5)
        break
      default: { const exhaustive:never=p.kind; return exhaustive }
    }
  }
  for(const drop of r.drops) {
    if (drop.room && drop.room !== r.roomId) continue
    if (!drop.claimedBy) pickup(b,drop,angle,r.age,time)
  }
  for (const bit of r.bits??[]) {
    b.at(bit.x,bit.y)
    b.add('fire',gold,0,bit.life*25,0,2,3,2)
  }
}
