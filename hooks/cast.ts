// The town's people, their motives and the small events that happen to them.
// Stages: 0 meadow, 1 noon market, 2 long afternoon, 3 dusk, 4 noir.

// Where auto-compact fires until the town has seen it happen. The engine can report
// a later point than the one it compacts at (967k reported, about 367k in practice),
// and then the story would never get past noon.
export const USUAL_COMPACT = 367_000

// The token count at which the story reaches 100: where the window really ends.
// `reported` is the engine's own figure, undefined when auto-compact is off.
// `seen` is where auto-compact last fired in a window this size.
export function fullAt(window: number, reported: number | undefined, seen: number | undefined): number {
  if (reported === undefined) {
    return window
  }

  return Math.min(window, seen ?? Math.min(reported, USUAL_COMPACT))
}

export function storyOf(tokens: number, full: number): number {
  return Math.min(100, Math.round((tokens / full) * 1000) / 10)
}

export const STAGE_NAMES = ['The meadow', 'Noon in the market', 'The long afternoon', 'Dusk', 'Noir']
export const STATUS_WORDS = ['meadow', 'noon', 'afternoon', 'dusk', 'noir']

export function stageIdx(p: number): number {
  return p < 25 ? 0 : p < 55 ? 1 : p < 75 ? 2 : p < 90 ? 3 : 4
}

export type Who = {
  id: string
  name: string
  role: string
  from: number // story percent at which they are on screen
  until: number // story percent at which they leave for the night
  motives: [string, string, string, string, string]
  day: string[] // what they say when the work makes a noise, by day
  night: string[] // and by night
}

export const CAST: Who[] = [
  {
    id: 'sami',
    name: 'Sami',
    role: 'kite child',
    from: 0,
    until: 30,
    motives: [
      'Flying a kite that wants to be somewhere else.',
      'Up in the hills; the kite is a dot now.',
      '',
      '',
      '',
    ],
    day: ['Sami holds the string tighter.', 'Sami says it was the wind, not him.'],
    night: [],
  },
  {
    id: 'idris',
    name: 'Old Idris',
    role: 'shepherd',
    from: 0,
    until: 30,
    motives: [
      'Herding three sheep. One of them wants the flowers.',
      'Counting sheep in the hills. Three. Always three.',
      '',
      '',
      '',
    ],
    day: ['Idris leans on his staff and does not hurry.', 'Idris mutters at the rogue sheep.'],
    night: [],
  },
  {
    id: 'yusuf',
    name: 'Yusuf',
    role: 'baker',
    from: 24,
    until: 83,
    motives: [
      '',
      'Rushing loaves from the oven to the stall. Every pause costs him a customer.',
      'Nearly sold out. Has not sat down since dawn.',
      'Shutting the stall and counting the coins twice.',
      'Night shift. Oven light on, last loaf on the sill.',
    ],
    day: ['Yusuf checks the loaves. All still loaves.', 'Yusuf swears the oven is late.'],
    night: ['A window glows orange. Yusuf is kneading, on principle.', 'Yusuf leaves a loaf on the sill for nobody.'],
  },
  {
    id: 'layla',
    name: 'Layla',
    role: 'water carrier',
    from: 24,
    until: 76,
    motives: [
      '',
      'Third trip to the well. The jar gets heavier every time.',
      'Quicker steps. She wants to be home before the lamps.',
      'Home, feet in a basin.',
      'Asleep. The jar is on the doorstep, full.',
    ],
    day: ['Layla shifts the jar and keeps walking.', 'Layla has opinions about the well rope.'],
    night: ['Somewhere a jar is set down, gently.'],
  },
  {
    id: 'karim',
    name: 'Karim',
    role: 'cloth merchant',
    from: 24,
    until: 80,
    motives: [
      '',
      'Pushing the blue silk at anyone who slows down.',
      'Dropping the price, quietly.',
      'Packing the silk away, wounded.',
      'Dreaming of one buyer for the blue silk.',
    ],
    day: ['Karim holds up the blue silk. Again.', 'Karim names a price, then a lower price.'],
    night: ['Karim talks in his sleep about silk.'],
  },
  {
    id: 'faris',
    name: 'Ibn Faris',
    role: 'scholar',
    from: 24,
    until: 87,
    motives: [
      '',
      'Walking to the library, reading as he goes. He will walk into something.',
      'Late for his own lecture. Pretends he is not.',
      'Settled in the library with one candle.',
      'Still reading. His window is the last lit one.',
    ],
    day: ['Ibn Faris turns a page and nearly meets a wall.', 'Ibn Faris quotes someone, wrongly.'],
    night: ['A page turns behind a lit window.', 'Ibn Faris reads the same line a third time.'],
  },
  {
    id: 'tariq',
    name: 'Tariq',
    role: 'camel driver',
    from: 26,
    until: 66,
    motives: [
      '',
      'The caravan must reach the caravanserai before the heat breaks.',
      'The camel has opinions about the pace.',
      'Arrived. Both of them ate.',
      'The camel sleeps in the alley. Tariq owes it an apology.',
    ],
    day: ['The camel looks at Tariq. Tariq looks at the road.', 'Tariq promises the camel a date.'],
    night: ['A camel sighs in the dark.'],
  },
  {
    id: 'dunya',
    name: 'Dunya',
    role: 'child, and a cat',
    from: 24,
    until: 72,
    motives: [
      '',
      'Chasing a cat that owes her nothing.',
      'Still chasing. The cat is winning.',
      'Called home. The cat is outside, victorious.',
      'Asleep. The cat is on the fire escape, smug.',
    ],
    day: ['Dunya almost has the cat.', 'The cat takes the corner. Dunya does not.'],
    night: ['Two green eyes blink on the fire escape.'],
  },
  {
    id: 'bilal',
    name: 'Bilal',
    role: 'guard',
    from: 24,
    until: 100,
    motives: [
      '',
      'Pacing the wall. His helmet is two sizes too big.',
      'Watching the crowd for the one who is stealing.',
      'Lighting the torches. Wants his shift over.',
      'Night patrol, with a flashlight. Anachronistic, and he knows it.',
    ],
    day: ['Bilal squints at the crowd. Nothing. Everything.', 'Bilal adjusts the helmet. It does not help.'],
    night: ['A flashlight sweeps the alley and finds a wall.', 'Bilal clears his throat to sound busy.'],
  },
  {
    id: 'nabil',
    name: 'Nabil',
    role: 'pickpocket',
    from: 24,
    until: 100,
    motives: [
      '',
      'Studying the scholar, who is easy prey.',
      'Two steps behind the scholar. Patient.',
      'Dusk is his favourite hour.',
      'Creeping along the alley wall, freezing whenever the light sweeps.',
    ],
    day: ['Nabil examines a stall with great innocence.', 'Nabil is definitely just walking.'],
    night: ['Something moves along the wall and stops.', 'Nabil holds his breath, and his own pocket.'],
  },
  {
    id: 'haroun',
    name: 'Haroun',
    role: 'lamplighter',
    from: 66,
    until: 90,
    motives: [
      '',
      '',
      'Lighting the lamps, one by one, left to right.',
      'Last lamp. He walks home slowly.',
      '',
    ],
    day: ['Haroun lifts his pole to another lamp.'],
    night: [],
  },
  {
    id: 'hakim',
    name: 'Hakim',
    role: 'watchman',
    from: 90,
    until: 101,
    motives: [
      '',
      '',
      '',
      '',
      'Smokes under the streetlight. The ember is the clock.',
    ],
    day: [],
    night: [
      'Hakim exhales. It does not help.',
      'Hakim checks the cigarette. Shorter. Always shorter.',
      'Hakim has seen windows this full before.',
    ],
  },
]

export function isOnScreen(w: Who, p: number): boolean {
  return p >= w.from && p < w.until
}

export function motiveOf(w: Who, p: number): string {
  const s = stageIdx(p)
  for (let i = s; i >= 0; i--) {
    if (w.motives[i] !== '') {
      return w.motives[i]
    }
  }
  return w.motives.find(m => m !== '') ?? ''
}

export const STAGE_LINES = [
  '',
  'The wind drops. A city is standing where the meadow was, and nobody mentions it.',
  'The shadows lengthen. Everyone walks a little faster.',
  'The lamps come on and the crowd thins.',
  'The street empties. Somewhere, a match is struck.',
]

export const DAWN_LINE = 'Morning again. Somebody has swept the street and nobody remembers the night.'

// What the work sounds like from inside the town.
const DAY_SOUNDS: Record<string, string> = {
  Bash: 'A clatter from the forge.',
  Read: 'Someone unrolls a scroll.',
  Edit: 'A tile is chiselled.',
  Write: 'Ink is spilled.',
  Grep: 'A rider asks around the souk.',
  Glob: 'Footsteps on the stairs.',
  WebSearch: 'A rider returns from the road.',
  WebFetch: 'A rider returns from the road.',
  Agent: 'A new apprentice arrives.',
}
const NIGHT_SOUNDS: Record<string, string> = {
  Bash: 'A shutter slams.',
  Read: 'A page turns behind a window.',
  Edit: 'A pencil scratches.',
  Write: 'A typewriter, two floors up.',
  Grep: 'A phone rings in the dark.',
  Glob: 'Footsteps, then none.',
  WebSearch: 'A car idles at the corner.',
  WebFetch: 'A car idles at the corner.',
  Agent: 'A door clicks shut somewhere.',
}

export function soundOf(tool: string, p: number): string {
  const night = stageIdx(p) >= 3
  const table = night ? NIGHT_SOUNDS : DAY_SOUNDS
  return table[tool] ?? (night ? 'Rain on a tin roof.' : 'The bell rings once.')
}

export type TownEvent = {
  id: string
  min: number
  max: number
  dur: number // seconds the picture lasts; 0 is a line of text only
  lines: string[]
  who: string
}

export const EVENTS: TownEvent[] = [
  { id: 'gust', min: 0, max: 30, dur: 9, who: 'The wind', lines: ['A gust crosses the meadow and every flower bows at once.'] },
  { id: 'pigeons', min: 26, max: 78, dur: 6, who: 'The square', lines: ['Pigeons burst out of the square. Nobody saw why.'] },
  { id: 'melons', min: 28, max: 74, dur: 11, who: 'The market', lines: ['A melon cart tips. The melons go downhill with great purpose.'] },
  { id: 'shower', min: 10, max: 84, dur: 14, who: 'The sky', lines: ['A shower passes over, then thinks better of it.'] },
  { id: 'lanterns', min: 66, max: 88, dur: 16, who: 'The rooftops', lines: ['Someone is releasing lanterns from a roof. It is not a festival.'] },
  { id: 'blackout', min: 90, max: 100, dur: 5, who: 'The streetlight', lines: ['The streetlight dies. The ember is the only light.'] },
  { id: 'thunder', min: 88, max: 100, dur: 6, who: 'The sky', lines: ['Thunder. The alley lights up for a second, and everyone in it freezes.'] },
  {
    id: 'monologue',
    min: 90,
    max: 100,
    dur: 0,
    who: 'Hakim',
    lines: [
      'The window was nearly full when she walked in. They always are.',
      'I have seen contexts like this. They end the same way: with a summary.',
      'Cigarette is down to the filter. So is the budget.',
      'Somebody had to compact. It was never going to be the cat.',
    ],
  },
]
