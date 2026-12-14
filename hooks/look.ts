import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// One colour set per stage of the day, in both modes. The app keeps the person's
// own light or dark, so a session matches the pages the mod cannot paint, such as
// Projects. The stage shows as a tint on top of that mode.
type Half = {
  s: [string, string, string, string?]
  text: [string, string, string]
}

type Pal = {
  label: string
  light: Half
  dark: Half
  accent: string
}

const PALS: Pal[] = [
  {
    label: 'Meadow',
    light: { s: ['#e4eed6', '#edf4e2', '#f6faee'], text: ['#1d2a18', '#3a4a33', '#4d5e45'] },
    dark: { s: ['#171c15', '#1e241b', '#252c21', '#293125'], text: ['#e9efe3', '#c6cfbd', '#a3ad99'] },
    accent: '#2f7a5a',
  },
  {
    label: 'Noon',
    light: { s: ['#ecdcba', '#f3e6c8', '#faf1dc'], text: ['#2a2013', '#51412a', '#65553a'] },
    dark: { s: ['#1d1a13', '#252118', '#2d281e', '#322c21'], text: ['#f2ebdc', '#d2c8b2', '#aea38c'] },
    accent: '#1d6f78',
  },
  {
    label: 'Afternoon',
    light: { s: ['#e6c694', '#eed3a6', '#f5e1ba'], text: ['#2b1c0e', '#573d20', '#6a4b2b'] },
    dark: { s: ['#1f1812', '#281f18', '#31261e', '#362a21'], text: ['#f4e8da', '#d6c4b0', '#b19f8b'] },
    accent: '#a2492b',
  },
  {
    label: 'Dusk',
    light: { s: ['#e6dfe8', '#eee8f0', '#f7f3f8'], text: ['#241e2c', '#463d50', '#594f63'] },
    dark: { s: ['#1d1a2b', '#262238', '#2f2a44', '#34304a'], text: ['#f0e6ec', '#cfc3cd', '#ab9fae'] },
    accent: '#e08a4a',
  },
  {
    label: 'Noir',
    light: { s: ['#e2e2df', '#ebebe8', '#f5f5f3'], text: ['#1b1c1e', '#3d3e41', '#515255'] },
    dark: { s: ['#101114', '#17181c', '#1e1f24', '#232429'], text: ['#ecebe6', '#c3c2bc', '#9f9e98'] },
    accent: '#e0a23a',
  },
]

function grayOf(half: Half) {
  const anchors: Record<string, string> = {
    'surface-0': half.s[0],
    'surface-1': half.s[1],
    'surface-2': half.s[2],
    'text-primary': half.text[0],
    'text-secondary': half.text[1],
    'text-muted': half.text[2],
  }
  if (half.s[3] !== undefined) {
    anchors['surface-3'] = half.s[3]
  }
  return { gray: { anchors } } as never
}

export function buildLooks(): { looks: ThemeSetArgs[]; problems: string[] } {
  const problems: string[] = []
  const looks = PALS.map(pal => {
    const { theme, problems: found } = makeColors({
      label: `Context town: ${pal.label}`,
      roles: { accent: pal.accent, danger: '#b8433a', success: '#4a8a3a', warning: '#a8741a', pro: '#7a58a0' },
      light: grayOf(pal.light),
      dark: grayOf(pal.dark),
    })
    problems.push(...found.filter(line => line.startsWith("Desktop won't paint")))
    const look: ThemeSetArgs = {
      colors: theme,
      backdrop: { scene: 'town', glass: { blur: 14, opacity: 0.7 } },
    }

    return look
  })

  return { looks, problems }
}
