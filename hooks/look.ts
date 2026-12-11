import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// One colour set per stage of the day. The scene itself is graded continuously;
// these step the app's own surfaces (and light or dark) to match.
type Pal = {
  label: string
  mode: 'light' | 'dark'
  s: [string, string, string, string?]
  text: [string, string, string]
  accent: string
}

const PALS: Pal[] = [
  { label: 'Meadow', mode: 'light', s: ['#e4eed6', '#edf4e2', '#f6faee'], text: ['#1d2a18', '#3a4a33', '#4d5e45'], accent: '#2f7a5a' },
  { label: 'Noon', mode: 'light', s: ['#ecdcba', '#f3e6c8', '#faf1dc'], text: ['#2a2013', '#51412a', '#65553a'], accent: '#1d6f78' },
  { label: 'Afternoon', mode: 'light', s: ['#e6c694', '#eed3a6', '#f5e1ba'], text: ['#2b1c0e', '#573d20', '#6a4b2b'], accent: '#a2492b' },
  { label: 'Dusk', mode: 'dark', s: ['#1d1a2b', '#262238', '#2f2a44', '#34304a'], text: ['#f0e6ec', '#cfc3cd', '#ab9fae'], accent: '#e08a4a' },
  { label: 'Noir', mode: 'dark', s: ['#101114', '#17181c', '#1e1f24', '#232429'], text: ['#ecebe6', '#c3c2bc', '#9f9e98'], accent: '#e0a23a' },
]

export function buildLooks(): { looks: ThemeSetArgs[]; problems: string[] } {
  const problems: string[] = []
  const looks = PALS.map(pal => {
    const anchors: Record<string, string> = {
      'surface-0': pal.s[0],
      'surface-1': pal.s[1],
      'surface-2': pal.s[2],
      'text-primary': pal.text[0],
      'text-secondary': pal.text[1],
      'text-muted': pal.text[2],
    }
    if (pal.s[3] !== undefined) {
      anchors['surface-3'] = pal.s[3]
    }
    const mode = { gray: { anchors } } as never
    const { theme, problems: found } = makeColors({
      label: `Context town: ${pal.label}`,
      only: pal.mode,
      roles: { accent: pal.accent, danger: '#b8433a', success: '#4a8a3a', warning: '#a8741a', pro: '#7a58a0' },
      [pal.mode]: mode,
    })
    problems.push(...found.filter(line => line.startsWith("Desktop won't paint")))
    const look: ThemeSetArgs = {
      colors: theme,
      overrideColorScheme: pal.mode,
      backdrop: { scene: 'town', glass: { blur: 14, tint: pal.s[0], opacity: 0.7 } },
    }

    return look
  })

  return { looks, problems }
}
