import { expect, test } from 'claude-code/testing'

import { CAST, EVENTS, fullAt, motiveOf, stageIdx, storyOf } from './cast.js'
import { buildLooks } from './look.js'
import { buildScene } from './scene.js'

const NOW = 1_800_000_000_000
const MESSAGE = { role: 'user', text: 'hello', toolUses: [], toolResults: [] } as never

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

test('noir comes before auto-compact, wherever that is', async () => {
  const M = 1_000_000
  // Reported too late by the engine, nothing seen yet.
  expect(stageIdx(storyOf(353_000, fullAt(M, 967_000, undefined)))).toBe(4)
  // Seen later, seen in a small window, and auto-compact off.
  expect(stageIdx(storyOf(353_000, fullAt(M, 967_000, 967_000)))).toBe(1)
  expect(stageIdx(storyOf(160_000, fullAt(200_000, 167_000, undefined)))).toBe(4)
  expect(stageIdx(storyOf(353_000, fullAt(M, undefined, undefined)))).toBe(1)
})

test('a session reaches noir, and an auto-compact teaches the town its end', async ($, on) => {
  let tokens = 0
  const status: (string | undefined)[] = []
  const store = new Map<string, unknown>()
  on('session.usage', (_, e) => ({
    value: {
      startedAt: NOW,
      context: {
        window: 1_000_000,
        tokens,
        ...(e.breakdown ? { breakdown: { autoCompactThreshold: 967_000, isAutoCompactEnabled: true } } : {}),
      },
    } as never,
  }))
  on('store.get', (_, e) => ({ value: store.get(e.key) as never }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)

    return { value: undefined as never }
  })
  on('ui.status', (_, e) => {
    status.push(e.text)

    return { value: undefined as never }
  })
  on('clock.now', () => ({ value: NOW }))
  on('ui.toast', () => ({ value: undefined as never }))
  on('theme.set', () => ({ value: undefined as never }))
  on('turn.complete', () => ({ text: '' }))
  on('session.compact', () => ({ messages: [MESSAGE], tokensBefore: 450_000 }))

  const at = async (n: number) => {
    tokens = n
    await $.turn.complete({ answer: '' } as never)
    await new Promise<void>(done => setTimeout(done, 20))

    return status.at(-1)
  }

  expect(await at(30_000)).toBe('meadow 8%')
  expect(await at(150_000)).toBe('noon 41%')
  expect(await at(353_000)).toBe('noir 96%')
  await $.session.compact({ trigger: 'auto', messages: [MESSAGE] })
  expect(store.get('compactedAt:1000000')).toBe(450_000)
  expect(await at(353_000)).toBe('dusk 78%')
  expect(await at(410_000)).toBe('noir 91%')
})
