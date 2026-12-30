import { nextExitDoor, roomAt, doorPad } from './dungeon.ts'
import { doorAllowed, EXTRACT_ZONE, type Run } from './sim.ts'
import { relativeMove } from './world/camera.ts'

export const targets=[36,45,60,75,90,120,150] as const

export function wayfinder() {
  let key='', chart:Run['chart'], point:{x:number;y:number}|null=null
  return (r:Run,yaw:number)=>{
    if(!r.chart || !r.roomId || r.channel>0) return ''
    const nextKey=[r.roomId,r.slain.length,r.flags?.length,(r.roomClock??0)<8,r.foes.length].join(':')
    if(chart!==r.chart || key!==nextKey) {
      chart=r.chart
      key=nextKey
      const role=roomAt(chart,r.roomId)?.role
      if(role==='start'||role==='extract'||role==='fast') point=EXTRACT_ZONE
      else {
        const door=nextExitDoor(chart,r.roomId,(room,d)=>doorAllowed(r,room,d))
        point=door?doorPad(door.dir):null
      }
    }
    if(!point) return ''
    const {moveX,moveY}=relativeMove(point.x-r.x,point.y-r.y,-yaw)
    return '↑↗→↘↓↙←↖'[(8+Math.round(Math.atan2(moveX,-moveY)*4/Math.PI))%8]!
  }
}
