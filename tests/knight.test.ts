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
