import { type Run, doorAllowed } from '../sim.ts'
import { roomAt, type Dir } from '../dungeon.ts'
import { Batch } from './batch.ts'

export const palette = [
  [0x49e5ff,0x385572,0x11293b], [0x9afa63,0x365c50,0x0b2929],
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
    for (let i=-half+10;i<half;i+=20) {
      const size = 25+rand()*32
      const lean = rand()-0.5
      const tint = rand()<0.52 ? slate : dark
      const gap = door && Math.abs(i)<36
      if (!gap) b.add('block',slate,i,0,1,19.7,5,7,lean*0.1)
      if (behind) continue
      b.add('stone',dark,i*2,-8,110,108,size*5,98,lean,0.3)
      b.add('point',slate,i*2,69,100,20,106,20,Math.PI+lean)
      if (gap) {
        b.add('block',dark,i,6,65,27,65,5)
        continue
      }
      b.add('stone',tint,i,2,19,45,size,42,lean,lean)
      b.add('stone',slate,i,1,6,16,15,16,lean)
      if ((i+half-10)%60===0) {
        for (let j=-1;j<=1;j++) {
          const h = j===0?size:size*0.67
          if (r.depth===3 || r.depth===2) {
            b.add('rod',0x546269,i+j*8,h*0.24,7,3,h*0.5,3,-j*0.25)
            b.add('oval',j===0?glow:slate,i+j*11,h*0.5,7,16,9,16,-j*0.1)
          } else {
            b.add('gem',j===0?glow:slate,i+j*8,h*0.37,8,12,h,13,-j*0.29)
          }
        }
        b.add('fire',glow,i,size*0.43,2,7,size*0.72,9)
        b.add('halo',glow,i,size*0.5,-3,66,66,1,0,0,Math.PI)
      }
      if (!lite) {
        b.add('stone',dark,i,29,44,56,94,51,lean)
        b.add('stone',slate,i,88,43,70,46,87,lean)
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
      b.add('block',0x281b21,j*29,25,-2,6,10,5)
      b.add('fire',color,j*29,25,-5,5,10,5)
      b.add('halo',color,j*29,25,-7,48,48,1,0,0,Math.PI)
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
