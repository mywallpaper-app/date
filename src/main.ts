import { connect } from '@mywallpaper/sdk'
import definition from '../addon.ts'
import { createFontLoader } from './fonts.ts'
import {
  editorialTokens,
  isoDate,
  localeOf,
  monthName,
  nextMidnightMs,
  rgba,
  romanParts,
  textShadow,
  timelineInfo,
  withOpacity,
  type DateToken,
  type Settings,
} from './format.ts'

const ALIGN = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

const mw = await connect(definition)

const root = document.createElement('div')
root.className = 'date-root'
const content = document.createElement('time')
content.className = 'date-content'

// 1. Editorial view
const editorialEl = document.createElement('div')
editorialEl.className = 'style-editorial'

// 2. Roman numerals view
const romanWrap = document.createElement('div')
romanWrap.className = 'style-roman'
const romanRuleLeft = document.createElement('span')
romanRuleLeft.className = 'roman-rule'
const romanMain = document.createElement('div')
romanMain.className = 'roman-main'
const romanDay = document.createElement('span')
romanDay.className = 'roman-num'
const romanDotA = document.createElement('span')
romanDotA.className = 'roman-dot'
romanDotA.textContent = '·'
const romanMonth = document.createElement('span')
romanMonth.className = 'roman-num'
const romanDotB = document.createElement('span')
romanDotB.className = 'roman-dot'
romanDotB.textContent = '·'
const romanYear = document.createElement('span')
romanYear.className = 'roman-num roman-year'
romanMain.append(romanDay, romanDotA, romanMonth, romanDotB, romanYear)
const romanRuleRight = document.createElement('span')
romanRuleRight.className = 'roman-rule'
romanWrap.append(romanRuleLeft, romanMain, romanRuleRight)

// 3. Minimalist calendar sheet view
const sheetWrap = document.createElement('div')
sheetWrap.className = 'style-sheet'
const sheetHeader = document.createElement('div')
sheetHeader.className = 'sheet-month'
const sheetDay = document.createElement('div')
sheetDay.className = 'sheet-day'
const sheetRule = document.createElement('div')
sheetRule.className = 'sheet-rule'
const sheetYear = document.createElement('div')
sheetYear.className = 'sheet-year'
sheetWrap.append(sheetHeader, sheetDay, sheetRule, sheetYear)

// 4. Progress timeline view
const timelineWrap = document.createElement('div')
timelineWrap.className = 'style-timeline'
const timelineHeadline = document.createElement('div')
timelineHeadline.className = 'timeline-headline'
const timelineTrack = document.createElement('div')
timelineTrack.className = 'timeline-track'
const timelineFill = document.createElement('div')
timelineFill.className = 'timeline-fill'
const timelineTip = document.createElement('span')
timelineTip.className = 'timeline-tip'
timelineFill.append(timelineTip)
timelineTrack.append(timelineFill)
const timelineCaption = document.createElement('div')
timelineCaption.className = 'timeline-caption'
timelineWrap.append(timelineHeadline, timelineTrack, timelineCaption)

content.append(editorialEl, romanWrap, sheetWrap, timelineWrap)
root.append(content)
mw.stage(root)
document.body.append(root)

let timer: number | undefined

function fit(): void {
  const pad = mw.settings.padding * 2
  const availW = Math.max(0, root.clientWidth - pad)
  const availH = Math.max(0, root.clientHeight - pad)
  const scale = Math.min(1, availW / Math.max(1, content.offsetWidth), availH / Math.max(1, content.offsetHeight))
  content.style.setProperty('--scale', String(Math.max(0, scale)))
}

const fonts = createFontLoader(() => {
  root.style.setProperty('--font-family', fonts.stack(mw.settings.fontFamily.family))
  fit()
})

function renderTokens(container: HTMLElement, tokens: DateToken[]): void {
  const nodes = tokens.map((token) => {
    const span = document.createElement('span')
    span.className = `tok-${token.kind}`
    span.textContent = token.text
    return span
  })
  container.replaceChildren(...nodes)
}

function render(): void {
  const now = new Date()
  const settings = mw.settings
  content.dateTime = isoDate(now)

  if (settings.style === 'editorial') {
    renderTokens(editorialEl, editorialTokens(now, settings))
  } else if (settings.style === 'roman') {
    const parts = romanParts(now, settings.romanFull)
    romanDay.textContent = parts.day
    romanMonth.textContent = parts.month
    romanYear.textContent = parts.year
  } else if (settings.style === 'sheet') {
    sheetHeader.textContent = monthName(now, settings, 'long')
    sheetDay.textContent = String(now.getDate()).padStart(2, '0')
    sheetYear.textContent = String(now.getFullYear())
  } else {
    renderTokens(timelineHeadline, editorialTokens(now, settings, 'long'))
    const info = timelineInfo(now, settings)
    timelineFill.style.width = `${(info.ratio * 100).toFixed(2)}%`
    timelineCaption.textContent = info.caption
  }

  fit()
}

function schedule(): void {
  window.clearTimeout(timer)
  timer = undefined
  if (!mw.running()) return
  timer = window.setTimeout(() => {
    render()
    schedule()
  }, nextMidnightMs(new Date()))
}

function applyVisuals(settings: Settings): void {
  const set = (name: string, value: string): void => root.style.setProperty(`--${name}`, value)
  const opacityFactor = settings.opacity / 100

  root.lang = localeOf(settings) ?? navigator.language
  root.dataset.style = settings.style

  set('align', ALIGN[settings.alignment])
  set('text-align', settings.alignment)
  set('origin', `${settings.alignment} center`)
  set('font-family', fonts.stack(settings.fontFamily.family))
  set('font-weight', settings.fontWeight)
  set('font-size', `${settings.fontSize}px`)
  set('letter-spacing', `${settings.letterSpacing}px`)
  set('optical-indent', settings.alignment === 'center' && settings.letterSpacing > 0 ? `${settings.letterSpacing}px` : '0px')
  set('transform', settings.textTransform)

  set('primary', withOpacity(settings.primaryColor, settings.opacity))
  set('primary-soft', rgba(settings.primaryColor, opacityFactor * 0.72))
  set('primary-faint', rgba(settings.primaryColor, opacityFactor * 0.16))
  set('accent', withOpacity(settings.accentColor, settings.opacity))
  set('accent-soft', rgba(settings.accentColor, opacityFactor * 0.22))
  set('accent-halo', rgba(settings.accentColor, opacityFactor * 0.5))

  set('shadow', textShadow(settings.shadowColor, settings.shadowStrength))
  set('card-shadow', settings.shadowStrength > 0
    ? `0 ${Math.round(settings.shadowStrength * 0.16)}px ${Math.round(settings.shadowStrength * 0.44)}px ${rgba(settings.shadowColor, (settings.shadowStrength / 100) * 0.56)}`
    : 'none')

  set('background', settings.backgroundColor)
  set('blur', `${settings.backgroundBlur}px`)
  set('radius', `${settings.cornerRadius}px`)
  set('padding', `${settings.padding}px`)

  editorialEl.hidden = settings.style !== 'editorial'
  romanWrap.hidden = settings.style !== 'roman'
  sheetWrap.hidden = settings.style !== 'sheet'
  timelineWrap.hidden = settings.style !== 'timeline'
}

function apply(settings: Settings): void {
  fonts.sync(mw.mediaUrl('fontFile'), mw.mediaUrl('fontUrl'))
  applyVisuals(settings)
  render()
  schedule()
}

const resized = new ResizeObserver(fit)
resized.observe(root)
resized.observe(content)
document.fonts.addEventListener('loadingdone', fit)

const stopSettings = mw.onSettings(apply)
const stopSurroundings = mw.onSurroundings(() => {
  applyVisuals(mw.settings)
  render()
})
const stopSuspend = mw.onSuspend(() => {
  window.clearTimeout(timer)
  timer = undefined
})
const stopResume = mw.onResume(() => {
  render()
  schedule()
})
mw.onDispose(() => {
  window.clearTimeout(timer)
  stopSettings()
  stopSurroundings()
  stopSuspend()
  stopResume()
  resized.disconnect()
  document.fonts.removeEventListener('loadingdone', fit)
  fonts.dispose()
})

apply(mw.settings)
mw.ready()
