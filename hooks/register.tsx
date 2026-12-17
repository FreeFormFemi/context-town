import type { EngineInterface, Register } from 'claude-code'

import type { ActiveEvent, Entry } from '../types'
import {
  CAST,
  DAWN_LINE,
  EVENTS,
  STAGE_LINES,
  STAGE_NAMES,
  STATUS_WORDS,
  fullAt,
  isOnScreen,
  motiveOf,
  soundOf,
  stageIdx,
  storyOf,
} from './cast.js'
import { buildLooks } from './look.js'
import { buildScene } from './scene.js'

const PANE = 'town'
const PLUGIN = 'context-town'

const STORY = { plugin: 'context-town', key: 'story' } as const
const LOG = { plugin: 'context-town', key: 'log' } as const
const EVENT = { plugin: 'context-town', key: 'event' } as const

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

const LOOKS = buildLooks()
const S = { lastP: -1, lastStage: -1, nextEventAt: 0, lastToolLine: 0, lastStatus: '', tokens: 0, window: 0, full: 0 }

const seenKey = (window: number) => `compactedAt:${window}`

async function say($: EngineInterface, who: string, text: string, t: number) {
  const { value = [] } = await $.state.get(LOG)
  const entry: Entry = { t, who, text }
  await $.state.set(LOG, [...value, entry].slice(-40))
}

async function clearEvent($: EngineInterface, start: number) {
  const cur = (await $.state.get(EVENT)).value ?? null

  if (cur !== null && cur.start === start) {
    await $.state.set(EVENT, null)
  }
}

async function look($: EngineInterface, si: number) {
  try {
    await $.theme.set(LOOKS.looks[si])
  } catch {
    // A build that refuses the glass still takes the scene.
    try {
      await $.theme.set({ ...LOOKS.looks[si], backdrop: { scene: 'town' } })
    } catch (error) {
      $.ui.log(String(error))
    }
  }
}

// Measured once per window size: the breakdown is local, but no use every five seconds.
async function measure($: EngineInterface, window: number) {
  const { breakdown } = (await $.session.usage({ breakdown: 'summary' })).context
  const reported = breakdown === undefined ? window : breakdown.autoCompactThreshold
  const seen = await $.store.get(seenKey(window))
  S.full = fullAt(window, reported, typeof seen === 'number' ? seen : undefined)
  S.window = window
}

// Context fill as a story percent: 100 is where auto-compact fires.
async function poll($: EngineInterface) {
  const usage = await $.session.usage()
  const { window, tokens = 0 } = usage.context

  if (window !== S.window) {
    await measure($, window)
  }
  S.tokens = tokens
  const p = storyOf(tokens, S.full)
  const now = await $.clock.now()
  const si = stageIdx(p)

  if (S.lastP < 0 || Math.abs(p - S.lastP) >= 0.9 || (p === 0 && S.lastP !== 0)) {
    const dropped = S.lastP - p > 25
    const prevStage = S.lastStage
    S.lastP = p
    await $.state.set(STORY, p)

    if (si !== S.lastStage) {
      S.lastStage = si
      await look($, si)

      if (dropped) {
        await say($, 'The town', DAWN_LINE, now)
        $.ui.toast('Compacted. The town wakes up again.')
      } else if (prevStage >= 0 && si > prevStage) {
        await say($, 'The town', STAGE_LINES[si], now)

        if (si === 4) {
          $.ui.toast('Night falls. The window is nearly full: wrap up or compact.')
        }
      }
    }
  }

  const status = `${STATUS_WORDS[si]} ${Math.round(p)}%`

  if (status !== S.lastStatus) {
    S.lastStatus = status
    $.ui.status(status)
  }

  const live = (await $.state.get(EVENT)).value ?? null
  const known = EVENTS.find(e => e.id === live?.id)

  if (live !== null && known !== undefined && now > live.start + known.dur * 1000) {
    await $.state.set(EVENT, null)
  }

  if (S.nextEventAt === 0) {
    S.nextEventAt = now + 60_000
  }

  if (now >= S.nextEventAt && (live === null || known === undefined)) {
    const fits = EVENTS.filter(e => p >= e.min && p <= e.max)

    if (fits.length > 0) {
      const chosen = pick(fits)
      S.nextEventAt = now + (120 + Math.random() * 180) * 1000
      await say($, chosen.who, pick(chosen.lines), now)

      if (chosen.dur > 0) {
        const active: ActiveEvent = { id: chosen.id, start: now }
        await $.state.set(EVENT, active)
        $.clock.after(chosen.dur * 1000, () => {
          void clearEvent($, active.start)
        })
      }
    }
  }
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = LOOKS.problems[0]

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await $.command.register({ name: 'town', description: 'Open the town pane' })
    await look($, 0)
    $.clock.every(5000, () => {
      void poll($)
    })
    void poll($)

    return next(e)
  })

  on('command.run', { command: 'town' }, async $ => {
    await $.ui.open({ id: PANE, title: 'The Town' })

    return { text: 'The town pane is open.' }
  })

  on('tool.call', async ($, e, next) => {
    const now = await $.clock.now()

    if (now - S.lastToolLine > 20_000) {
      S.lastToolLine = now
      const p = (await $.state.get(STORY)).value ?? 0
      const si = stageIdx(p)
      const here = CAST.filter(w => isOnScreen(w, p) && (si >= 3 ? w.night.length > 0 : w.day.length > 0))

      if (here.length > 0) {
        const w = pick(here)
        await say($, w.name, `${soundOf(e.tool, p)} ${pick(si >= 3 ? w.night : w.day)}`, now)
      }
    }

    return next(e)
  })

  // Learn where the window really ends, so noir always lands just before it.
  on('session.compact', { trigger: 'auto' }, async ($, e, next) => {
    const before = S.tokens
    const result = await next(e)

    if (e.agentId === undefined && result.skip === undefined && S.window > 0) {
      const at = result.tokensBefore ?? before

      if (at > 0) {
        await $.store.set(seenKey(S.window), at)
        S.window = 0
      }
    }

    return result
  })

  on('turn.complete', async ($, e, next) => {
    void poll($)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    if (e.props.plugin !== PLUGIN) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const p = (await $.state.get(STORY)).value ?? 0
    const ev = (await $.state.get(EVENT)).value ?? null
    const now = await $.clock.now()

    return <Svg source={buildScene(p, now, ev)} alt={`A town at ${STATUS_WORDS[stageIdx(p)]}`} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const p = (await $.state.get(STORY)).value ?? 0
    const entries = (await $.state.get(LOG)).value ?? []
    const room = Math.max(4, (e.viewport?.rows ?? 30) - 4)
    const here = CAST.filter(w => p >= w.from && motiveOf(w, p) !== '')
    const lines = entries.slice(-Math.max(3, Math.floor(room / 3)))

    return (
      <Box flexDirection="column">
        <Text weight="bold">
          {STAGE_NAMES[stageIdx(p)]}, {Math.round(p)}%
        </Text>
        <Text> </Text>
        {here.map(w => (
          <Box key={w.id} flexDirection="column">
            <Text>
              <Text weight="bold">{w.name}</Text>
              <Text dimColor>, {w.role}{p >= w.until && w.until < 100 ? ', home for the night' : ''}</Text>
            </Text>
            <Text dimColor>{motiveOf(w, p)}</Text>
          </Box>
        ))}
        <Text> </Text>
        {lines.map(line => (
          <Text key={`${line.t}${line.who}`}>
            <Text weight="bold">{line.who}: </Text>
            {line.text}
          </Text>
        ))}
      </Box>
    )
  })
}
