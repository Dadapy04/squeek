import { expect, it } from 'vitest'
import { Pad } from '../src/extract/pad.ts'
it('dead-zones drift, triggers once, clears on disconnect',()=>{
  const pad=new Pad()
  const state={axes:[0.02,-1,0.59,0], buttons:[{pressed:true}]} as unknown as Gamepad
  pad.read(state)
  expect(pad.x).toBe(0)
  expect(pad.y).toBe(-1)
  expect(pad.turn).toBeCloseTo(0.5)
  expect(pad.pressed(0)).toBe(true)
  pad.read(state)
  expect(pad.pressed(0)).toBe(false)
  expect(pad.down(0)).toBe(true)
  pad.read(null)
  expect(pad.down(0)).toBe(false)
  expect(pad.y).toBe(0)
})
