import { expect, it } from 'vitest'
import { deploy, freshSave, step } from '../src/extract/sim.ts'
import { ROLL_TIME, rollPose } from '../src/extract/roll.ts'
import { relativeMove } from '../src/extract/world/camera.ts'

const idle = { moveX:0, moveY:0, attack:false, dodge:false, block:false, interact:false, use:null }

function start() {
  const save = freshSave()
  deploy(save, [])
  const r = save.run!
  r.facing = Math.PI / 2
  return r
}

it.each([20, 30, 60, 73])('finishes one eased diagonal roll at %i Hz', hz => {
  const r = start()
  const {x, y} = r
  const move = relativeMove(1, 1, Math.PI / 2)
  step(r, { ...idle, ...move, dodge:true }, 1/hz)
  for (let i = 1; i < Math.ceil(ROLL_TIME*hz); i++) {
    step(r, { ...idle, moveX:-1, aim:Math.PI }, 1/hz)
  }
  expect(r.dodge).toBe(0)
  expect(r.x-x).toBeCloseTo(39/Math.SQRT2)
  expect(r.y-y).toBeCloseTo(-39/Math.SQRT2)
})

it('uses the bearing sampled at touch down even if the stick turns before the tick', () => {
  const r = start()
  const {x,y} = r
  step(r, { ...idle, moveX:-1, dodge:true, rollAim:0 }, 0.05)
  const first = r.x-x
  expect(first).toBeGreaterThan(0)
  expect(r.stam).toBe(74)
  step(r, idle, 0.05)
  expect(r.x-x-first).toBeGreaterThan(first)
  expect(r.y).toBeCloseTo(y)
  for (let i=0; i<4; i++) step(r,idle,0.05)
  step(r, { ...idle, dodge:true }, 0.05)
  expect(r.dodge).toBe(0)
  expect(r.x-x).toBeCloseTo(39)
})

it('rolls along facing on neutral, respecting stamina and casting', () => {
  const r = start()
  const {x,y} = r
  const roll = { ...idle, dodge:true }
  r.stam = 25
  step(r, roll, 0.05)
  expect(r.dodgeCd).toBe(0)
  r.stam = 100
  r.soul!.cast = 0.3
  step(r, roll, 0.05)
  expect(r.dodgeCd).toBe(0)
  r.soul!.cast = 0
  step(r, roll, 0.05)
  expect(r.x).toBeCloseTo(x)
  expect(r.y).toBeGreaterThan(y)
})

it.each([0.15, 0.17])('checks real blast damage %s seconds into the roll', time => {
  const r = start()
  const hp = r.hp
  r.chart!.props.push({
    id:'roll-test', room:r.roomId!, zone:r.zone, kind:'barrel', x:r.x, y:r.y+20,
    state:'live', loot:[], lock:'none', fuse:time-0.001, fuseMax:time,
  })
  for (let i=0; i<Math.round(time*100); i++) step(r,{ ...idle, dodge:i===0 },0.01)
  expect(r.boomPing).toBe(1)
  expect(r.dodge).toBeGreaterThan(0)
  expect(r.hp).toBe(time < 0.16 ? hp : hp-18)
})

it('tucks, turns once, then lands upright with a rotation-free reduced motion pose', () => {
  expect(rollPose(ROLL_TIME,false)).toEqual({tuck:0,pitch:0})
  expect(rollPose(ROLL_TIME/2,false).pitch).toBeCloseTo(Math.PI)
  expect(rollPose(ROLL_TIME/2,true)).toEqual({tuck:1,pitch:0})
  expect(rollPose(0,false)).toEqual({tuck:0,pitch:2*Math.PI})
})
