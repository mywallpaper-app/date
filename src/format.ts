import type { SettingsOf } from '@mywallpaper/sdk'
import type definition from '../addon.ts'

export type Settings = SettingsOf<typeof definition>

export interface DateToken {
  kind: 'primary' | 'accent' | 'muted'
  text: string
}

const ROMAN_TABLE: ReadonlyArray<[number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

export function toRoman(value: number): string {
  let n = Math.max(1, Math.floor(value))
  let out = ''
  for (const [unit, glyph] of ROMAN_TABLE) {
    while (n >= unit) {
      out += glyph
      n -= unit
    }
  }
  return out
}

export function localeOf(settings: Pick<Settings, 'locale'>): string | undefined {
  return settings.locale === 'system' ? undefined : settings.locale
}

function effectiveLang(settings: Pick<Settings, 'locale'>): string {
  return (localeOf(settings) ?? navigator.language ?? 'en').toLowerCase()
}

function parseCustomMonths(raw: string): string[] | undefined {
  const parts = raw.split(',').map((item) => item.trim())
  return parts.length === 12 && parts.every(Boolean) ? parts : undefined
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

export function isoDate(now: Date): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

export function monthName(now: Date, settings: Settings, length: 'long' | 'short' = 'long'): string {
  const custom = settings.useCustomNames ? parseCustomMonths(settings.customMonths) : undefined
  if (custom) {
    const chosen = custom[now.getMonth()]
    if (length === 'short') {
      const chars = [...chosen]
      return chars.length <= 4 ? chosen : `${chars.slice(0, 3).join('')}.`
    }
    return chosen
  }
  const locale = localeOf(settings)
  try {
    return new Intl.DateTimeFormat(locale, { month: length }).format(now)
  } catch {
    return new Intl.DateTimeFormat('en-US', { month: length }).format(now)
  }
}

export function editorialTokens(now: Date, settings: Settings, formatOverride?: Settings['editorialFormat']): DateToken[] {
  const format = formatOverride ?? settings.editorialFormat
  const year = String(now.getFullYear())
  const month2 = pad2(now.getMonth() + 1)
  const day2 = pad2(now.getDate())

  if (format === 'iso') {
    return [
      { kind: 'primary', text: year },
      { kind: 'accent', text: '.' },
      { kind: 'primary', text: month2 },
      { kind: 'accent', text: '.' },
      { kind: 'primary', text: day2 },
    ]
  }

  const locale = localeOf(settings)

  if (format === 'numeric') {
    let parts: Intl.DateTimeFormatPart[]
    try {
      parts = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(now)
    } catch {
      parts = [
        { type: 'day', value: day2 },
        { type: 'month', value: month2 },
        { type: 'year', value: year },
      ]
    }
    const ordered = parts.filter((p) => p.type === 'day' || p.type === 'month' || p.type === 'year')
    const tokens: DateToken[] = []
    ordered.forEach((part, idx) => {
      if (idx > 0) tokens.push({ kind: 'accent', text: ' / ' })
      tokens.push({ kind: part.type === 'year' ? 'muted' : 'primary', text: part.value })
    })
    return tokens
  }

  // `long` or `short` editorial composition respecting locale order + custom month names
  const monthLength = format === 'short' ? 'short' : 'long'
  const custom = settings.useCustomNames ? parseCustomMonths(settings.customMonths) : undefined
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: monthLength, year: 'numeric' }).formatToParts(now)
  } catch {
    parts = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: monthLength, year: 'numeric' }).formatToParts(now)
  }

  const tokens: DateToken[] = []
  const yearIndex = parts.findIndex((part) => part.type === 'year')
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part.type === 'month') {
      const value = custom ? monthName(now, settings, monthLength) : part.value
      tokens.push({ kind: 'primary', text: value })
    } else if (part.type === 'day') {
      tokens.push({ kind: 'primary', text: part.value })
    } else if (part.type === 'year') {
      tokens.push({ kind: 'muted', text: part.value })
    } else if (part.type === 'literal') {
      const trimmed = part.value.trim()
      // Replace comma/space before trailing year with an architectural accent dot
      if (yearIndex > 0 && i === yearIndex - 1 && (trimmed === '' || trimmed === ',')) {
        tokens.push({ kind: 'accent', text: ' · ' })
      } else {
        tokens.push({ kind: 'primary', text: part.value })
      }
    }
  }
  return tokens
}

export interface RomanParts {
  day: string
  month: string
  year: string
}

export function romanParts(now: Date, full: boolean): RomanParts {
  const day = now.getDate()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const shortYear = year % 100
  return {
    day: full ? toRoman(day) : pad2(day),
    month: toRoman(month),
    year: full || shortYear === 0 ? toRoman(year) : toRoman(shortYear),
  }
}

export interface TimelineInfo {
  current: number
  total: number
  percent: number
  ratio: number
  caption: string
}

export function timelineInfo(now: Date, settings: Settings): TimelineInfo {
  const y = now.getFullYear()
  const m = now.getMonth()
  const d = now.getDate()
  let current: number
  let total: number

  if (settings.progressScope === 'month') {
    current = d
    total = new Date(y, m + 1, 0).getDate()
  } else {
    const todayUtc = Date.UTC(y, m, d)
    const jan1Utc = Date.UTC(y, 0, 1)
    const nextJan1Utc = Date.UTC(y + 1, 0, 1)
    current = Math.round((todayUtc - jan1Utc) / 86_400_000) + 1
    total = Math.round((nextJan1Utc - jan1Utc) / 86_400_000)
  }

  const ratio = Math.max(0, Math.min(1, current / Math.max(1, total)))
  const percent = Math.round(ratio * 100)
  const lang = effectiveLang(settings)

  let caption: string
  if (lang.startsWith('fr')) caption = `Jour ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('de')) caption = `Tag ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('es')) caption = `Día ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('it')) caption = `Giorno ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('pt')) caption = `Dia ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('ru')) caption = `День ${current} / ${total} · ${percent} %`
  else if (lang.startsWith('zh')) caption = `第 ${current} / ${total} 天 · ${percent}%`
  else if (lang.startsWith('ja')) caption = `${current} / ${total}日 · ${percent}%`
  else if (lang.startsWith('ko')) caption = `${current} / ${total}일 · ${percent}%`
  else caption = `Day ${current} / ${total} · ${percent}%`

  return { current, total, percent, ratio, caption }
}

/** Milliseconds until local midnight plus a 50 ms margin so date rollover is complete. */
export function nextMidnightMs(now: Date): number {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 50)
  return Math.max(100, midnight.getTime() - now.getTime())
}

interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

export function parseHex(color: string): Rgba {
  const hex = color.startsWith('#') ? color.slice(1) : color
  const r = Number.parseInt(hex.slice(0, 2) || 'ff', 16)
  const g = Number.parseInt(hex.slice(2, 4) || 'ff', 16)
  const b = Number.parseInt(hex.slice(4, 6) || 'ff', 16)
  const a = hex.length >= 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1
  return {
    r: Number.isFinite(r) ? r : 255,
    g: Number.isFinite(g) ? g : 255,
    b: Number.isFinite(b) ? b : 255,
    a: Number.isFinite(a) ? a : 1,
  }
}

export function rgba(color: string, alphaFactor: number): string {
  const { r, g, b, a } = parseHex(color)
  const finalAlpha = Math.max(0, Math.min(1, a * alphaFactor))
  return `rgba(${r}, ${g}, ${b}, ${finalAlpha.toFixed(3)})`
}

export function withOpacity(color: string, opacityPercent: number): string {
  return rgba(color, opacityPercent / 100)
}

export function textShadow(color: string, strength: number): string {
  if (strength <= 0) return 'none'
  const s = strength / 100
  const tightBlur = Math.max(2, Math.round(s * 10))
  const wideBlur = Math.max(6, Math.round(s * 24))
  const wideY = Math.max(2, Math.round(s * 7))
  return `0 2px ${tightBlur}px ${rgba(color, s * 0.56)}, 0 ${wideY}px ${wideBlur}px ${rgba(color, s * 0.34)}`
}
