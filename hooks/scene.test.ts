import { expect, test } from 'claude-code/testing'

import { CAST, EVENTS, motiveOf, stageIdx } from './cast.js'
import { buildLooks } from './look.js'
import { buildScene } from './scene.js'

const NOW = 1_800_000_000_000

test('the scene stays under the engine budget at every point of the story', async () => {
  for (let p = 0; p <= 100; p += 2) {
    const svg = buildScene(p, NOW, null)
    expect(svg.length).toBeLessThan(60000)
    expect(svg.includes('href')).toBe(false)
    expect(svg.includes('<image')).toBe(false)
    expect(svg.includes('&')).toBe(false)
  }
})

test('every random event draws within budget', async () => {
  for (const e of EVENTS) {
    const p = Math.round((e.min + e.max) / 2)
    const svg = buildScene(p, NOW, { id: e.id, start: NOW - 1500 })
    expect(svg.length).toBeLessThan(60000)
  }
})

test('everyone on screen has a motive for the hour', async () => {
  for (const p of [5, 40, 60, 80, 95]) {
    for (const w of CAST.filter(c => p >= c.from && p < c.until)) {
      expect(motiveOf(w, p) !== '').toBe(true)
    }
  }
  expect(stageIdx(95)).toBe(4)
})

test('every stage has a theme that desktop will paint', async () => {
  const { looks, problems } = buildLooks()
  expect(looks.length).toBe(5)
  expect(problems.length).toBe(0)
})
