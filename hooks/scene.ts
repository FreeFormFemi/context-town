// The scene: one SVG, 320 by 180, redrawn as the story percent moves.
// Three layers (meadow, market, alley) dissolve into each other; sky, light and
// saturation are graded continuously. Pure vector, CSS animation only.

export type Ev = { id: string; start: number } | null
type Pt = [number, number]

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const fade = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
const r1 = (n: number) => Math.round(n * 10) / 10
const mod = (n: number, m: number) => ((n % m) + m) % m

function rgb(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
}
function hex(v: number[]): string {
  return '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('')
}
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a)
  const B = rgb(b)
  return hex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)])
}
function rampC(p: number, stops: [number, string][]): string {
  if (p <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [p0, c0] = stops[i - 1]
      const [p1, c1] = stops[i]
      return mix(c0, c1, (p - p0) / (p1 - p0))
    }
  }
  return stops[stops.length - 1][1]
}
function rampN(p: number, stops: [number, number][]): number {
  if (p <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [p0, v0] = stops[i - 1]
      const [p1, v1] = stops[i]
      return lerp(v0, v1, (p - p0) / (p1 - p0))
    }
  }
  return stops[stops.length - 1][1]
}
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
const rect = (x: number, y: number, w: number, h: number, f: string, extra = '') =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${f}"${extra}/>`

// Colour grading: the one table that sets the mood of the whole picture.
const SKY_TOP: [number, string][] = [[0, '#8fc7e8'], [20, '#7cbfe8'], [42, '#4aa6df'], [60, '#6aaed0'], [72, '#e8a060'], [82, '#6a4a86'], [90, '#241f3a'], [100, '#0b0c10']]
const SKY_BOT: [number, string][] = [[0, '#e6f1e0'], [20, '#eaf4e4'], [42, '#f6e8c0'], [60, '#f8d9a0'], [72, '#f6c27a'], [82, '#e07a5a'], [90, '#4a3a5a'], [100, '#16171c']]
const SAT: [number, number][] = [[0, 1], [62, 1], [80, 0.85], [90, 0.4], [100, 0.04]]
const WALL: [number, string][] = [[0, '#e2c28c'], [62, '#e0b884'], [72, '#d99a5e'], [82, '#7a5a72'], [90, '#34324a']]
const SHADE: [number, string][] = [[0, '#c9a46f'], [62, '#c4986a'], [72, '#b87a46'], [82, '#5a4259'], [90, '#262438']]
const DOME: [number, string][] = [[0, '#2e8f90'], [70, '#3a8a82'], [82, '#3a4a78'], [90, '#242a48']]
const STREET: [number, string][] = [[0, '#d8bb86'], [62, '#d2b07c'], [72, '#c9965f'], [82, '#5a4560'], [90, '#2a2838']]
const CLOUD: [number, string][] = [[0, '#ffffff'], [55, '#ffffff'], [70, '#ffd9b0'], [80, '#b78aa8'], [90, '#3a3350']]
const TINT_C: [number, string][] = [[0, '#ffffff'], [62, '#ffffff'], [70, '#ff9a3c'], [80, '#7a3a8a'], [90, '#0a1020']]
const TINT_A: [number, number][] = [[0, 0], [62, 0], [70, 0.1], [80, 0.16], [90, 0.3], [100, 0.3]]

// A walker follows `pts` (percent of the cycle, x) in `dur` seconds on a line at y.
// The body is drawn facing right; the mirrored copy shows while it walks left.
function walker(
  id: string,
  pts: Pt[],
  dur: number,
  y: number,
  body: string,
  now: number,
  lag = 0,
  bob = 'bob',
): { css: string; svg: string } {
  const n = pts.length
  const face: number[] = []
  let last = 1
  for (let i = 0; i < n; i++) {
    const d = i === n - 1 ? 0 : Math.sign(pts[i + 1][1] - pts[i][1])
    if (d !== 0) last = d
    face.push(last)
  }
  const mv = pts.map(([k, x]) => `${k}%{transform:translate(${r1(x)}px,${y}px)}`).join('')
  const fa = pts.map(([k], i) => `${k}%{opacity:${face[i] > 0 ? 1 : 0}}`).join('')
  const fb = pts.map(([k], i) => `${k}%{opacity:${face[i] > 0 ? 0 : 1}}`).join('')
  const ph = `animation-delay:${r1(-mod(now / 1000 - lag, dur))}s`
  const css =
    `@keyframes ${id}{${mv}}@keyframes ${id}a{${fa}}@keyframes ${id}b{${fb}}` +
    `.${id}{animation:${id} ${dur}s linear infinite;${ph}}` +
    `.${id}a{animation:${id}a ${dur}s step-end infinite;${ph}}` +
    `.${id}b{animation:${id}b ${dur}s step-end infinite;${ph}}`
  const svg =
    `<g class="${id}"><g class="${bob}"><g class="${id}a">${body}</g>` +
    `<g class="${id}b" transform="scale(-1 1)">${body}</g></g></g>`
  return { css, svg }
}

type Look = {
  robe: string
  trim?: string
  skin: string
  hat?: 'turban' | 'fez' | 'cap' | 'helmet' | 'fedora' | 'hood'
  hatC?: string
  prop?: 'tray' | 'jar' | 'scroll' | 'cloth' | 'staff' | 'spear' | 'pole'
  s?: number
}

// A person, feet at 0,0, facing right. Low bit on purpose.
function fig(l: Look): string {
  const leg = mix(l.robe, '#000000', 0.45)
  let o = rect(-4, -0.4, 8, 1.2, '#000000', ' opacity=".16"')
  o += rect(-2, -3, 1.6, 3, leg) + rect(0.5, -3, 1.6, 3, leg)
  o += rect(-3, -10, 6, 7.5, l.robe)
  if (l.trim) o += rect(-3, -6, 6, 1, l.trim)
  o += rect(1.2, -9, 1.6, 4, mix(l.robe, '#000000', 0.15))
  o += rect(-2, -14, 4, 4, l.skin) + rect(0.9, -12.7, 0.8, 0.8, '#2a1a10')
  const c = l.hatC ?? '#aa3322'
  switch (l.hat) {
    case 'turban':
      o += rect(-2.7, -16.3, 5.4, 2.7, c) + rect(-1, -16.3, 1.4, 1, mix(c, '#ffffff', 0.35))
      break
    case 'fez':
      o += rect(-2, -17.2, 4, 3.2, c) + rect(-0.4, -18.2, 0.8, 1, '#222222')
      break
    case 'cap':
      o += rect(-2.4, -15.8, 4.8, 2, c) + rect(1.6, -14.6, 1.8, 0.7, c)
      break
    case 'helmet':
      o += rect(-3, -16.6, 6, 3.2, c) + rect(-0.5, -18.6, 1, 2, '#c33a2a')
      break
    case 'fedora':
      o += rect(-3.8, -14.7, 7.6, 1, c) + rect(-2.2, -17.2, 4.4, 2.6, c)
      break
    case 'hood':
      o += rect(-2.8, -15.6, 5.6, 4.6, c)
      break
    default:
      break
  }
  switch (l.prop) {
    case 'tray':
      o += rect(-4.5, -19.4, 9, 1, '#7a4a22') + rect(-3.5, -20.8, 2.4, 1.5, '#d9a55a') + rect(-0.8, -20.8, 2.4, 1.5, '#e8b86a') + rect(2, -20.8, 2.2, 1.5, '#d9a55a')
      break
    case 'jar':
      o += rect(-1.9, -20.4, 3.8, 3.8, '#b8643a') + rect(-1, -22, 2, 1.7, '#a05430')
      break
    case 'scroll':
      o += rect(2.4, -8.6, 3.4, 1.4, '#f2e6c4') + rect(2.1, -8.8, 0.7, 1.8, '#a08050') + rect(5.4, -8.8, 0.7, 1.8, '#a08050')
      break
    case 'cloth':
      o += rect(2.2, -11, 2.6, 5.5, '#2f6fb0') + rect(2.2, -9, 2.6, 0.8, '#e8c040')
      break
    case 'staff':
      o += rect(3.6, -18, 0.8, 18, '#7a5430')
      break
    case 'spear':
      o += rect(3.6, -23, 0.7, 23, '#7a5430') + rect(3.3, -25.2, 1.3, 2.4, '#cfd3d8')
      break
    case 'pole':
      o += rect(3, -21, 0.7, 21, '#6a4a2a') + rect(2.4, -23, 1.9, 2, '#ffc24a')
      break
    default:
      break
  }
  return l.s ? `<g transform="scale(${l.s})">${o}</g>` : o
}

function camel(): string {
  const c = '#b88a52'
  const d = '#8a6236'
  let o = rect(-9, -0.4, 18, 1.2, '#000000', ' opacity=".16"')
  o += rect(-7, -5, 1.6, 5, d) + rect(-3.6, -5, 1.6, 5, d) + rect(2.6, -5, 1.6, 5, d) + rect(6, -5, 1.6, 5, d)
  o += rect(-8.4, -12, 17, 7.5, c) + rect(-3, -16, 4.6, 4, c)
  o += rect(7.6, -14, 2.4, 6, c) + rect(8.6, -17, 4.4, 3, c) + rect(11.2, -15.6, 2, 1.6, d) + rect(10.4, -16.4, 0.8, 0.8, '#2a1a10')
  o += rect(-9.4, -11, 1.4, 5, d) + rect(-4, -13.6, 7, 1.6, '#a83a30') + rect(-3, -14.8, 5, 1.4, '#2f6fb0')
  return o
}

function sheep(): string {
  return (
    rect(-3, -0.3, 6, 1, '#000000', ' opacity=".14"') +
    rect(-2, -2, 0.9, 2, '#4a4036') + rect(1, -2, 0.9, 2, '#4a4036') +
    rect(-3, -5, 6, 3.4, '#f4f1e8') + rect(-2, -5.8, 4, 1, '#ffffff') +
    `<g class="gz">${rect(2.6, -5, 2.4, 2.4, '#3a3028')}</g>`
  )
}

function cat(): string {
  return (
    rect(-2.4, -2.4, 4.8, 2.4, '#3a3a3a') + rect(1.6, -3.6, 2.4, 2.4, '#3a3a3a') +
    rect(1.8, -4.4, 0.7, 1, '#3a3a3a') + rect(3.2, -4.4, 0.7, 1, '#3a3a3a') +
    rect(-3.8, -3.6, 1.4, 0.7, '#3a3a3a') + rect(-4.6, -4.4, 0.8, 1.2, '#3a3a3a')
  )
}

const BASE_CSS =
  '.bob{animation:bob .55s step-end infinite}.bs{animation:bob .9s step-end infinite}.bf{animation:bob .32s step-end infinite}' +
  '@keyframes bob{0%{transform:translateY(0)}50%{transform:translateY(-0.8px)}}' +
  '.sw{animation:sw 1.7s step-end infinite}@keyframes sw{0%{transform:translateX(0)}50%{transform:translateX(0.9px)}}' +
  '.gz{animation:gz 3.2s step-end infinite}@keyframes gz{0%{transform:translateY(0)}50%{transform:translateY(1.4px)}}' +
  '.wd{animation:wd 5s linear infinite}@keyframes wd{0%{transform:translateX(-50px)}100%{transform:translateX(380px)}}' +
  '.wf{animation:wd 1.7s linear infinite}' +
  '.cl{animation:cl 120s linear infinite}@keyframes cl{0%{transform:translateX(-50px)}100%{transform:translateX(370px)}}' +
  '.fl{animation:fl .5s step-end infinite}@keyframes fl{0%{opacity:1}50%{opacity:.45}}' +
  '.fk{animation:fk 3s step-end infinite}@keyframes fk{0%{opacity:1}12%{opacity:.5}20%{opacity:1}55%{opacity:.8}70%{opacity:1}}' +
  '.sm{animation:sm 4s linear infinite}@keyframes sm{0%{transform:translate(0,0);opacity:.7}100%{transform:translate(3px,-16px);opacity:0}}' +
  '.pu{animation:pu 1.4s step-end infinite}@keyframes pu{0%{opacity:1}50%{opacity:.35}}' +
  '.kt{animation:kt 2.2s step-end infinite}@keyframes kt{0%{transform:translateY(0)}50%{transform:translateY(-2px)}}' +
  '.bw{animation:bw .4s step-end infinite}@keyframes bw{0%{transform:translateY(0)}50%{transform:translateY(0.9px)}}' +
  '.rn{animation:rn .55s linear infinite}.rn2{animation:rn .8s linear infinite}@keyframes rn{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-20}}' +
  '.nb{animation:nb 7s step-end infinite}@keyframes nb{0%{opacity:1}30%{opacity:.2}32%{opacity:1}60%{opacity:.6}62%{opacity:1}85%{opacity:.1}86%{opacity:1}}' +
  '.eyes{animation:ey 6s step-end infinite}@keyframes ey{0%{opacity:1}90%{opacity:0}94%{opacity:1}}' +
  '.nod{animation:nod 3.4s step-end infinite}@keyframes nod{0%{transform:translateY(0)}50%{transform:translateY(1px)}}' +
  '.knead{animation:kn .8s step-end infinite}@keyframes kn{0%{transform:translateX(0)}50%{transform:translateX(2px)}}' +
  '.tail{animation:tl 2.6s step-end infinite}@keyframes tl{0%{transform:translateY(0)}50%{transform:translateY(-1.2px)}}' +
  '.grain{animation:gr .25s step-end infinite}@keyframes gr{0%{opacity:.03}50%{opacity:.08}}'

const GUST = (n: number, now: number) => {
  const r = rng(n)
  let s = ''
  for (let i = 0; i < 5; i++) {
    s += `<g class="wd" style="animation-delay:${r1(-mod(now / 1000 + i * 1.1, 5))}s">${rect(0, 20 + r() * 110, 12 + r() * 14, 0.7, '#ffffff', ' opacity=".7"')}</g>`
  }
  return s
}

function sky(p: number, now: number): string {
  const top = rampC(p, SKY_TOP)
  const bot = rampC(p, SKY_BOT)
  let s =
    `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".78" stop-color="${bot}"/></linearGradient>` +
    `<rect width="320" height="180" fill="url(#sk)"/>`
  const starA = fade(p, 76, 90)
  if (starA > 0.02) {
    const r = rng(7)
    s += `<g opacity="${r1(starA)}">`
    for (let i = 0; i < 34; i++) {
      s += rect(r() * 320, r() * 86, 1, 1, '#ffffff', i % 5 === 0 ? ' class="pu"' : ' opacity=".8"')
    }
    s += '</g>'
  }
  const t = clamp(p / 84)
  const sunA = 1 - fade(p, 82, 88)
  if (sunA > 0.02) {
    const sx = lerp(40, 285, t)
    const sy = 104 - 80 * Math.sin(Math.PI * t)
    const sc = rampC(p, [[0, '#fff6c0'], [60, '#fff2a8'], [72, '#ffb347'], [84, '#ff6a3a']])
    s +=
      `<g opacity="${r1(sunA)}" transform="translate(${r1(sx)} ${r1(sy)})">` +
      `<defs><radialGradient id="gs"><stop offset="0" stop-color="${sc}" stop-opacity=".5"/><stop offset="1" stop-color="${sc}" stop-opacity="0"/></radialGradient></defs><circle r="17" fill="url(#gs)"/>` +
      rect(-7, -5, 14, 10, sc) + rect(-5, -7, 10, 14, sc) + rect(-6, -6, 12, 12, sc) +
      '</g>'
  }
  const moonA = fade(p, 84, 92)
  if (moonA > 0.02) {
    s +=
      `<g opacity="${r1(moonA)}" transform="translate(164 32)">` +
      `<defs><radialGradient id="gm"><stop offset="0" stop-color="#e9e6d6" stop-opacity=".35"/><stop offset="1" stop-color="#e9e6d6" stop-opacity="0"/></radialGradient></defs><circle r="14" fill="url(#gm)"/>` +
      rect(-5, -4, 10, 8, '#e9e6d6') + rect(-4, -5, 8, 10, '#e9e6d6') +
      rect(-2, -5, 8, 10, top) + rect(0, -4, 7, 8, top) +
      '</g>'
  }
  const cloudC = rampC(p, CLOUD)
  const cloudA = p < 80 ? 0.95 : 0.95 * (1 - fade(p, 80, 96))
  if (cloudA > 0.02) {
    const r = rng(11)
    s += `<g fill="${cloudC}" opacity="${r1(cloudA)}">`
    for (let i = 0; i < 5; i++) {
      const dur = 120 + i * 16
      const y = 12 + r() * 46
      const ph = r1(-mod(now / 1000 + i * 29, dur))
      s +=
        `<g class="cl" style="animation-duration:${dur}s;animation-delay:${ph}s"><g transform="translate(0 ${r1(y)})">` +
        rect(0, 5, 24, 4, cloudC) + rect(4, 1, 12, 5, cloudC) + rect(13, 3, 9, 4, cloudC) +
        '</g></g>'
    }
    s += '</g>'
  }
  return s
}

function meadow(p: number, now: number, op: number): { css: string; svg: string } {
  let css = ''
  let s = `<g opacity="${r1(op)}">`
  s += `<path d="M0 118 Q60 96 120 112 T240 106 T320 114 V180 H0Z" fill="#a6cf92"/>`
  s += `<path d="M0 132 Q80 116 160 130 T320 126 V180 H0Z" fill="#86bb74"/>`
  s += rect(0, 146, 320, 34, '#6aa65a')
  const r = rng(3)
  for (let i = 0; i < (op > 0.5 ? 34 : 14); i++) {
    s += rect(r() * 316, 138 + r() * 40, 2 + r() * 2, 1, i % 2 ? '#5a9a4a' : '#7ab86a')
  }
  const heads = ['#f2c94c', '#e86a8a', '#ffffff', '#b58be0', '#ff8a4a']
  for (let i = 0; i < (op > 0.5 ? 20 : 9); i++) {
    const x = 6 + r() * 308
    const y = 150 + r() * 26
    const h = 4 + r() * 3
    s += rect(x, y - h, 0.8, h, '#3f7d3a')
    s += `<g class="sw" style="animation-delay:${r1(-mod(now / 1000 + i * 0.37, 1.7))}s">${rect(x - 1, y - h - 2.4, 2.8, 2.8, heads[i % 5])}${rect(x - 0.1, y - h - 1.5, 1, 1, '#fff2a0')}</g>`
  }
  s += GUST(5, now)

  const sami = walker(
    'sm1',
    [[0, 30], [18, 90], [30, 140], [48, 232], [62, 196], [78, 120], [100, 30]],
    26,
    158,
    fig({ robe: '#d65a3a', trim: '#f2e6c4', skin: '#c68a5a', hat: 'cap', hatC: '#2f6fb0', s: 0.82 }) +
      `<line x1="2" y1="-9" x2="13" y2="-31" stroke="#ffffff" stroke-width="0.4" opacity=".7"/>` +
      `<g class="kt"><path d="M13 -38 L16.5 -33 L13 -27 L9.5 -33Z" fill="#e8504a"/>${rect(12.7, -27, 0.6, 3, '#ffffff')}${rect(12.2, -24, 1.6, 0.8, '#e8504a')}</g>`,
    now,
    0,
    'bf',
  )
  const idris = walker(
    'id1',
    [[0, 206], [30, 156], [50, 156], [80, 236], [100, 206]],
    70,
    150,
    fig({ robe: '#8a6a44', trim: '#d8c8a0', skin: '#b87a52', hat: 'turban', hatC: '#e8e0cc', prop: 'staff' }),
    now,
    0,
    'bs',
  )
  const flock: { css: string; svg: string }[] = []
  const sheepPaths: Pt[][] = [
    [[0, 190], [30, 140], [50, 146], [80, 220], [100, 190]],
    [[0, 218], [34, 164], [54, 170], [82, 244], [100, 218]],
    [[0, 100], [35, 58], [60, 58], [88, 110], [100, 100]],
  ]
  sheepPaths.forEach((pts, i) => {
    flock.push(walker(`sh${i}`, pts, 70 + i * 4, 152 + i * 3, sheep(), now, i * 3, 'bs'))
  })
  const parts = [...flock, idris, sami]
  parts.forEach(w => {
    css += w.css
    s += w.svg
  })
  const bf = [[60, 80, 3.3], [160, 70, 4.1], [250, 92, 2.9]]
  bf.forEach(([x, y, d], i) => {
    const id = `bt${i}`
    css +=
      `@keyframes ${id}{0%{transform:translate(${x}px,${y}px)}25%{transform:translate(${x + 30}px,${y - 12}px)}50%{transform:translate(${x + 14}px,${y + 18}px)}75%{transform:translate(${x - 20}px,${y - 6}px)}100%{transform:translate(${x}px,${y}px)}}` +
      `.${id}{animation:${id} ${d * 5}s linear infinite;animation-delay:${r1(-mod(now / 1000, d * 5))}s}`
    s += `<g class="${id}"><g class="bw">${rect(-1.6, -1, 1.4, 1.6, '#f5a623')}${rect(0.2, -1, 1.4, 1.6, '#f5a623')}${rect(-0.2, 0, 0.5, 1.2, '#3a2a1a')}</g></g>`
  })
  s += '</g>'
  return { css, svg: s }
}

type Bld = { x: number; w: number; h: number; k: 'bake' | 'minaret' | 'dome' | 'flat' | 'lib' | 'gate' }
const BLDG: Bld[] = [
  { x: -2, w: 40, h: 46, k: 'bake' },
  { x: 38, w: 11, h: 92, k: 'minaret' },
  { x: 49, w: 42, h: 54, k: 'dome' },
  { x: 91, w: 28, h: 40, k: 'flat' },
  { x: 119, w: 26, h: 62, k: 'flat' },
  { x: 145, w: 46, h: 50, k: 'dome' },
  { x: 191, w: 11, h: 86, k: 'minaret' },
  { x: 202, w: 44, h: 56, k: 'lib' },
  { x: 246, w: 76, h: 44, k: 'gate' },
]

function market(p: number, now: number, op: number): { css: string; svg: string } {
  const wall = rampC(p, WALL)
  const shade = rampC(p, SHADE)
  const dome = rampC(p, DOME)
  const dark = '#4a3320'
  const lit = '#ffd27a'
  let css = ''
  let s = `<g opacity="${r1(op)}">`
  let wi = 0
  const win = (x: number, y: number, w = 3.6, h = 6) => {
    const a = fade(p, 72 + ((wi * 1.9) % 11), 76 + ((wi * 1.9) % 11))
    wi++
    return rect(x, y, w, h, mix(dark, lit, a)) + rect(x, y - 1.2, w, 1.2, mix(dark, lit, a))
  }
  s += rect(0, 120, 320, 30, shade, ' opacity=".5"')
  BLDG.forEach(b => {
    const top = 140 - b.h
    s += rect(b.x, top, b.w, b.h + 6, wall) + rect(b.x + b.w - 5, top, 5, b.h + 6, shade)
    if (b.k === 'minaret') {
      s += rect(b.x - 2, top + 12, b.w + 4, 2, shade) + rect(b.x + 1.5, top - 8, b.w - 3, 8, wall)
      s += `<path d="M${b.x + 0.5} ${top - 8} L${b.x + b.w / 2} ${top - 20} L${b.x + b.w - 0.5} ${top - 8}Z" fill="${dome}"/>`
      s += rect(b.x + b.w / 2 - 0.4, top - 24, 0.8, 4.6, '#d8c070') + win(b.x + 3.5, top + 22) + win(b.x + 3.5, top + 44)
    } else if (b.k === 'dome' || b.k === 'lib') {
      const r = (b.w - 6) / 2 + (b.k === 'lib' ? 2 : 0)
      s += `<path d="M${b.x + 3} ${top} A${r} ${r} 0 0 1 ${b.x + 3 + r * 2} ${top}Z" fill="${dome}"/>`
      s += rect(b.x + b.w / 2 - 0.4, top - r - 4, 0.8, 4.2, '#d8c070')
      s += win(b.x + 6, top + 8) + win(b.x + b.w - 11, top + 8)
      if (b.k === 'lib') {
        const a = fade(p, 66, 86)
        s += `<path d="M${b.x + 16} 140 V122 A6 6 0 0 1 ${b.x + 28} 122 V140Z" fill="#2a1a10"/>` + `<path d="M${b.x + 18} 140 V123 A4 4 0 0 1 ${b.x + 26} 123 V140Z" fill="${mix('#6a4a2a', '#ffcf6a', a)}"/>`
      } else {
        s += win(b.x + b.w / 2 - 1.8, top + 26)
      }
    } else if (b.k === 'bake') {
      s += rect(b.x + 28, top - 8, 5, 8, shade) + `<g class="sm">${rect(b.x + 29.4, top - 12, 2.2, 2.2, '#ffffff', ' opacity=".7"')}</g>`
      s += `<g class="sm" style="animation-delay:-2s">${rect(b.x + 29.4, top - 12, 2.2, 2.2, '#ffffff', ' opacity=".7"')}</g>`
      s += `<path d="M${b.x + 6} 140 V128 A6 6 0 0 1 ${b.x + 18} 128 V140Z" fill="#1c1008"/>`
      s += `<g class="fl">${rect(b.x + 9, 132, 6, 8, '#ff8a2a')}${rect(b.x + 10.5, 134, 3, 6, '#ffd060')}</g>`
      s += win(b.x + 24, top + 8) + win(b.x + 4, top + 8)
    } else if (b.k === 'gate') {
      s += rect(b.x, top - 3, b.w, 3, wall)
      for (let mx = b.x; mx < b.x + b.w; mx += 8) {
        s += rect(mx + 1, top - 7, 4.5, 4, wall) + rect(mx + 5.5, top - 7, 1.4, 4, shade)
      }
      s += `<path d="M${b.x + 28} 140 V124 A9 9 0 0 1 ${b.x + 46} 124 V140Z" fill="#1c1008"/>`
      const tl = fade(p, 72, 80)
      s += `<g opacity="${r1(0.25 + tl * 0.75)}" class="fl">${rect(b.x + 20, 120, 2, 5, '#ffc24a')}${rect(b.x + 20.4, 118, 1.2, 2, '#ff8a2a')}</g>` + rect(b.x + 20.6, 125, 0.8, 6, '#3a2a1a')
      s += win(b.x + 8, top + 12) + win(b.x + 58, top + 12)
    } else {
      s += rect(b.x - 1, top - 2, b.w + 2, 3, wall) + win(b.x + 5, top + 8) + win(b.x + b.w - 10, top + 8) + win(b.x + 5, top + 24) + win(b.x + b.w - 10, top + 24)
      if (b.h > 55) s += win(b.x + 5, top + 40) + win(b.x + b.w - 10, top + 40)
    }
  })
  s += rect(0, 140, 320, 40, rampC(p, STREET))
  for (let y = 150; y < 180; y += 10) s += rect(0, y, 320, 0.6, shade, ' opacity=".35"')
  s += rect(48, 139, 14, 8, '#9a8a78') + rect(48, 138, 14, 2, '#7a6a58') + rect(49, 128, 1, 11, '#5a3a22') + rect(60, 128, 1, 11, '#5a3a22') + `<path d="M46 128 L55 121 L64 128Z" fill="#7a4a30"/>`
  s += rect(76, 144, 22, 4, '#7a4a22') + rect(76, 130, 1, 14, '#5a3a22') + rect(97, 130, 1, 14, '#5a3a22')
  for (let i = 0; i < 6; i++) s += `<path d="M${76 + i * 3.7} 128 h3.7 l-0.8 6 h-3.7Z" fill="${i % 2 ? '#f6e8c0' : '#d8a030'}"/>`
  s += rect(79, 141, 4, 3, '#d9a55a') + rect(85, 141, 4, 3, '#e8b86a') + rect(91, 141, 4, 3, '#d9a55a')
  s += rect(102, 146, 34, 4, '#6a4224') + rect(102, 128, 1, 18, '#5a3a22') + rect(135, 128, 1, 18, '#5a3a22')
  for (let i = 0; i < 8; i++) s += `<path d="M${102 + i * 4.25} 126 h4.25 l-0.8 6 h-4.25Z" fill="${i % 2 ? '#f6e8c0' : '#c43a2a'}"/>`
  s += rect(106, 134, 4, 11, '#2f6fb0') + rect(112, 134, 4, 11, '#e8c040') + rect(118, 134, 4, 11, '#a83a5a') + rect(124, 134, 4, 11, '#3a9a6a')
  ;[30, 105, 180, 255].forEach((lx, i) => {
    const a = fade(p, 68 + i * 3, 72 + i * 3)
    s += rect(lx, 124, 1, 24, '#2a2018') + rect(lx - 2, 120, 5, 5, mix('#6a5a40', '#ffd27a', a))
    if (a > 0.02) s += `<circle cx="${lx + 0.5}" cy="123" r="20" fill="url(#gw)" opacity="${r1(a * 0.8)}"/>`
  })

  const bed = (id: string) => {
    const w = CASTBED[id]
    return clamp(1 - fade(p, w, w + 3))
  }
  const folk: { y: number; op: number; w: { css: string; svg: string } }[] = []
  const add = (y: number, id: string, w: { css: string; svg: string }) => {
    const o = bed(id)
    if (o > 0.02) folk.push({ y, op: o, w })
  }
  const sp = p < 55 ? 1 : p < 75 ? 1.25 : 1.6
  add(
    152,
    'yusuf',
    walker('yu', [[0, 22], [8, 22], [38, 84], [62, 84], [92, 22], [100, 22]], 18 / sp, 152, fig({ robe: '#e8dcc0', trim: '#c4a060', skin: '#b87a52', hat: 'cap', hatC: '#f4f1e8', prop: 'tray' }), now),
  )
  add(
    160,
    'layla',
    walker('la', [[0, 56], [10, 56], [45, 140], [55, 140], [90, 56], [100, 56]], 30 / sp, 160, fig({ robe: '#a83a5a', trim: '#e8c040', skin: '#a8704a', hat: 'hood', hatC: '#c85a7a', prop: 'jar' }), now, 0, 'bs'),
  )
  add(
    149,
    'karim',
    walker('ka', [[0, 114], [30, 122], [50, 122], [80, 112], [100, 114]], 14, 149, fig({ robe: '#2f6fb0', trim: '#e8c040', skin: '#c08a5a', hat: 'fez', hatC: '#a8281e', prop: 'cloth' }), now, 0, 'bs'),
  )
  add(
    156,
    'faris',
    walker('fa', [[0, 150], [20, 192], [45, 192], [65, 226], [78, 226], [100, 150]], 38 / sp, 156, fig({ robe: '#4a5a8a', trim: '#e8dcc0', skin: '#b07a52', hat: 'turban', hatC: '#f4f1e8', prop: 'scroll' }), now, 0, 'bs'),
  )
  add(
    166,
    'nabil',
    walker('na', [[0, 150], [20, 192], [45, 192], [65, 226], [78, 226], [100, 150]], 38 / sp, 166, fig({ robe: '#3a3a44', trim: '#8a8a94', skin: '#b07a52', hat: 'hood', hatC: '#2a2a32', s: 0.92 }), now, 5, 'bs'),
  )
  add(
    164,
    'tariq',
    walker('tq', [[0, -34], [100, 360]], 70 / sp, 164, camel() + `<g transform="translate(22 0)">${fig({ robe: '#c8782a', trim: '#f2e6c4', skin: '#9a6a44', hat: 'turban', hatC: '#2f6fb0', prop: 'staff' })}</g>`, now, 0, 'bs'),
  )
  const catPts: Pt[] = [[0, 40], [12, 104], [22, 92], [40, 176], [52, 150], [70, 236], [85, 120], [100, 40]]
  add(162, 'dunya', walker('ct', catPts, 24 / sp, 164, cat(), now, 0, 'bf'))
  add(162, 'dunya', walker('dn', catPts, 24 / sp, 162, fig({ robe: '#e8c040', trim: '#d65a3a', skin: '#a8704a', hat: 'hood', hatC: '#d65a3a', s: 0.78 }), now, 1.7, 'bf'))
  add(
    98,
    'bilal',
    walker('bl', [[0, 258], [45, 314], [50, 314], [95, 258], [100, 258]], 26 / sp, 98, fig({ robe: '#6a7a8a', trim: '#cfd3d8', skin: '#b07a52', hat: 'helmet', hatC: '#9aa4ae', prop: 'spear' }), now, 0, 'bs'),
  )
  const hp = fade(p, 66, 86)
  const hOp = hp > 0 && p < 90 ? 1 : 0
  if (hOp) {
    folk.push({
      y: 158,
      op: 1,
      w: {
        css: '',
        svg: `<g transform="translate(${r1(lerp(14, 292, hp))} 158)"><g class="bs">${fig({ robe: '#7a5a8a', trim: '#e8c040', skin: '#a8704a', hat: 'fez', hatC: '#6a2a2a', prop: 'pole' })}</g></g>`,
      },
    })
  }
  folk
    .sort((a, b) => a.y - b.y)
    .forEach(f => {
      css += f.w.css
      s += `<g opacity="${r1(f.op)}">${f.w.svg}</g>`
    })
  s += '</g>'
  return { css, svg: s }
}

const CASTBED: Record<string, number> = { yusuf: 83, layla: 76, karim: 80, faris: 87, nabil: 100, tariq: 66, dunya: 72, bilal: 100 }

const SIL = '#07070a'
function person(coat: string, hatC: string, s = 1): string {
  return (
    `<g transform="scale(${s})">` +
    rect(-3.4, -12, 6.8, 10, coat) + rect(-2, -3, 1.7, 3, coat) + rect(0.4, -3, 1.7, 3, coat) +
    rect(-2, -16, 4, 4.2, '#2a2a30') + rect(-3.6, -16.4, 7.2, 1, hatC) + rect(-2.2, -19, 4.4, 2.8, hatC) +
    '</g>'
  )
}

function alley(p: number, now: number, op: number, ev: Ev): { css: string; svg: string; lights: string } {
  let css = ''
  const ex = (id: string) => ev !== null && ev.id === id
  const ago = ev ? r1(-(now - ev.start) / 1000) : 0
  let s = `<g opacity="${r1(op)}">`
  s += rect(100, 70, 120, 70, '#12131a')
  s += rect(104, 96, 12, 44, '#0c0d12') + rect(118, 84, 8, 56, '#0e0f15') + rect(130, 100, 22, 40, '#0c0d12') + rect(190, 90, 10, 50, '#0c0d12') + rect(204, 104, 14, 36, '#0e0f15')
  s += `<path d="M132 100 A9 9 0 0 1 150 100Z" fill="#0c0d12"/>` + rect(121, 66, 2, 20, '#0e0f15') + `<path d="M118 84 L122 72 L126 84Z" fill="#0e0f15"/>`
  s += rect(194, 70, 2, 22, '#0c0d12') + `<path d="M190 90 L195 78 L200 90Z" fill="#0c0d12"/>`
  s += `<path d="M0 0 H112 V140 H0Z" fill="#17181e"/>` + rect(106, 0, 8, 140, '#0f1014')
  s += `<path d="M214 0 H320 V140 H214Z" fill="#13141a"/>` + rect(212, 0, 6, 140, '#0c0d11')
  for (let y = 6; y < 140; y += 8) s += rect(0, y, 112, 0.5, '#0a0b0e', ' opacity=".6"') + rect(218, y, 102, 0.5, '#0a0b0e', ' opacity=".6"')
  s += rect(0, 138, 320, 42, '#101116') + rect(0, 138, 320, 1, '#1d1e26')
  s += rect(12, 132, 22, 8, '#0c0d11') + rect(30, 70, 22, 70, '#0c0d11', ' opacity=".0"')
  s += rect(60, 100, 26, 24, '#0c0d11') + rect(14, 64, 20, 22, '#0c0d11') + rect(80, 28, 18, 26, '#0c0d11')
  s += `<path d="M222 100 L250 100 M222 100 L236 114 L250 100 M236 114 L222 128 M250 100 L262 112 M236 114 L250 128" stroke="#08090c" stroke-width="1.2" fill="none"/>` + rect(222, 99, 40, 1.5, '#08090c') + rect(222, 127, 30, 1.5, '#08090c')
  for (let i = 0; i < 4; i++) s += rect(124 + i * 18, 150 + (i % 2) * 14, 10, 1.4, '#1a1c25', ' opacity=".8"')
  const campx = 294
  s += `<g transform="translate(${campx} 172)">${rect(-9, -0.4, 18, 1.2, '#000000', ' opacity=".4"')}${rect(-8, -9, 16, 8, '#0b0b0e')}${rect(-3, -13, 5, 4, '#0b0b0e')}${rect(7, -9, 5, 3, '#0b0b0e')}<g class="tail">${rect(-10, -8, 1.6, 5, '#0b0b0e')}</g></g>`
  s += rect(226, 96, 8, 2.4, SIL) + rect(231, 92.4, 3.6, 3.6, SIL) + rect(231, 91.4, 0.9, 1.2, SIL) + rect(233.7, 91.4, 0.9, 1.2, SIL) + rect(224, 94.4, 2.4, 0.8, SIL)
  const g = walker('gd', [[0, 116], [48, 176], [52, 176], [100, 116]], 20, 137, `<g transform="scale(.7)">${person('#0a0a10', '#0a0a10')}<path d="M3 -9 L40 -18 L40 0Z" fill="#fff6c8" opacity=".2"/></g>`, now, 0, 'bs')
  const nb = walker('pk', [[0, -10], [26, 70], [34, 70], [52, 130], [60, 130], [78, 200], [86, 200], [100, 332]], 46, 172, `<g transform="scale(.85)">${rect(-3, -9, 6, 8, '#050507')}${rect(-2, -13, 4, 4, '#0a0a0e')}${rect(0.3, -11.6, 0.8, 0.8, '#ffffff')}${rect(-1.5, -3, 1.3, 3, '#050507')}${rect(0.6, -3, 1.3, 3, '#050507')}</g>`, now, 0, 'bs')
  css += nb.css
  s += nb.svg
  const rainA = 0.35 + 0.35 * fade(p, 92, 100)
  s += '</g>'

  // Lights: colour that stays when the rest of the picture has gone grey.
  let l = `<g opacity="${r1(op)}">`
  const sc = ex('blackout') ? ` style="animation:bo 5s linear 1 both;animation-delay:${ago}s"` : ''
  css += '@keyframes bo{0%{opacity:1}8%{opacity:0}30%{opacity:0}34%{opacity:.7}38%{opacity:0}60%{opacity:0}64%{opacity:1}100%{opacity:1}}'
  l += `<defs><linearGradient id="cn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a" stop-opacity=".62"/><stop offset="1" stop-color="#ffd27a" stop-opacity=".04"/></linearGradient><filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`
  l += `<g${sc}><g class="fk"><path d="M187 70 L148 139 L226 139Z" fill="url(#cn)"/></g>`
  l += rect(186, 66, 1.4, 76, '#07070a') + rect(183, 62, 8, 5, '#07070a') + rect(184.4, 64, 5, 3, '#ffe9a8')
  l += `<circle cx="187" cy="66" r="9" fill="#ffd27a" opacity=".5" filter="url(#bl)"/>`
  l += rect(184, 143, 6, 32, '#ffd27a', ' opacity=".09"') + `</g>`
  const w1 = fade(p, 90, 96)
  l += rect(15, 65, 18, 20, '#ffd27a', ` opacity="${r1(0.9 * w1)}"`)
  l += `<g opacity="${r1(w1)}"><g class="nod">${rect(21, 74, 6, 6, '#07070a')}${rect(18, 80, 12, 5, '#07070a')}</g>${rect(16, 84, 16, 1.5, '#e8d8a0')}</g>`
  l += rect(61, 101, 24, 22, '#ff8a2a', ` opacity="${r1(0.85 * w1)}" class="fk"`)
  l += `<g opacity="${r1(w1)}"><g class="knead">${rect(66, 110, 6, 8, '#07070a')}${rect(67, 106, 5, 5, '#07070a')}${rect(72, 113, 5, 2, '#07070a')}</g>${rect(64, 122, 10, 1.6, '#e8b86a')}</g>`
  l += rect(81, 29, 16, 24, '#cfe6ff', ' opacity=".5"')
  for (let i = 0; i < 6; i++) l += rect(81, 31 + i * 4, 16, 1.4, '#0c0d11')
  const slat = Array.from({ length: 6 }, (_, i) => `<path d="M${96 + i * 14} 54 L${100 + i * 14} 54 L${120 + i * 14} 140 L${116 + i * 14} 140Z" fill="#000000" opacity=".3"/>`).join('')
  l += `<g opacity=".7">${slat}</g>`
  l += `<g class="nb"><rect x="270" y="86" width="26" height="10" fill="none" stroke="#ff3b4a" stroke-width="1.4"/><rect x="266" y="82" width="34" height="18" fill="#ff3b4a" opacity=".3" filter="url(#bl)"/>${rect(275, 89, 16, 1.4, '#ff6a78')}${rect(275, 92, 10, 1.4, '#ff6a78')}</g>`
  l += `<g class="eyes">${rect(232.4, 93.4, 0.9, 0.9, '#d6ff6a')}${rect(234, 93.4, 0.9, 0.9, '#d6ff6a')}</g>`
  l += `<polygon points="170,151 128,158 126,153 168,148" fill="#000000" opacity=".4"/>`
  const burn = fade(p, 90, 100)
  const cl = lerp(5.5, 0.9, burn)
  const ember = clamp(1 - fade(p, 98, 100))
  const hx = 170
  l += `<g transform="translate(${hx} 152) scale(1.7)">`
  l += rect(-4.4, -0.4, 9, 1.2, '#000000', ' opacity=".3"') + rect(-3.6, -12.4, 7.2, 10.6, '#0a0a10') + rect(-2.2, -3, 1.8, 3, '#0a0a10') + rect(0.4, -3, 1.8, 3, '#0a0a10')
  l += rect(-2.2, -16.6, 4.4, 4.4, '#8a6a52') + rect(-3.9, -17, 7.8, 1, '#0a0a10') + rect(-2.4, -19.6, 4.8, 3, '#0a0a10') + rect(-3.2, -13, 6.4, 1.6, '#0a0a10')
  l += rect(1.2, -10, 1.8, 3.6, '#0a0a10') + rect(2.4, -13.2, 1.7, 3.8, '#0a0a10')
  l += rect(2.2, -14.8, cl, 0.8, '#ece6d4') + `<g class="pu" opacity="${r1(ember)}">${rect(2.2 + cl, -15, 1, 1.2, '#ff7a2a')}</g>`
  const sx = 2.2 + cl + 0.6
  for (let i = 0; i < 3; i++) {
    l += `<g class="sm" style="animation-delay:${-i * 1.3}s"><g transform="translate(${r1(sx)} -16)">${rect(-0.8, -0.8, 1.8, 1.8, '#bfbfc4', ' opacity=".6"')}</g></g>`
  }
  l += '</g>'
  css += g.css
  l += g.svg
  l += `<g opacity="${r1(rainA)}">`
  const rr = rng(21)
  for (let i = 0; i < 40; i++) {
    const x = r1(rr() * 320)
    l += `<line x1="${x}" y1="${r1(rr() * 20 - 20)}" x2="${x - 4}" y2="180" stroke="#9fb4d0" stroke-width="0.4" stroke-dasharray="3 17" class="${i % 2 ? 'rn' : 'rn2'}" opacity="${i % 3 ? 0.55 : 0.9}"/>`
  }
  l += '</g>'
  for (let i = 0; i < 3; i++) {
    l += `<g class="sm" style="animation-delay:${-i * 1.4}s;animation-duration:5s"><g transform="translate(${130 + i} 176)">${rect(-1.4, -1.4, 3, 3, '#8a8a94', ' opacity=".5"')}</g></g>`
  }
  if (ex('thunder')) {
    css += '@keyframes th{0%{opacity:0}3%{opacity:.85}6%{opacity:0}11%{opacity:.5}16%{opacity:0}100%{opacity:0}}'
    l += `<rect width="320" height="180" fill="#dfe8ff" style="animation:th 6s linear 1 both;animation-delay:${ago}s" opacity="0"/>`
  }
  l += '</g>'
  return { css, svg: s, lights: l }
}

function eventDay(p: number, now: number, ev: Ev): { css: string; svg: string } {
  if (!ev) return { css: '', svg: '' }
  const ago = r1(-(now - ev.start) / 1000)
  let css = ''
  let s = ''
  if (ev.id === 'pigeons') {
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 14
      css += `@keyframes pg${i}{0%{transform:translate(${x}px,150px);opacity:1}100%{transform:translate(${x + (i - 3) * 22}px,${20 + i * 6}px);opacity:0}}.pg${i}{animation:pg${i} ${4 + i * 0.3}s ease-out 1 both;animation-delay:${ago}s}`
      s += `<g class="pg${i}">${rect(-2, -1, 4, 1.2, '#dcdcdc')}<g class="fl">${rect(-1, -3, 2, 1.5, '#b8b8b8')}</g></g>`
    }
  } else if (ev.id === 'melons') {
    css += '@keyframes ml{0%{transform:translateX(0)}100%{transform:translateX(-190px)}}'
    s += rect(150, 160, 12, 6, '#6a4224') + rect(148, 156, 4, 5, '#6a4224')
    for (let i = 0; i < 6; i++) {
      css += `.ml${i}{animation:ml ${5 + i * 0.7}s ease-in 1 both;animation-delay:${r1(-(now - ev.start) / 1000 + i * 0.5)}s}`
      s += `<g class="ml${i}"><g transform="translate(${146 - i * 3} ${160 + (i % 3) * 3})">${rect(-2, -2, 4, 4, '#4a9a4a')}${rect(-2, -0.4, 4, 0.8, '#2a6a2a')}</g></g>`
    }
  } else if (ev.id === 'lanterns') {
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 30
      css += `@keyframes ln${i}{0%{transform:translate(${x}px,128px);opacity:0}15%{opacity:1}100%{transform:translate(${x + (i % 2 ? 14 : -14)}px,8px);opacity:0}}.ln${i}{animation:ln${i} ${12 + (i % 3) * 2}s linear 1 both;animation-delay:${r1(-(now - ev.start) / 1000 + i * 0.9)}s}`
      s += `<g class="ln${i}">${rect(-2, -2.5, 4, 5, '#ff9a3a')}<circle cx="0" cy="0" r="6" fill="#ffc860" opacity=".25"/></g>`
    }
  } else if (ev.id === 'shower') {
    const rr = rng(33)
    s += `<rect width="320" height="180" fill="#334055" opacity=".18"/><g opacity=".6">`
    for (let i = 0; i < 40; i++) {
      const x = r1(rr() * 320)
      s += `<line x1="${x}" y1="-20" x2="${x - 4}" y2="180" stroke="#dfe8f4" stroke-width="0.4" stroke-dasharray="3 17" class="${i % 2 ? 'rn' : 'rn2'}"/>`
    }
    s += '</g>'
  } else if (ev.id === 'gust') {
    s += GUST(9, now) + GUST(10, now + 900)
  }
  return { css, svg: s }
}

const NIGHT_CSS = '.night{opacity:0}@media (prefers-color-scheme: dark){.night{opacity:.55}}'

export function buildScene(p: number, now: number, ev: Ev): string {
  const m = meadow(p, now, 1 - fade(p, 18, 34))
  const showMeadow = p < 34
  const mk = market(p, now, fade(p, 20, 34) * (1 - fade(p, 86, 94)))
  const showMarket = p >= 20 && p < 94
  const al = alley(p, now, fade(p, 84, 94), ev)
  const showAlley = p >= 84
  const evd = eventDay(p, now, p < 90 ? ev : null)
  const sat = r1(rampN(p, SAT))
  const tint = rampC(p, TINT_C)
  const ta = r1(rampN(p, TINT_A))
  const bars = r1(15 * fade(p, 88, 100))
  const vig = r1(0.1 + 0.6 * fade(p, 74, 98))
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">' +
    `<style>${BASE_CSS}${showMeadow ? m.css : ''}${showMarket ? mk.css : ''}${showAlley ? al.css : ''}${evd.css}${NIGHT_CSS}</style>` +
    `<defs><radialGradient id="gw"><stop offset="0" stop-color="#ffc860" stop-opacity=".5"/><stop offset="1" stop-color="#ffc860" stop-opacity="0"/></radialGradient><filter id="sat"><feColorMatrix type="saturate" values="${sat}"/></filter>` +
    `<radialGradient id="vg" cx=".5" cy=".5" r=".72"><stop offset=".45" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="1"/></radialGradient></defs>` +
    `<g filter="url(#sat)">${sky(p, now)}${showMeadow ? m.svg : ''}${showMarket ? mk.svg : ''}${showAlley ? al.svg : ''}${evd.svg}</g>`
  if (showAlley) svg += al.lights
  svg += `<rect width="320" height="180" fill="${tint}" opacity="${ta}"/>`
  svg += `<rect width="320" height="180" fill="url(#vg)" opacity="${vig}"/>`
  if (p >= 88) {
    svg += `<rect width="320" height="180" fill="#000000" class="grain" opacity=".05"/>`
    svg += rect(0, 0, 320, bars, '#000000') + rect(0, 180 - bars, 320, bars, '#000000')
  }
  // Last, so it dims the whole picture when the app is in dark mode.
  svg += `<rect width="320" height="180" fill="#0d0f14" class="night"/>`
  svg += '</svg>'
  return svg
}
