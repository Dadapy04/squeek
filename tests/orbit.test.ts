import { expect, it } from 'vitest'
import { relativeMove } from '../src/extract/world/camera.ts'
it('maps forward and strafe into a rotated mine without changing stick strength', () => {
  expect(relativeMove(0,-1,Math.PI).moveY).toBeCloseTo(1)
  expect(relativeMove(0,-1,Math.PI/2).moveX).toBeCloseTo(-1)
  const side=relativeMove(0.7,0,Math.PI/2)
  expect(side.moveY).toBeCloseTo(-0.7)
  expect(Math.hypot(side.moveX,side.moveY)).toBeCloseTo(0.7)
})
