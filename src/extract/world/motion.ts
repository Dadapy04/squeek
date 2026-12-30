import { SWING_ACTIVE, SWING_TOTAL, SWING_WIND, bladeOffset } from '../sim.ts'
import { SPEAR_TOTAL, spearBodyShift, spearExtension } from '../spear.ts'

const half = Math.PI/2
const end = SWING_WIND + SWING_ACTIVE
export function smooth(x:number) {
  const a=Math.min(1,Math.max(0,x))
  return a*a*(3-2*a)
}

/** Positive local yaw is negative simulation bearing. Keep the blade on the damage arc. */
export function cut(elapsed:number, backhand:boolean) {
  const side = backhand ? 1 : -1
  const wind = smooth(elapsed/SWING_WIND)
  const sweep = smooth((elapsed-SWING_WIND)/SWING_ACTIVE)
  const returnToGuard = smooth((elapsed-end)/(SWING_TOTAL-end))
  const engaged = wind-returnToGuard
  const azimuth = elapsed < SWING_WIND ? -side*half : elapsed >= end ? side*half : side*bladeOffset(elapsed)
  const high = backhand ? 1-sweep : sweep
  const pitch = -0.88 + engaged*(0.57 + 0.57*high)
  const angle = -0.82 + engaged*(azimuth+0.82)
  // Move weight onto the front foot, let the chest turn before the wrists.
  const drive = smooth((elapsed-0.05)/0.112)
  const shift = (-1.4*wind + 4.6*drive - 3.2*returnToGuard)
  const turn = side*engaged*(smooth((elapsed-0.062)/0.13)-0.52)
  const contact = Math.sin(Math.PI*sweep)
  const gripX = -10.5 + engaged*(10.5 + 9*Math.sin(angle))
  const gripY = 10 + engaged*(3.5 - high*5)
  const gripZ = 3 + engaged*(2 + Math.cos(angle)*8)
  return { angle, pitch, shift, turn, gripX, gripY, gripZ, contact, engaged }
}

export function thrust(remaining:number) {
  const elapsed = SPEAR_TOTAL-remaining
  const extension = spearExtension(elapsed,remaining>0)
  const shift = spearBodyShift(elapsed,remaining>0)
  return { angle:-0.08, pitch:-0.26*(1-extension), shift, turn:-0.05*shift,
    gripX:-8+0.48*shift, gripY:11, gripZ:3+extension*8,
    contact:Math.max(0,shift/8), engaged:extension }
}

/** Contact at each half-turn. Move back while planted and ease through the airborne return. */
export function foot(phase:number, side:number, stride:number) {
  const halfTurn=(phase/Math.PI+(side===1?0:1))%2
  const air=Math.max(0,halfTurn-1)
  const length=Math.min(1,stride)*8.7
  const z=halfTurn<=1 ? length*(1-2*halfTurn) : length*(2*smooth(air)-1)
  return {z,lift:Math.sin(air*Math.PI)**2*4*stride,pitch:Math.sin(air*2*Math.PI)*0.36*stride}
}
