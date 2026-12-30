import { expect, it } from 'vitest'
import { bearing } from '../src/extract/game-audio.ts'

it('keeps warnings relative to the camera, including at contact', () => {
  expect(bearing(10,0,0)).toBeCloseTo(0.93)
  expect(bearing(10,0,Math.PI)).toBeCloseTo(-0.93)
  expect(bearing(0,10,Math.PI/2)).toBeCloseTo(-0.93)
  expect(bearing(0,0,0)).toBe(0)
  expect(bearing(0,-20,0)).toBe(0)
})
