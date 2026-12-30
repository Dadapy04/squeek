import { expect, it } from 'vitest'
import { deviceLimit, profiles, QualityGovernor, readQuality, renderSize } from '../src/extract/world/quality.ts'
it('bounds resolution by tier, including large external displays',()=>{
  for(const level of ['low','medium','high','ultra'] as const){
    const [w,h] = renderSize(level,3840,2160,3,false)
    expect(w*h).toBeLessThanOrEqual(profiles[level].pixels)
    expect(w/h).toBeCloseTo(16/9,2)
  }
  expect(readQuality('legacy')).toBe('auto')
  expect(deviceLimit(8,4,true)).toBe('medium')
  expect(deviceLimit(2,8,true)).toBe('low')
})
it('shrinks the buffer before switching shaders and recovers slowly',()=>{
  const g=new QualityGovernor()
  g.reset('high')
  g.sample(6000)
  for(let i=0;i<16;i++) g.sample(40)
  expect(g.level).toBe('high')
  expect(g.reduced).toBe(true)
  for(let i=0;i<16;i++) g.sample(40)
  expect(g.level).toBe('medium')
  for(let i=0;i<504;i++) g.sample(16)
  expect(g.level).toBe('high')
})
