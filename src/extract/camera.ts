import { ZONE_H, ZONE_W } from './sim.ts'

/** Knight height in world units. The old blit used 52. */
export const KNIGHT_WORLD_H = 44

export interface FrameMeasure {
  scale: number
  visibleW: number
  visibleH: number
  knightPx: number
}

/** Camera before this pass: max(2.6, min(width, height) / 132), knight 52 world units tall. */
export function legacyScale(width: number, height: number): number {
  return Math.max(2.6, Math.min(width, height) / 132)
}

/**
 * Cover the screen on the axis that would otherwise leave a skinny room.
 * A tall room on a wide screen fills the width and the camera scrolls vertically.
 * World speed and hitboxes stay put.
 */
export function cameraScale(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 1.6
  const fitH = height / ZONE_H
  const roomTaller = ZONE_H / ZONE_W >= height / width
  if (roomTaller) {
    const gutter = Math.min(width * 0.22, 200)
    const available = Math.max(width - gutter, width * 0.78)
    const fitted = Math.max(1.35, available / ZONE_W)
    if (width <= height) return fitted
    // Desktop landscape stays on the wider frame. A short phone is another ~10% further out than the previous 1.35 phone frame.
    const phone = height <= 520
    return fitted / (phone ? 1.485 : 1.22)
  }
  return Math.max(1.35, fitH)
}

export function measure(scale: number, knightWorld: number, width: number, height: number): FrameMeasure {
  return {
    scale: round(scale),
    visibleW: round(width / scale),
    visibleH: round(height / scale),
    knightPx: round(knightWorld * scale),
  }
}

export function legacyFrame(width: number, height: number): FrameMeasure {
  return measure(legacyScale(width, height), 52, width, height)
}

export function cameraFrame(width: number, height: number): FrameMeasure {
  return measure(cameraScale(width, height), KNIGHT_WORLD_H, width, height)
}

export type EffectBudget = 'full' | 'low'

/** Camera and touch coordinates stay in CSS pixels. Only supersample within the pixel budget. */
export function backingRatio(cssW: number, cssH: number, dpr = 1, budget: EffectBudget = 'full'): number {
  if (budget === 'low' || !Number.isFinite(dpr) || dpr <= 1 || !(cssW > 0 && cssH > 0)) return 1
  const phone = Math.min(cssW, cssH) <= 520
  const limit = phone ? 1_000_000 : 5_760_000
  const ratio = Math.min(dpr, phone ? 1.5 : 2, Math.sqrt(limit / (cssW * cssH)))
  return Math.max(1, ratio)
}

/** Observe active play only. A GPU-bound phone can miss frames even when JS finishes quickly. */
export class RenderBudget {
  private mode: EffectBudget = 'full'
  private pressure = 0
  private recovery = 0

  sample(workMs: number, intervalMs: number): EffectBudget {
    if (!(intervalMs > 0) || !Number.isFinite(workMs)) return this.mode
    const dt = Math.min(intervalMs, 50)
    if (this.mode === 'full') {
      const late = workMs > 12 || intervalMs > 26
      this.pressure = Math.max(0, this.pressure + (late ? dt : -dt))
      if (this.pressure >= 350) {
        this.mode = 'low'
        this.pressure = 0
      }
    } else {
      const spare = workMs < 7 && intervalMs < 21
      this.recovery = Math.max(0, this.recovery + (spare ? dt : -4 * dt))
      if (this.recovery >= 6000) {
        this.mode = 'full'
        this.recovery = 0
      }
    }
    return this.mode
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

export const ZONE_SPAN = { w: ZONE_W, h: ZONE_H }
