import { type Run, doorAllowed } from '../sim.ts'
import { roomAt, type Dir } from '../dungeon.ts'
import { Batch } from './batch.ts'

export const palette = [
  [0x52ceff,0x364b69,0x101d38], [0x9afa63,0x365c50,0x0b2929],
  [0xd489ff,0x543f78,0x2a1745], [0xffac38,0x854929,0x431f21],
  [0xff8732,0x525f74,0x111d2e], [0xa6cfff,0x5a6280,0x1b2041],
  [0xff5037,0x763337,0x400e1b],
]
const turns:Record<Dir,number> = { n:Math.PI, e:Math.PI/2, s:0, w:-Math.PI/2 }
const wood = 0x704333, brass = 0xe09a47
/** Clear the near wall when the camera orbits, keeping the walkable edge visible. */
export function cavern(b:Batch,r:Run,camX:number,camZ:number,lite:boolean) {
  const [glow,slate,dark] = palette[r.depth-1]
  const room = r.chart && roomAt(r.chart,r.roomId)
  let seed = r.seed + (room?.gx ?? 0)*357 + (room?.gy ?? 0)*13
  const rand = () => ((seed = Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  b.begin()
  for (const side of ['n','e','s','w'] as const) {
    const rot = turns[side], x = Math.sin(rot), z = Math.cos(rot)
    const half = side==='n'||side==='s'?110:150
    const edge = 260-half
    b.at(edge*x,edge*z,rot)
    const door = room?.doors.find(d=>d.dir===side)
    const behind = camX*x+camZ*z > edge-4
    if (!behind) {
      // Two retaining walls separated by a playable gallery opening.
      const inner=door?29:0
      for (const j of [-1,1]) {
        const span=half+32-inner
        b.add('masonry',0xabb3ca,j*(inner+span/2),42,17,span,104,1)
        const post=j*(half-14)
        b.add('block',wood,post,38,7,8,78,8)
        b.add('block',wood,post-j*12,56,6,6,42,7,0.75*j)
        for(const height of [6,39,68]) b.add('block',brass,post,height,7,9,2,9)
      }
      b.add('block',wood,0,69,7,half*2+18,10,10)
      b.add('block',0x352128,0,62,9,half*2,3,9)
      if (door) {
        b.add('masonry',slate,0,77,17,59,48,1)
        for(let i=1;i<=3;i++) {
          for(const j of [-1,1]) b.add('block',wood,j*26,23,i*21,4,49,4)
          b.add('block',wood,0,46,i*21,58,5,4)
        }
      }
    }
    for (let i=-half+10;i<half;i+=20) {
      const size = 25+rand()*32
      const lean = rand()-0.5
      const tint = rand()<0.52 ? slate : dark
      const gap = door && Math.abs(i)<36
      if (!gap) b.add('block',slate,i,0,1,19.7,5,7,lean*0.1)
      if (behind) continue
      if (!lite && !gap) {
        b.add('shade',0x010410,i,0.13,0,51,1,37)
        // Short stone chips and ore dust around the edge, outside the walking lane.
        for (const j of [-1,1]) {
          const h=1.6+Math.abs(lean)*4
          b.add('stone',tint,i+j*6,h*0.28,-6+lean*16*j,h*2,h,h*1.4,lean,lean)
        }
      }
      if (!lite && !gap) b.add('point',slate,i,69,13,11,39,15,Math.PI+lean)
      if (gap) {
        b.add('block',dark,i,6,65,27,65,5)
        continue
      }
      b.add('stone',tint,i,1,13,32,size*0.52,24,lean,lean)
      b.add('stone',slate,i,1,6,16,15,16,lean)
      if ((i+half-10)%80===0) {
        for (let j=-1;j<=1;j++) {
          const h = j===0?size:size*0.67
          if (r.depth===3 || r.depth===2) {
            b.add('rod',0x546269,i+j*8,h*0.24,7,3,h*0.5,3,-j*0.25)
            b.add('oval',j===0?glow:slate,i+j*11,h*0.5,7,16,9,16,-j*0.1)
          } else {
            b.add('gem',j===0?glow:slate,i+j*8,h*0.37,8,12,h,13,-j*0.29)
          }
        }
        b.add('fire',glow,i,size*0.34,1,6,size*0.47,7)
        b.add('halo',glow,i,0.4,-6,48,54,1,0,-Math.PI/2)
        b.add('halo',glow,i,size*0.5,-3,66,66,1,0,0,Math.PI)
      }
      if (!lite) {
        if (r.depth===1 || r.depth===5) {
          const purple=r.depth===1?0xce93ff:0xffb351
          if (i%40!==0) {
            b.add('gem',purple,i,6,-2,6,17,6,0.33)
            b.add('gem',0x845399,i+5,4,-2,4,11,4,-0.32)
            b.add('halo',purple,i,9,-6,28,28,1,0,0,Math.PI)
          } else {
            b.add('rod',wood,i,7,-2,4,15,4)
            b.add('block',wood,i,11,-2,27,3,3,lean*0.32)
          }
        }
        if (r.depth===2 || r.depth===3) {
          for(let j=-2;j<=2;j++) {
            b.add('gem',j%2?0x499365:0x244939,i+j*2,6,1,4,13+lean*8,3,-j*0.44)
          }
          if (r.depth===2) b.add('rod',0x526633,i,49,7,2,31+lean*18,2,lean/3)
        }
        if (r.depth===6) b.add('rod',0xb3cdeb,i,38,2,0.9,55,0.9,0.8)
        if (r.depth===4) b.add('rod',glow,i,27,5,14,3,14,0,Math.PI/2)
        if (r.depth===7) b.add('point',0xffd69f,i,15,3,9,35,9,lean)
      }
    }
    if (!door) continue
    const open = room && doorAllowed(r,room,door)
    const color = open ? 0xffc576 : 0xff5046
    for (let i=0;i<12;i++) b.add('block',wood,0,-1,3+i*5,52,1.8,4.7)
    for (const j of [-1,1]) {
      b.add('block',brass,j*11,0.6,25,1.7,1,65)
      if (behind) continue
      b.add('block',0xa75b2d,j*30,27,4,8,58,9)
      b.add('block',wood,j*24,43,3,6,29,8,j*0.8)
      for(const y of [5,34,53]) b.add('block',brass,j*30,y,4,9,3,10)
      // Lantern cage and light spill.
      b.add('rod',brass,j*29,37,-4,1,20,1)
      b.add('rod',0x211718,j*29,27,-5,7,10,6)
      for(const y of [22,32]) b.add('rod',brass,j*29,y,-5,8,1.5,8)
      for(const offset of [-2,0,2]) b.add('fire',color,j*29+offset,27,-8,2.6,9,3)
      b.add('halo',0xffbb5a,j*29,27,-10,16,18,1,0,0,Math.PI)
      b.add('halo',color,j*29,27,-10,47,50,1,0,0,Math.PI)
      b.add('halo',color,j*29,0.35,-13,26,58,1,0,-Math.PI/2)
    }
    if (!behind) {
      b.add('block',wood,0,54,4,79,8,11)
      b.add('block',brass,0,53,-2,12,12,2,Math.PI/4)
      b.add('fire',color,0,53,-4,9,9,2)
      if (!open) for(let j=-2;j<=2;j++) b.add('block',0x414257,j*10,25,4,3,51,3)
    }
    for(const j of [-1,1]) b.add('block',color,j*4,0.7,-14,10,1,2,0,0,j*0.55)
  }
  b.finish()
}
