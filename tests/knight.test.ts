import { expect, it } from 'vitest'
import { SWING_TOTAL, SWING_WIND, SWING_ACTIVE, bladeOffset, deploy, freshSave, trySwing } from '../src/extract/sim.ts'
import { cut, foot } from '../src/extract/world/motion.ts'

it('alternates only accepted slashes in the chain window',()=>{
  const save=freshSave()
  deploy(save,[{kind:'sword',n:1}])
  const r=save.run!
  for (const [age,backhand] of [[1,false],[1.55,true],[2.2,false],[3.4,false]] as const) {
    Object.assign(r,{age,attackCd:0,swing:0})
    expect(trySwing(r)).toBe(true)
    expect(trySwing(r)).toBe(false)
    expect(r.backhand).toBe(backhand)
  }
})
it.each([false,true])('matches damage bearing throughout the slash and returns to guard (%s)',rev=>{
  for(let i=0;i<=10;i++){
    const t=SWING_WIND + SWING_ACTIVE*i/10
    expect(cut(t,rev).angle).toBeCloseTo((rev?1:-1)*bladeOffset(t))
  }
  for(const k of ['shift','turn','pitch','angle','gripX','gripY','gripZ'] as const)
    expect(cut(0,rev)[k]).toBeCloseTo(cut(SWING_TOTAL,rev)[k])
})
it('keeps one boot planted throughout the stride',()=>{
  for(let i=0;i<64;i++) expect(Math.min(foot(i/10,1,1).lift,foot(i/10,-1,1).lift)).toBe(0)
})
it('plants the stepping boot at ground speed and swaps support without snapping',()=>{
  const dt=0.2
  expect(foot(dt,1,1).z-foot(0,1,1).z).toBeCloseTo(-dt*17.4/Math.PI)
  for (const side of [-1,1]) for(const phase of [Math.PI,Math.PI*2]) {
    const before=foot(phase-0.0001,side,1), after=foot(phase+0.0001,side,1)
    expect(Math.abs(before.z-after.z)).toBeLessThan(0.002)
    expect(Math.abs(before.lift-after.lift)).toBeLessThan(0.002)
  }
})
