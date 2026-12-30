import { Batch } from './batch.ts'
import { bossPattern } from '../depths.ts'
import { roomAt } from '../dungeon.ts'
import {
  EXTRACT_ZONE, BLAST_RADIUS, HUNTER, STAIRS, runCrates, slowZones, stairsOpen, type Run, type Foe,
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
    if (p.room!==r.roomId || p.state==='spent') continue
    b.at(p.x,p.y)
    switch(p.kind) {
      case 'root': case 'web': case 'cocoon': break
      case 'chest': case 'crate': chest(b,p.x,p.y,p.state==='open',p.lock==='key');break
      case 'barrel':
        if (p.fuse) circle(b,p.x,p.y,BLAST_RADIUS,flame)
        b.add('rod',0xb93622,0,8,0,13,16,13)
        for(const y of [3,13]) {
          b.add('rod',iron,0,y,0,14,2,14)
          b.add('rod',gold,0,y+1,0,14.2,0.42,14.2)
        }
        b.add('fire',p.fuse?flame:gold,0,17,0,4,5,4)
        break
      case 'lever': case 'shrine': case 'vendor':
        b.add('block',iron,0,5,0,13,10,12)
        b.add('rod',gold,0,14,0,2,13,2,0.45)
        b.add('fire',p.kind==='vendor'?gold:mint,-3,21,0,8,8,8)
        break
      case 'crack': case 'debris':
        for(let i=-1;i<=1;i++) b.add('stone',iron,i*8,3,0,10,16,13,i*0.22)
        if (p.kind==='crack') b.add('fire',gold,0,8,0,4,14,4,0.2)
        break
      case 'cart': b.add('block',iron,0,7,0,24,12,16);b.add('block',flame,0,12,0,25,2,17);break
      default:
        circle(b,p.x,p.y,16,flame)
        for(let i=-1;i<=1;i++) b.add('point',flame,i*6,4,0,4,8,4)
    }
  }
  for(const drop of r.drops) {
    if (drop.room && drop.room !== r.roomId) continue
    const value=drop.unit?.coins??drop.spear?.coins??drop.blade?.coins??0
    const color=value>=36?0xff89fa:value>=18?gold:mint
    b.at(drop.x,drop.y,angle)
    b.add('fire',color,0,9+Math.sin(time*3),0,8,11,8,0,0,time*2)
    b.add('halo',color,0,12,0,29,41,1)
    b.add('loop',color,0,0.42,0,12,1,12)
  }
  for (const boom of r.booms??[]) {
    b.at(boom.x,boom.y,angle)
    b.add('halo',flame,0,12,0,110,110,1)
    b.add('fire',gold,0,7,0,48,48,48)
  }
  for (const bit of r.bits??[]) {
    b.at(bit.x,bit.y)
    b.add('fire',gold,0,bit.life*25,0,2,3,2)
  }
}
