import { expect, it } from 'vitest'
import { relativeMove } from '../src/extract/world/camera.ts'
it('maps forward and strafe into a rotated mine without changing stick strength', () => {
  expect(relativeMove(0,-1,Math.PI).moveY).toBeCloseTo(1)
  expect(relativeMove(0,-1,Math.PI/2).moveX).toBeCloseTo(-1)
  const side=relativeMove(0.7,0,Math.PI/2)
  expect(side.moveY).toBeCloseTo(-0.7)
  expect(Math.hypot(side.moveX,side.moveY)).toBeCloseTo(0.7)
})

import { deploy, freshSave, step } from '../src/extract/sim.ts'
it('can strafe while aiming and trades stamina for speed', () => {
  const s=freshSave()
  deploy(s,[])
  const r=s.run!
  const input={moveX:1,moveY:0,sprint:true,aim:Math.PI,attack:false,dodge:false,interact:false,block:false,use:null}
  step(r,input,0.05)
  expect(r.facing).toBe(Math.PI)
  expect(r.x).toBeGreaterThan(0)
  expect(r.x).toBeLessThan(6)
  for (let i=0; i<5; i++) step(r,input,0.05)
  const x = r.x
  step(r,input,0.05)
  expect(r.x-x).toBeCloseTo(6)
  expect(r.facing).toBe(Math.PI)
  expect(r.stam).toBeLessThan(100)
  r.stam=0.5
  step(r,input,0.05)
  expect(r.exhausted).toBe(true)
  step(r,input,0.05)
  expect(r.sprinting).toBe(false)
})
