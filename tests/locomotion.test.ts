import { expect, it } from 'vitest'
import { SIM_STEP } from '../src/extract/clock.ts'
import { turnBody } from '../src/extract/locomotion.ts'
import { SWING_TOTAL, SWING_WIND, SWING_ACTIVE, deploy, freshSave, step, trySwing, visualSwing } from '../src/extract/sim.ts'
import { SPEAR_TOTAL, SPEAR_WIND, spearBodyShift } from '../src/extract/spear.ts'
import { foot } from '../src/extract/world/motion.ts'

const idle = { moveX: 0, moveY: 0, attack: false, dodge: false, block: false, interact: false, use: null }
const right = { ...idle, moveX: 1 }

function start() {
  const save = freshSave()
  deploy(save, [{ kind: 'sword', n: 1 }])
  return save.run!
}

it.each([20, 30, 60, 120])('ramps up and brakes to rest without drifting at %i Hz', hz => {
  const r = start()
  const dt = 1 / hz
  let previous = 0
  for (let i = 0; i < hz / 2; i++) {
    const x = r.x
    step(r, right, dt)
    expect(r.x - x).toBeGreaterThan(previous)
    previous = r.x - x
  }
  expect(previous / dt).toBeCloseTo(92)
  expect(r.x).toBeCloseTo(92 * (0.5 - 1 / 28), 3)
  const release = r.x
  for (let i = 0; i < hz / 4; i++) {
    const x = r.x
    step(r, idle, dt)
    expect(r.x - x).toBeGreaterThanOrEqual(0)
    expect(r.x - x).toBeLessThanOrEqual(previous)
    previous = r.x - x
  }
  expect(r.x - release).toBeGreaterThan(2)
  expect(r.x - release).toBeLessThan(3)
  const stopped = r.x
  step(r, idle, dt)
  expect(r.x).toBe(stopped)
  expect(r.stepping).toBe(false)
})

it('preserves stick strength, normalizes diagonals and derives phase from actual distance', () => {
  const half = start(), full = start()
  for (let i = 0; i < 20; i++) {
    step(half, { ...right, moveX: 0.5 }, SIM_STEP)
    step(full, { ...right, moveY: 1 }, SIM_STEP)
  }
  expect(full.x * Math.SQRT2).toBeCloseTo(2 * half.x)
  expect(full.stridePhase).toBeCloseTo(2 * half.stridePhase!)
  expect(full.stride).toBeCloseTo(2 * half.stride!)
  expect(half.stridePhase).toBeCloseTo(half.x * 0.17)
  const phase = full.stridePhase
  full.x = -98
  full.velocityX = full.velocityY = 0
  step(full, { ...idle, moveX: -1 }, SIM_STEP)
  expect(full.stridePhase).toBe(phase)
  full.y = 138
  step(full, { ...idle, moveY: 1 }, SIM_STEP)
  expect(full.zone).toBe('tambang')
  expect(full.stridePhase).toBe(phase)
})

it('takes the short turn across ±π and lines up the hit before contact', () => {
  expect(turnBody(0, Math.PI, SIM_STEP)).toBeLessThan(Math.PI / 8)
  const turn = turnBody(Math.PI - 0.1, -Math.PI + 0.1, SIM_STEP)
  expect(turn).toBeGreaterThan(Math.PI - 0.1)
  expect(turn).toBeLessThan(Math.PI)
  const r = start()
  step(r, { ...right, attack: true }, SIM_STEP)
  expect(r.bodyFacing).toBeGreaterThan(0)
  expect(r.bodyFacing).toBeLessThan(Math.PI / 2)
  for (let i = 1; i < SWING_WIND / SIM_STEP; i++) step(r, { ...right, moveY: 1 }, SIM_STEP)
  expect(r.bodyFacing).toBeCloseTo(0)
  expect(r.facing).toBe(0)
  expect(r.moveHeading).toBeGreaterThan(0)
})

it('keeps the planted foot moving back, swapping support without a jump', () => {
  expect(foot(0.2, 1, 1).z - foot(0, 1, 1).z).toBeCloseTo(-0.2 * 17.4 / Math.PI)
  for (const side of [-1, 1]) for (const phase of [Math.PI, 2 * Math.PI]) {
    const before = foot(phase - 0.0001, side, 1)
    const after = foot(phase + 0.0001, side, 1)
    expect(after.z).toBeCloseTo(before.z, 2)
    expect(after.lift).toBeCloseTo(before.lift, 2)
  }
})

it('hands off a moving roll to exactly one attack on landing with no phantom footsteps', () => {
  const r = start()
  for (let i = 0; i < 12; i++) step(r, right, SIM_STEP)
  const { x, stridePhase } = r
  for (let i = 0; i < 18; i++) {
    step(r, { ...right, dodge: i === 0, attack: i === 0 || i === 10 }, SIM_STEP)
    if (i < 17) expect(r.swing).toBe(0)
    expect(r.stridePhase).toBe(stridePhase)
  }
  expect(r.x - x).toBeCloseTo(39)
  expect(r.swing).toBe(SWING_TOTAL)
  expect(r.stam).toBeCloseTo(100 - 26 + 17 * SIM_STEP * 16 - 10)
  const landing = r.x
  step(r, right, SIM_STEP)
  expect(r.x - landing).toBeGreaterThan(0.7)
  expect(r.stridePhase).toBeGreaterThan(stridePhase!)
  for (let i = 0; i < 40; i++) step(r, idle, SIM_STEP)
  expect(r.swing).toBe(0)
  expect(r.attackCd).toBe(0)
})

it('discards a roll tap if the cooldown still prevents a strike on landing', () => {
  const r = start()
  r.attackCd = 0.4
  step(r, { ...idle, dodge: true, attack: true }, SIM_STEP)
  for (let i = 0; i < 35; i++) step(r, idle, SIM_STEP)
  expect(r.lastSlash).toBeUndefined()
  expect(r.rollAttack).toBe(false)
})

it('finishes the blade pose after damage ends but before another strike is ready', () => {
  const r = start()
  expect(trySwing(r)).toBe(true)
  for (let i = 0; i < 21; i++) {
    step(r, idle, SIM_STEP)
    if (SWING_TOTAL - r.swing <= SWING_WIND + SWING_ACTIVE) expect(visualSwing(r)).toBe(r.swing)
  }
  expect(r.swing).toBe(0)
  expect(visualSwing(r)).toBeGreaterThan(0)
  for (let i = 0; i < 7; i++) step(r, idle, SIM_STEP)
  expect(visualSwing(r)).toBe(0)
  expect(r.attackCd).toBeGreaterThan(0)
})

it('eases an 18-unit spear lunge into contact without moving the walk clock', () => {
  const r = start()
  r.spear = { id: 'lunge', rarity: 'langka', perks: ['lunge'] }
  r.facing = 0
  expect(trySwing(r)).toBe(true)
  expect(r.x).toBe(0)
  step(r, idle, SPEAR_WIND / 2)
  expect(r.x).toBeCloseTo(9)
  step(r, idle, SPEAR_WIND / 2)
  expect(r.x).toBeCloseTo(18)
  expect(r.stepping).toBe(false)
  expect(spearBodyShift(SPEAR_TOTAL - 0.001, true)).toBeLessThan(0.002)
})
