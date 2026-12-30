import { SOUL_RADIUS, SOUL_CAST, SOUL_BURST_AT, BLAST_RADIUS, type Run } from '../sim.ts'
import type { Batch } from './batch.ts'

/** Parametric VFX, with no per-particle timers or allocation. */
function shockwave(b:Batch,x:number,z:number,yaw:number,t:number,soul:boolean,lite:boolean,still:boolean) {
  const color=soul?0x43ffe8:0xff7231
  const core=soul?0xb8faff:0xffd376
  const r=soul?SOUL_RADIUS:BLAST_RADIUS
  const spread=1-(1-t)**4
  const fall=1-t
  b.at(x,z,yaw)
  if (t<0.55) b.add('loop',core,0,0.72,0,2*r,1,2*r)
  if (!still) b.add('loop',color,0,0.87,0,r*2*spread,1,r*2*spread)
  b.add('halo',color,0,5,0,r*1.9*fall,100*fall,1)
  b.add('halo',core,0,0.59,0,2*r*fall,2*r*fall,1,0,-Math.PI/2)
  if(still) return
  const count=lite?12:soul?42:25
  for(let i=0;i<count;i++) {
    const a=i*2.4, d=r*spread*(0.28+0.72*((i*13)%19)/19)
    const h=1+4*t*fall*(6+(i*13)%27)
    b.add('fire',i%3?color:core,d*Math.cos(a),h,d*Math.sin(a),
      fall*3.1,fall*(7+i%5),fall*3.1,-1.4*Math.cos(a),1.4*Math.sin(a))
  }
  for(let i=0;i<6;i++){
    const a=i*1.047, d=spread*19
    b.add('halo',i%2?color:core,d*Math.cos(a),8+t*18,d*Math.sin(a),35*fall,(30+i*9)*fall,1)
  }
}

export function blasts(b:Batch,r:Run,yaw:number,lite:boolean,still:boolean) {
  const s=r.soul
  if(s && s.cast>SOUL_BURST_AT) {
    const k=(SOUL_CAST-s.cast)/(SOUL_CAST-SOUL_BURST_AT)
    b.at(r.x,r.y,yaw)
    b.add('loop',0x89ffec,0,0.52,0,2*SOUL_RADIUS,1,2*SOUL_RADIUS)
    const radius=21+(1-k)*45
    b.add('loop',0x50fdec,0,0.7,0,radius*2,1,radius*2)
    b.add('halo',0x49efef,0,25,0,64,78,1)
    for(let i=0;i<(lite?6:14);i++){
      const a=i*2.4+(still?0:k*4)
      b.add('fire',0x9effec,radius*Math.sin(a),3+24*((i*3%7)/7)*k,radius*Math.cos(a),1.6,12,1.6)
    }
  }
  if(s?.center && s.embers>0 && s.center.room===r.roomId)
    shockwave(b,s.center.x,s.center.y,yaw,1-s.embers/0.8,true,lite,still)
  for(const boom of r.booms??[]) if (!boom.room || boom.room===r.roomId)
    shockwave(b,boom.x,boom.y,yaw,1-boom.life/0.5,false,lite,still)
}
