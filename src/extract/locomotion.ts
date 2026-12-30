import type { Run } from './sim.ts'

export const WALK_SPEED = 92
export const SPRINT_SPEED = 120

/** Integrate the velocity curve over the tick, including during slow motion.
 * Keep terrain outside the filter so entering/leaving a snare acts immediately. */
export function walk(run: Run, x: number, y: number, terrain: number, dt: number) {
  const vx = run.velocityX ?? 0
  const vy = run.velocityY ?? 0
  const stopping = x === 0 && y === 0
  // ~107 ms to 95% speed. Brake faster for a deliberate reversal.
  const response = stopping ? 32 : vx * x + vy * y < 0 ? 36 : 28
  const blend = 1 - Math.exp(-response * dt)
  run.x += (x * dt + (vx - x) * blend / response) * terrain
  run.y += (y * dt + (vy - y) * blend / response) * terrain
  run.velocityX = vx + (x - vx) * blend
  run.velocityY = vy + (y - vy) * blend
  if (stopping && Math.hypot(run.velocityX, run.velocityY) < 0.6) {
    run.velocityX = run.velocityY = 0
  }
}

/** Sample only resolved ground travel. Never count a room warp, lunge or roll as steps. */
export function trackSteps(run: Run, dx: number, dy: number, dt: number) {
  const distance = Math.hypot(dx, dy)
  run.stepping = distance > dt && distance <= SPRINT_SPEED * dt + 1e-8
  if (run.stepping) {
    run.moveHeading = Math.atan2(dy, dx)
    run.stridePhase = (run.stridePhase ?? 0) + distance * (run.sprinting ? 0.149 : 0.17)
    run.gait = run.stridePhase
  } else {
    run.gait *= Math.max(0, 1 - dt * 12)
  }
  const target = run.stepping ? distance / (dt * WALK_SPEED) : 0
  const stride = run.stride ?? 0
  run.stride = !target && stride < 0.001 ? 0 : stride + (target - stride) * (1 - Math.exp(-dt * 26))
}

/** Shortest turn, with a deadline at the first active frame of a strike. */
export function turnBody(from: number, to: number, dt: number, windLeft?: number) {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  if (windLeft != null) return from + gap * (windLeft <= dt ? 1 : dt / windLeft)
  // Limit a full reversal to 21 degrees per 60 Hz tick, then ease into alignment.
  const limit = 22 * dt
  return from + Math.max(-limit, Math.min(limit, gap * (1 - Math.exp(-dt * 18))))
}
