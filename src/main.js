import '@fontsource-variable/geist'
import '../lib/gravita.css'
import './style.css'
import { initGravita } from '../lib/gravita.js'
import { createField } from './field.js'
import { tableMarkup, categories, components, picker, pickerMarkup } from './components.js'
import hljs from 'highlight.js/lib/core'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import {
  createIcons,
  Sun,
  Moon,
  Download,
  Menu,
  X,
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  CodeXml,
  Eye,
  SlidersHorizontal,
  RotateCcw,
  Magnet,
  Layers,
  PanelsTopLeft,
  ListCollapse,
  ToggleRight,
  Play,
  Pause,
  Copy,
  Check,
  Maximize2,
  Sparkles,
  Bell,
  Columns3,
  Search,
  Rows3,
  MessageSquareText,
  GalleryHorizontalEnd,
  ChartPie,
  Columns2,
  TextCursorInput,
  ListChecks,
  ArrowLeftRight,
  Mail,
  MessageCircle,
  CalendarDays,
  CloudUpload,
  CircleDot,
  Command,
  ListOrdered,
  ChartArea,
  Palette,
  Milestone,
  Table2,
  KeyRound,
  Tags,
  Star,
  Compass,
  Inbox,
  GitCommitVertical,
  LoaderCircle,
  Scan,
  Crop,
  Grid3x3,
  ListFilter,
  Hash,
} from 'lucide'
const icons = {
  Sun,
  Moon,
  Download,
  Menu,
  X,
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  CodeXml,
  Eye,
  SlidersHorizontal,
  RotateCcw,
  Magnet,
  Layers,
  PanelsTopLeft,
  ListCollapse,
  ToggleRight,
  Play,
  Pause,
  Copy,
  Check,
  Maximize2,
  Sparkles,
  Bell,
  Columns3,
  Search,
  Rows3,
  MessageSquareText,
  GalleryHorizontalEnd,
  ChartPie,
  Columns2,
  TextCursorInput,
  ListChecks,
  ArrowLeftRight,
  Mail,
  MessageCircle,
  CalendarDays,
  CloudUpload,
  CircleDot,
  Command,
  ListOrdered,
  ChartArea,
  Palette,
  Milestone,
  Table2,
  KeyRound,
  Tags,
  Star,
  Compass,
  Inbox,
  GitCommitVertical,
  LoaderCircle,
  Scan,
  Crop,
  Grid3x3,
  ListFilter,
  Hash,
}
const icon = (name) => '<i data-lucide="' + name + '"></i>'
function renderIcons() {
  createIcons({ icons, attrs: { 'aria-hidden': 'true' } })
  document
    .querySelectorAll('svg[data-lucide]')
    .forEach((node) => node.removeAttribute('data-lucide'))
}
hljs.registerLanguage('html', xml)
hljs.registerLanguage('css', css)
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const doc = document.documentElement
const params = { mass: 1, pull: 1, bounce: 1 }
const field = createField(params)
const physicsNames = { mass: 'Mass', pull: 'Pull', bounce: 'Bounce' }
const settings = $('#settings'),
  physics = $('#physics')
$('#sliders').innerHTML = Object.entries(physicsNames)
  .map(
    ([key, title]) =>
      `<label>${title}<output></output><input class="g-range" data-key="${key}" aria-label="${title}" type="range" min="${key === 'mass' ? 0.5 : 0}" max="2" value="1" step=".1"></label>`,
  )
  .join('')
const format = (v) => v.toFixed(1) + '×'
let savedPull = 1
function setValues() {
  if (params.pull > 0) savedPull = params.pull
  $$('.toggle input').forEach((el) => (el.checked = params.pull > 0))
  for (const key in params) doc.style.setProperty('--g-' + key, params[key])
  $$('.g-range').forEach((el) => {
    const value = params[el.dataset.key || 'mass']
    el.value = value
    el.parentElement.querySelector('output').value = format(value)
  })
  gravita.refresh()
  field.wake()
}
document.addEventListener('input', (e) => {
  if (e.target.matches('.toggle input')) {
    params.pull = e.target.checked ? savedPull : 0
    setValues()
  }
  if (e.target.matches('.g-range')) {
    params[e.target.dataset.key || 'mass'] = e.target.valueAsNumber
    setValues()
  }
})
$('#reset').onclick = () => {
  Object.assign(params, { mass: 1, pull: 1, bounce: 1 })
  setValues()
}
function togglePanel(show) {
  physics.hidden = !show
  settings.setAttribute('aria-expanded', show)
}
settings.onclick = () => togglePanel(physics.hidden)
$('#physics button').onclick = () => {
  togglePanel(false)
  settings.focus()
}
const navToggle = $('#nav-toggle')
function toggleNav(show) {
  navToggle.setAttribute('aria-expanded', show)
  $('#nav').classList.toggle('open', show)
  navToggle.innerHTML = icon(show ? 'x' : 'menu')
  renderIcons()
}
navToggle.onclick = () => toggleNav(!$('#nav').classList.contains('open'))
document.addEventListener('click', (e) => {
  if (!e.target.closest('.controls')) togglePanel(false)
  if (!e.target.closest('#nav-toggle') && $('#nav').classList.contains('open')) toggleNav(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!physics.hidden) {
      togglePanel(false)
      settings.focus()
    }
    if ($('#nav').classList.contains('open')) {
      toggleNav(false)
      navToggle.focus()
    }
  }
})
function syncButtons() {
  for (const [el, label, img] of [
    [
      $('#pause'),
      field.paused ? 'Play animation' : 'Pause animation',
      field.paused ? 'play' : 'pause',
    ],
    [
      $('#theme'),
      doc.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
      doc.dataset.theme === 'light' ? 'moon' : 'sun',
    ],
  ]) {
    el.title = label
    el.setAttribute('aria-label', label)
    el.innerHTML = icon(img)
  }
  renderIcons()
}
$('#pause').onclick = () => {
  field.paused = !field.paused
  syncButtons()
}
$('#theme').onclick = () => {
  doc.dataset.theme = doc.dataset.theme === 'light' ? 'dark' : 'light'
  try {
    localStorage.setItem('gravita-theme', doc.dataset.theme)
  } catch {
    // The theme still works for this page when storage is blocked.
  }
  field.resize()
  syncButtons()
}

function snippet(component) {
  return (
    component.html +
    (component.js ? '\n<script type="module">\n' + component.js + '\n</script>' : '')
  )
}
function block(source, language = 'html') {
  return `<div class="source"><div class="row"><span>${language.toUpperCase()}</span><button class="icon copy" title="Copy code" aria-label="Copy code">${icon('copy')}</button></div><pre tabindex="0"><code>${hljs.highlight(source, { language }).value}</code></pre></div>`
}
const modes = { date: 'Date', 'datetime-local': 'Date + time', time: 'Time' }
function pickerControls(full) {
  const buttons = Object.entries(modes)
    .map(
      ([type, label]) =>
        `<button type="button" data-mode="${type}" aria-pressed="${picker.type === type}">${label}</button>`,
    )
    .join('')
  const settings = [
    ['format', 'Date format', { short: 'Short', medium: 'Medium', long: 'Long', full: 'Full' }],
    ['week', 'Week starts', { 1: 'Monday', 0: 'Sunday' }],
    ['layout', 'Layout', { week: 'Week strip', compact: 'Compact' }],
    ['clock', 'Clock', { 24: '24-hour', 12: '12-hour' }],
    [
      'step',
      'Minute interval',
      {
        60: '1 minute',
        300: '5 minutes',
        600: '10 minutes',
        900: '15 minutes',
        1800: '30 minutes',
        3600: '60 minutes',
      },
    ],
  ]
  const selects = settings
    .map(([key, label, values]) => {
      const visible = ['clock', 'step'].includes(key)
        ? picker.type !== 'date'
        : picker.type !== 'time'
      return `<label ${visible ? '' : 'hidden'}>${label}<select data-option="${key}">${Object.entries(
        values,
      )
        .map(
          ([keyValue, text]) =>
            `<option value="${keyValue}" ${picker[key] === keyValue ? 'selected' : ''}>${text}</option>`,
        )
        .join('')}</select></label>`
    })
    .join('')
  return `<div class="picker-modes" role="group" aria-label="Picker mode">${buttons}</div>${pickerMarkup()}${full ? `<div class="picker-options">${selects}</div>` : ''}`
}
const pickerValues = new WeakMap()
function configurePicker(control, key, value) {
  const parent = control.closest('.demo')
  picker[key] = value
  for (const demo of $$('.demo.due')) {
    const input = demo.querySelector('.g-date > input')
    const state = pickerValues.get(demo) || {}
    if (input.type !== 'time') state.date = input.value.slice(0, 10)
    if (input.type !== 'date') state.time = input.value.split('T').at(-1)
    pickerValues.set(demo, state)
    demo.querySelector('.picker-config').innerHTML = pickerControls(!!demo.closest('#detail'))
    const next = demo.querySelector('.g-date > input')
    const now = new Date()
    const date =
      state.date ||
      [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-')
    const [h, m] = state.time
      ? state.time.split(':').map(Number)
      : [now.getHours(), now.getMinutes()]
    const interval = Number(picker.step) / 60
    const time =
      String(h).padStart(2, '0') +
      ':' +
      String(Math.floor(m / interval) * interval).padStart(2, '0')
    if (!input.value) next.removeAttribute('data-today')
    else next.value = next.type === 'time' ? time : next.type === 'date' ? date : date + 'T' + time
    demo.parentElement.querySelector('.source code').innerHTML = hljs.highlight(pickerMarkup(), {
      language: 'html',
    }).value
  }
  gravita.refresh()
  parent
    .querySelector(key === 'type' ? '[data-mode="' + value + '"]' : '[data-option="' + key + '"]')
    .focus({ preventScroll: true })
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('.picker-modes [data-mode]')
  if (button) configurePicker(button, 'type', button.dataset.mode)
})
document.addEventListener('change', (e) => {
  if (e.target.matches('.picker-options select'))
    configurePicker(e.target, e.target.dataset.option, e.target.value)
})

function demo(c, full = false) {
  let html = c.html
  if (full && c.type === 'records')
    html =
      `<label class="table-options">Row actions
    <select><option value="both">Button and menu</option><option value="button">Button only</option><option value="menu">Menu only</option><option value="none">None</option></select>
  </label>` + html
  if (c.type === 'due') html = '<div class="picker-config">' + pickerControls(full) + '</div>'
  if (c.type === 'commands')
    html = '<div class="key-art" aria-hidden="true"><span>⌘</span><span>K</span></div>' + html
  if (full && c.type === 'rating') html = html.replaceAll('name="rating"', 'name="rating-preview"')
  if (full && c.type === 'layouts') html = html.replaceAll('name="layout"', 'name="layout-preview"')
  if (full && c.type === 'modal') html = html.replaceAll('"gravita"', '"gravita-full"')
  const buttonIcon = { magnet: 'sparkles', modal: 'panels-top-left', notification: 'bell' }[c.type]
  if (buttonIcon) html = html.replace(/<button[^>]*>/, (tag) => tag + icon(buttonIcon))
  if (c.type === 'hint') {
    html = `<div class="storage"><div>Storage ${html}<strong>68%</strong></div>
      <progress aria-label="Storage used" value="68" max="100"></progress></div>`
  }
  if (c.type === 'channels') {
    const symbols = ['mail', 'bell', 'message-circle']
    html = html.replace(
      /<input [^>]+name="channels"[^>]*>/g,
      (input) => input + icon(symbols.shift()),
    )
  }
  if (c.type === 'email') html = html.replace('<label>', icon('mail') + '<label>')
  if (c.type === 'mass') html = html.replace('<input', '<output></output><input')
  return `<div class="demo ${c.type}"><div class="pattern" aria-hidden="true"></div>${html}</div>`
}
const title = (c) => `<h4 class="component-name">${icon(c.icon)}${c.name}</h4>`
const topicTitle = (group) =>
  `<h3 class="topic-title">${icon(group.icon)}${group.name}<span>${group.items.length}</span></h3>`
const componentId = (c) => components.indexOf(c)
const filters = [{ id: 'components', name: 'All', items: components }, ...categories]
$('.topics').innerHTML = filters
  .map(
    (group) =>
      `<a href="#${group.id}">${group.name}${group.id === 'components' ? ` <span>${group.items.length}</span>` : ''}</a>`,
  )
  .join('')
$('#gallery').innerHTML = categories
  .map(
    (group) => `<section class="topic" data-topic="${group.id}" aria-label="${group.name}">
  <div class="topic-heading">${topicTitle(group)}
    <button class="back-index" title="Back to categories" aria-label="Back to categories">${icon('arrow-up')}</button>
  </div>
  <div class="topic-grid">
  ${group.items
    .map(
      (
        c,
      ) => `<article class="example g-react"><div class="row">${title(c)}<button class="icon expand" data-idx="${componentId(c)}" data-g-open="detail" aria-label="Expand ${c.name}">${icon('maximize-2')}</button></div>
  ${demo(c)}${block(snippet(c))}</article>`,
    )
    .join('')}
  </div></section>`,
  )
  .join('')
for (const button of $$('.back-index'))
  button.onclick = () => {
    $('.topics [aria-current]').focus({ preventScroll: true })
    $('#components').scrollIntoView()
  }
const finder = $('#find-component')
function filterComponents(topic) {
  const words = finder.value.trim().toLowerCase().split(/\s+/)
  let total = 0
  for (const section of $$('#gallery .topic')) {
    const show = topic === 'components' || topic === section.dataset.topic
    let matches = 0
    for (const card of section.querySelectorAll('.example')) {
      const name = card.querySelector('.component-name').textContent.toLowerCase()
      card.hidden = !show || !words.every((word) => name.includes(word))
      if (!card.hidden) matches++
    }
    section.hidden = !matches
    section.querySelector('.topic-title span').textContent = matches
    total += matches
  }
  $('.catalog-empty').hidden = total > 0
  $('.catalog-status').textContent = total === 1 ? '1 component shown' : total + ' components shown'
  for (const link of $$('.topics a')) {
    if (link.hash === '#' + topic) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
function currentTopic() {
  return categories.find((group) => location.hash === '#' + group.id)?.id || 'components'
}
finder.addEventListener('input', () => {
  filterComponents(currentTopic())
  gravita.refresh()
})
const detail = $('#detail')
detail.addEventListener('change', (e) => {
  if (!e.target.matches('.table-options select')) return
  const html = tableMarkup(e.target.value)
  detail.querySelector('.g-table').outerHTML = html
  detail.querySelector('.source code').innerHTML = hljs.highlight(html, { language: 'html' }).value
  gravita.refresh()
})
function showDetail(e) {
  const c = components[e.currentTarget.dataset.idx]
  detail.innerHTML = `<div class="row">${title(c)}<form method="dialog"><button class="icon" aria-label="Close preview">${icon('x')}</button></form></div>
    <p>${c.help}</p>${demo(c, true)}${block(snippet(c))}`
  detail.setAttribute('aria-label', c.name)
  setValues()
  renderIcons()
}
detail.onclose = () => {
  detail.replaceChildren()
  gravita.refresh()
}
function view(code) {
  $('#gallery').classList.toggle('show-code', code)
  $('#preview').setAttribute('aria-pressed', !code)
  $('#code').setAttribute('aria-pressed', code)
  gravita.refresh()
}
$('#preview').onclick = () => view(false)
$('#code').onclick = () => view(true)
document.addEventListener('click', async (e) => {
  const button = e.target.closest('.copy')
  if (button) {
    const code = button.closest('.source').querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      button.innerHTML = icon('check')
      renderIcons()
      setTimeout(() => {
        button.innerHTML = icon('copy')
        renderIcons()
      }, 1600)
      gravita.toast('Code copied', { duration: 2500, trigger: button })
    } catch {
      window.getSelection().selectAllChildren(code)
      gravita.toast('Use your keyboard to copy the selected code', { trigger: button })
    }
  }
})

const start = `<link rel="stylesheet" href="./lib/gravita.css">

<button class="g-button g-primary g-magnet">
  Hello, Gravita UI!
</button>

<script type="module">
  import { initGravita } from './lib/gravita.js'
  const gravita = initGravita()
</script>`
$('#documentation').innerHTML = `
  <div class="eyebrow"><span></span>Gravita UI <b>v1.0.0</b></div>
  <h1>Documentation</h1>
  <h2>Quick start</h2>
  <p>Download the library and unzip it into your project. Add the code below to your HTML page and serve it locally. You can also try the included <code>example.html</code> page.</p>
  <a class="g-button g-primary" href="./gravita-ui.zip" download>${icon('download')}Download library</a>
  ${block(start)}
  <p>CSS handles styles and transitions. The JavaScript module powers interactions such as magnetic motion, form validation, and pagination. Call <code>gravita.refresh()</code> after adding components and <code>gravita.destroy()</code> to remove event listeners.</p>
  <p><a class="g-button" href="./live.html">Open the live example ${icon('arrow-up-right')}</a></p>
  <h2>Physics and colors</h2>
  <p>Set CSS variables for the entire page or override them on individual components. We recommend a mass between 0.5 and 2. Pull and bounce range from 0 to 2.</p>
  ${block(':root {\n  --g-accent: #b7a3ff;\n  --g-mass: 1;\n  --g-pull: 1;\n  --g-bounce: 1;\n}', 'css')}
  <p>More mass slows motion and deepens shadows. Pull controls how far elements move. Bounce controls how they settle back into place. Gravita UI respects the reduced motion setting on your device.</p>
  <h2>Date and time</h2>
  <p>Expand the Date picker below to customize its code. Choose <code>date</code>, <code>datetime-local</code> or <code>time</code>. Times are local, with minute precision. Set <code>step</code> in seconds, such as <code>900</code> for 15 minutes. Use <code>min</code>, <code>max</code> and <code>required</code> to restrict the selection.</p>
  <h2>Table actions</h2>
  <p>Expand Data table in Media &amp; data to choose a button, a dropdown menu or both. Set <code>data-g-row</code> on a button to <code>view</code>, <code>copy</code> or <code>download</code>. Listen for <code>g-row-action</code> to handle custom actions.</p>
  <h2>Components</h2>
  <p>Open a preview to try a component and copy its code.</p>
  <div class="doc-links">${categories.map((group) => `<section>${topicTitle(group)}${group.items.map((c) => `<button data-idx="${componentId(c)}" data-g-open="detail"><span class="component-name">${icon(c.icon)}${c.name}</span>${icon('arrow-up-right')}</button>`).join('')}</section>`).join('')}</div>
`
$$('[data-g-open=detail]').forEach((button) => (button.onclick = showDetail))

const gravita = initGravita()
function markCurrent(hash) {
  for (const a of $$('#nav a')) {
    if (a.hash === hash) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', () => {
  if (!$('#home').hidden) {
    const top = $('#components').getBoundingClientRect().top
    markCurrent(top < innerHeight * 0.42 ? '#components' : '#home')
  }
})
function route() {
  // Keep existing bookmarks working after the switch to English URLs.
  const legacy = {
    '#etusivu': '#home',
    '#komponentit': '#components',
    '#dokumentaatio': '#documentation',
  }
  if (legacy[location.hash]) history.replaceState(null, '', legacy[location.hash])
  const hash = location.hash || '#home'
  const docs = hash === '#documentation'
  const skip = $('.skip')
  skip.href = docs ? '#documentation' : '#components'
  skip.textContent = docs ? 'Skip to documentation' : 'Skip to components'
  $('#home').hidden = docs
  $('#documentation').hidden = !docs
  if (detail.open) detail.close()
  const topic = currentTopic()
  finder.value = ''
  filterComponents(topic)
  markCurrent(topic === 'components' ? hash : '#components')
  document.title = docs ? 'Documentation — Gravita UI' : 'Gravita UI — Design in motion.'
  if (hash === '#components' || topic !== 'components') $('#components').scrollIntoView()
  else window.scrollTo(0, 0)
  gravita.refresh()
}
$('.skip').addEventListener('click', (event) => {
  const section = $(event.currentTarget.hash)
  section.focus({ preventScroll: true })
})
window.addEventListener('hashchange', route)
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href^="#"]')?.hash === location.hash && location.hash) route()
})
route()
syncButtons()
setValues()
