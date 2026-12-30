import type { Batch } from './batch.ts'
import type { Drop } from '../sim.ts'

const ore:Record<string,number> = {
  copper:0xf4844f, silver:0xe9f6ff, gold:0xffca48, spore:0x96ee77, gem:0xaa7cff, abyss:0xfe4088,
}
const brass=0xffbe59, steel=0xc6dce7, grip=0x5c3023, dark=0x283546

/** Keep the shape independent from the price. The halo conveys value. */
export function pickup(b:Batch, drop:Drop, yaw:number, age:number, time:number) {
  const value=drop.unit?.coins??drop.spear?.coins??drop.blade?.coins??0
  const aura=value>=36?0xff89fa:value>=18?brass:0x67ffbd
  const k=drop.hover && drop.born!=null?Math.max(0,Math.min(1,(age-drop.born)/drop.hover)):1
  const x=drop.x+((drop.fromX??drop.x)-drop.x)*(1-k)
  const z=drop.y+((drop.fromY??drop.y)-drop.y)*(1-k)
  const h=10+Math.sin(time*3+x*0.2)*0.74+52*k*(1-k)
  b.at(x,z,yaw)
  b.add('shade',0x000920,0,0.1,0,23,1,13)
  b.add('loop',aura,0,0.41,0,15,1,15)
  b.add('halo',aura,0,h,-3,23,28,1)
  b.at(x,z,yaw+Math.sin(time*1.8+x)*0.42,h,1,0.22)
  switch(drop.kind) {
    case 'scrap':
      for(const j of [-1,1]) {
        b.add('pack',j>0?0x93522d:steel,0,2*j,0,13,3,5,j*0.36)
        b.add('metal',dark,3*j,3*j,2.5,2,2,1)
      }
      break
    case 'ore':
      b.add('stone',dark,0,-1,0,14,11,10,0.3)
      for(let i=-1;i<=1;i++) b.add('gem',ore[drop.ore??'']??0xe89a5c,i*3,2-i*i,3,5,10-i*i*2,5,-i*0.56)
      break
    case 'relic':
      b.add('rod',brass,0,-5,0,11,2,8)
      b.add('oval',brass,0,0,0,10,12,8)
      b.add('gem',0x631792,0,0,3,7,8,3)
      b.add('fire',0xf5aeff,0,1,4.7,3,4,2)
      for(const j of [-1,1]) b.add('point',brass,j*4,5,0,3,7,3,-j*0.34)
      break
    case 'shard':
      b.add('gem',0x18d2f4,0,0,0,9,17,7,-0.32)
      b.add('fire',0xbbffff,1,2,2,2,10,2,-0.32)
      break
    case 'sword': case 'bilah':
      b.add('rod',grip,-4,-5,0,2,6,2,-0.59)
      b.add('block',brass,-2.3,-2.5,0,10,2,2,-0.59)
      b.add('gem',drop.kind==='bilah'?brass:steel,1.5,3,0,4.5,16,2,-0.59)
      b.add('fire',0xf1fcff,2,4,1,1,11,1,-0.59)
      break
    case 'tombak':
      b.add('rod',grip,-1,-1,0,1.6,20,1.6,-0.86)
      b.add('rod',brass,4,3.3,0,2.8,2,2.8,-0.86)
      b.add('gem',steel,7,6,0,4,9,3,-0.86)
      break
    case 'tonic':
      b.add('oval',0x1c7c8f,0,-1.5,0,10,10,10)
      b.add('rod',0x7eeffa,0,3,0,4,5,4)
      b.add('rod',brass,0,6,0,5,2,5)
      b.add('fire',0xa0ffff,2,0,4,2,4,1)
      break
    case 'p3k': case 'bandage':
      if(drop.kind==='p3k') b.add('pack',0xb42535,0,0,0,14,11,7)
      else b.add('rod',0xffe7bd,0,0,0,9,12,9,0.12)
      for(const j of [0,1]) b.add('block',drop.kind==='p3k'?0xffffff:0xc82025,0,0,4.6,2,7,1,j*Math.PI/2)
      break
    default: { const exhaustive:never=drop.kind; return exhaustive }
  }
}
