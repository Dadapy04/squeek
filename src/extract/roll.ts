// Both renderers follow the simulation clock, including during slow motion.
export const ROLL_TIME = 0.3
export const ROLL_COST = 26
export const ROLL_COOLDOWN = 0.7
const SAFE_TIME = 0.16
const DISTANCE = 39 // Preserve the old 150 × 0.26 reach.

export function protectedByRoll(left: number): boolean {
  return left > ROLL_TIME - SAFE_TIME
}

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

// Integrate by differencing endpoints so diagonal rolls and partial ticks travel equally far.
export function rollTravel(left: number): number {
  const t = Math.max(0, 1 - left / ROLL_TIME)
  return DISTANCE * (0.3 * t + 0.7 * smooth(t))
}

export function rollPose(left: number, reduced: boolean) {
  const t = 1 - left / ROLL_TIME
  const tuck = smooth(t / 0.23) * smooth((1 - t) / 0.24)
  const pitch = reduced ? 0 : 2 * Math.PI * smooth((t - 0.04) / 0.92)
  return { tuck, pitch }
}
