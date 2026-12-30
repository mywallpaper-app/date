import { defineAddon, section, setting } from '@mywallpaper/sdk'

const whenEditorial = { setting: 'style', equals: 'editorial' }
const whenRoman = { setting: 'style', equals: 'roman' }
const whenTimeline = { setting: 'style', equals: 'timeline' }
const whenCustom = { setting: 'useCustomNames', equals: true }
const int = (label: string, min: number, max: number, fallback: number) =>
  setting.number({ label, min, max, step: 1, integer: true, default: fallback })

export default defineAddon({
  id: 'rayandu924/date',
  madeWithAi: true,
  systems: ['windows', 'linux'],
  places: ['layer', 'desktop', 'slot'],
  surface: {
    kind: 'vector',
    items: [
      {
        content: { from: 'clockDate', format: 'editorialFormat' },
        fontSize: 'fontSize',
        color: 'primaryColor',
        lineHeight: 1.06,
      },
    ],
    padding: 'padding',
    radius: 'cornerRadius',
    background: 'backgroundColor',
    alignment: 'alignment',
    fontFamily: 'fontFamily',
    fontWeight: 'fontWeight',
    textTransform: 'textTransform',
    letterSpacing: 'letterSpacing',
    opacity: 'opacity',
    shadowColor: 'shadowColor',
    shadowStrength: 'shadowStrength',
    locale: 'locale',
    customNames: 'useCustomNames',
    customMonths: 'customMonths',
    gap: 8,
  },
  settings: {
    display: section('display'),
    style: setting.list({
      label: 'style',
      options: ['editorial', 'roman', 'sheet', 'timeline'],
      default: 'editorial',
    }),
    editorialFormat: setting.list({
      label: 'editorialFormat',
      options: ['long', 'short', 'numeric', 'iso'],
      default: 'long',
      showIf: whenEditorial,
    }),
    romanFull: setting.boolean({
      label: 'romanFull',
      default: false,
      showIf: whenRoman,
    }),
    progressScope: setting.list({
      label: 'progressScope',
      options: ['year', 'month'],
      default: 'year',
      showIf: whenTimeline,
    }),
    language: section('language'),
    locale: setting.list({
      label: 'locale',
      description: 'locale.about',
      options: ['system', 'fr-FR', 'en-US', 'de-DE', 'es-ES', 'it-IT', 'pt-BR', 'ru-RU', 'zh-CN', 'ja-JP', 'ko-KR'],
      default: 'system',
    }),
    customNames: section('customNames', { collapsed: true }),
    useCustomNames: setting.boolean({ label: 'useCustomNames', default: false }),
    customMonths: setting.text({
      label: 'customMonths',
      description: 'customMonths.about',
      multiline: true,
      default: 'January,February,March,April,May,June,July,August,September,October,November,December',
      showIf: whenCustom,
    }),
    typography: section('typography'),
    fontFamily: setting.font({ label: 'fontFamily', default: { family: 'Segoe UI' } }),
    fontUrl: setting.media({ label: 'fontUrl', description: 'fontUrl.about', accept: ['font'] }),
    fontFile: setting.file({ label: 'fontFile', description: 'fontFile.about', accept: ['font'] }),
    fontWeight: setting.list({
      label: 'fontWeight',
      options: ['200', '300', '400', '500', '600', '700', '800', '900'],
      default: '500',
    }),
    fontSize: int('fontSize', 14, 180, 44),
    letterSpacing: setting.number({ label: 'letterSpacing', min: -4, max: 30, step: 0.5, default: 3 }),
    alignment: setting.list({ label: 'alignment', options: ['left', 'center', 'right'], default: 'center' }),
    textTransform: setting.list({
      label: 'textTransform',
      options: ['uppercase', 'none', 'lowercase', 'capitalize'],
      default: 'uppercase',
    }),
    appearance: section('appearance'),
    primaryColor: setting.color({ label: 'primaryColor', default: '#ffffff' }),
    accentColor: setting.color({ label: 'accentColor', default: '#7dd3fc' }),
    opacity: int('opacity', 10, 100, 100),
    shadowStrength: int('shadowStrength', 0, 100, 35),
    shadowColor: setting.color({ label: 'shadowColor', default: '#000000' }),
    backgroundColor: setting.color({ label: 'backgroundColor', default: '#00000000' }),
    backgroundBlur: int('backgroundBlur', 0, 40, 0),
    cornerRadius: int('cornerRadius', 0, 64, 18),
    padding: int('padding', 0, 80, 20),
  },
})
