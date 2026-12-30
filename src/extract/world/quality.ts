export const modes = ['auto','low','medium','high','ultra'] as const
export type Quality = typeof modes[number]
export type Level = Exclude<Quality,'auto'>
const levels: Level[] = ['low','medium','high','ultra']

export function readQuality(raw: string | null): Quality {
  return modes.find(m => m === raw) ?? 'auto'
}

export function deviceLimit(threads:number, memoryGB:number, mobile:boolean): Level {
  if (threads <= 2 || memoryGB <= 2) return 'low'
  if (threads <= 4 || memoryGB <= 4 || mobile) return 'medium'
  return 'high'
}

export const profiles = {
  low:    { pixels:480000,  scale:0.86, particles:12,  shadow:0,    anisotropy:1 },
  medium: { pixels:980000,  scale:1.25, particles:36,  shadow:0,    anisotropy:2 },
  high:   { pixels:2250000, scale:1.7,  particles:72,  shadow:1024, anisotropy:4 },
  ultra:  { pixels:4147200, scale:2,    particles:128, shadow:1536, anisotropy:8 },
}

export function renderSize(level:Level, w:number, h:number, dpr:number, reduced:boolean) {
  const p = profiles[level]
  const scale = Math.min(Math.max(1,dpr),p.scale, Math.sqrt(p.pixels/(w*h))) * (reduced ? 0.79 : 1)
  return [Math.max(1,Math.floor(w*scale)), Math.max(1,Math.floor(h*scale))]
}

/** Demote resolution before changing shader complexity. Never promote on a short idle interval. */
export class QualityGovernor {
  private rank = 0
  private limit = 0
  private slow = 0
  private fast = 0
  reduced = false
  get level():Level { return levels[this.rank] }
  reset(limit:Level) {
    this.limit = this.rank = levels.indexOf(limit)
    this.slow = this.fast = 0
    this.reduced = false
  }
  sample(ms:number) {
    if (ms <= 0 || ms > 1000 || !Number.isFinite(ms)) return
    const t = Math.min(66,ms)
    this.slow = Math.max(0,this.slow + (ms > (this.rank > 1 ? 24 : 35) ? t : -t))
    this.fast = Math.max(0,this.fast + (ms < 20 ? t : -4*t))
    if (this.slow > 600) {
      if (this.reduced && this.rank > 0) { this.rank--; this.reduced = false }
      else this.reduced = true
      this.slow = this.fast = 0
    } else if (this.fast > 8000) {
      if (!this.reduced && this.rank < this.limit) this.rank++
      else this.reduced = false
      this.slow = this.fast = 0
    }
  }
}
