import { it, expect } from 'vitest'
import { generateFloor } from '../src/extract/dungeon.ts'
import { pickup } from '../src/extract/world/loot.ts'
import type { Batch } from '../src/extract/world/batch.ts'

it('distinguishes all carried item silhouettes independently of price',()=>{
  const shapes=new Set()
  for(const kind of ['scrap','ore','shard','relic','sword','bilah','tombak','p3k','bandage','tonic'] as const) {
    const parts:unknown[]=[]
    const batch={at(){},add(...args:unknown[]){parts.push(args)}} as unknown as Batch
    pickup(batch,{id:kind,kind,x:0,y:0},0,1,0)
    expect(parts.length).toBeGreaterThan(3)
    shapes.add(JSON.stringify(parts.slice(3)))
  }
  expect(shapes.size).toBe(10)
})

it('always offers a mine explosive without duplicating layout barrels',()=>{
  for(let depth=1;depth<=7;depth++) for(let seed=1;seed<=12;seed++) {
    const chart=generateFloor(depth,seed)
    expect(chart.props.filter(p=>p.kind==='barrel' && p.zone==='tambang')).toHaveLength(1)
  }
})
