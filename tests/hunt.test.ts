import { it, expect } from 'vitest'
import { mintUnit } from '../src/extract/coins.ts'
import { claimLoot, claimTarget, dropFromBag, deploy, freshSave, HUNTER, huntDelay, lootAtRisk, step, warpFloor } from '../src/extract/sim.ts'
import { loadExtract, writeExtract } from '../src/extract/save.ts'

const still = { moveX:0,moveY:0,attack:false,block:false,dodge:false,interact:false,use:null }
function rich(depth = 1) {
  const save = freshSave()
  deploy(save, [])
  const r = save.run!
  warpFloor(r, depth)
  r.bag.push({ kind:'relic', n:1, units:[{...mintUnit('relic',3,'loot'), coins:80}] })
  return save
}
it('ignores brought goods and keeps insured loot safe', () => {
  const r = rich().run!
  const unit = r.bag.pop()!.units![0]!
  r.insured = { kind:'relic', unit }
  r.bag.push({kind:'scrap',n:1,units:[mintUnit('scrap',2,'stash')]})
  expect(lootAtRisk(r)).toBe(0)
  step(r,still,0.05)
  expect(r.hunt).toBeUndefined()
})
it.each([1,2,3,4,5,6,7])('gives a warning then follows across rooms on D%i', d => {
  const save = rich(d), r = save.run!
  step(r,still,0.05)
  expect(r.hunt).toBeCloseTo(huntDelay(d,80)-0.05)
  for(let i=0;i<90;i++) step(r,still,0.05)
  const f = r.foes.find(x=>x.id===HUNTER)!
  expect(f).toBeDefined()
  const store = new Map<string,string>()
  const storage = {getItem:(k:string)=>store.get(k), setItem:(k:string,v:string)=>store.set(k,v)} as Storage
  writeExtract(storage,save)
  expect(loadExtract(storage).run!.foes.find(x=>x.id===HUNTER)?.hp).toBe(f.hp)
  r.zone='tambang'
  step(r,still,0.05)
  expect(f.zone).toBe('tambang')
  expect(f.wind).toBe(0)
  r.slain.push(HUNTER)
  step(r,still,0.05)
  expect(r.hunt).toBeUndefined()
})

it('rewards a last-second guard and interrupts a greedy extract', () => {
  for (const block of [true,false]) {
    const r = rich().run!
    r.hunt = 0
    step(r,still,0.05)
    const f = r.foes.find(x=>x.id===HUNTER)!
    Object.assign(r,{x:0,y:-80,channel:2.6,shield:3,facing:Math.PI/2})
    Object.assign(f,{x:0,y:-55,wind:0.02,aim:-Math.PI/2})
    step(r,{...still,block},0.05)
    expect(r.channel > 2).toBe(block)
    expect(!!r.escapeFlash).toBe(block)
    expect(!!f.stun).toBe(block)
  }
})

it('requires returning to the same room for abandoned loot', () => {
  const r = rich().run!
  r.roomId='room-start'
  dropFromBag(r,'relic',1)
  const item=r.drops[0]!
  item.handsOff=false
  r.roomId='room-mine'
  expect(claimTarget(r)).toBeNull()
  expect(claimLoot(r,item.id,'local')).toBe('far')
  r.roomId='room-start'
  expect(claimTarget(r)?.id).toBe(item.id)
  expect(claimLoot(r,item.id,'local')).toBe('ok')
})
