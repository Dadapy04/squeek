import { it,expect } from 'vitest'
import { wayfinder } from '../src/extract/wayfinder.ts'
import { deploy, freshSave } from '../src/extract/sim.ts'

it('rotates the route with the camera and hides it during extraction',()=>{
  const save=freshSave()
  deploy(save,[])
  const r=save.run!, arrow=wayfinder()
  expect(arrow(r,0)).toBe('↑')
  expect(arrow(r,Math.PI)).toBe('↓')
  r.channel=1
  expect(arrow(r,0)).toBe('')
})
