import { initGravita } from './lib/gravita.js'

const $ = (q) => document.querySelector(q)
const $$ = (q) => [...document.querySelectorAll(q)]
const icon = (name) =>
  `<svg class="ico" aria-hidden="true"><use href="./studio-icons.svg#${name}"></use></svg>`
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const day = (delta) => {
  const d = new Date()
  d.setDate(d.getDate() + delta)
  return d.toLocaleDateString('sv-SE')
}
const short = (date) =>
  new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const key = 'gravita-orbit-v1'
const scenes = ['lyra', 'cygnus', 'sol', 'dusk']
const tasks = ['Cover selected', 'Client review', 'Ready to publish']
const routes = {
  overview: 'LayoutDashboard',
  projects: 'FolderKanban',
  library: 'Images',
  analytics: 'ChartNoAxesCombined',
  settings: 'Settings2',
}
const title = (name) => name[0].toUpperCase() + name.slice(1)
const labels = {
  overview: 'Studio overview',
  projects: 'Projects',
  library: 'Media library',
  analytics: 'Analytics',
  settings: 'Studio settings',
}
const path = (id) => '#project-' + id
const seed = {
  projects: [
    ['Lyra', 'Lumen', 0, 12840, 3],
    ['Cygnus', 'North', 1, 6210, 2],
    ['Solstice', 'Forma', 2, 4952, 3],
    ['Afterglow', 'Lumen', 3, 850, 1],
    ['Icefield', 'North', 1, 1740, 2],
    ['Solar winds', 'Forma', 2, 572, 1],
  ].map(([name, client, index, views, count], i) => ({
    id: String(i),
    name,
    client,
    asset: scenes[index],
    views,
    due: day(i + 1),
    tags: ['Editorial', 'Landscape'],
    tasks: tasks.slice(0, count),
    rating: i ? 0 : 4,
  })),
  assets: scenes.map((id) => ({ id, name: title(id), src: './scenes/' + id + '.webp' })),
  order: ['0', '1', '2', '3'],
  events: [
    ['Lyra published', 'Lumen approved the final artwork.', 'mint', '2m'],
    ['Cygnus in review', 'North is reviewing the latest cover.', 'violet', '24m'],
    ['Solstice updated', 'A new cover was added to the collection.', 'amber', '1h'],
    ['Afterglow created', 'A new project was started for Lumen.', 'violet', '3h'],
  ].map(([name, note, tone, time], i) => ({
    name,
    note,
    tone,
    time,
    id: String(i),
    unread: i < 2,
  })),
  accent: '#bba4ff',
  motion: true,
  layout: 'grid',
}
let state = seed
try {
  state = JSON.parse(localStorage.getItem(key) ?? localStorage.getItem('gravity-orbit-v1')) || seed
} catch {}
const project = (id) => state.projects.find((p) => p.id === id)
const asset = (id) => state.assets.find((a) => a.id === id)
const cover = (p) => p.cover || asset(p.asset).src
const status = (p) => ['Draft', 'Draft', 'Review', 'Live'][p.tasks.length]
const link = (name) => `<a href="#${name}">${icon(routes[name])}${title(name)}</a>`
const newButton = `<button class="g-button g-primary g-magnet" data-g-open="create">${icon('Plus')}New project</button>`
const nav = Object.keys(routes)
$('nav').innerHTML = nav.map(link).join('')
const gravita = initGravita()
function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    gravita.toast('Browser storage is full or unavailable. Changes are temporary.')
    return
  }
  if (message) gravita.toast(message)
}
function log(name, note) {
  state.events.unshift({
    id: crypto.randomUUID(),
    name,
    note,
    tone: 'mint',
    time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    unread: true,
  })
  state.events.length = Math.min(20, state.events.length)
}
function theme() {
  const color = state.accent
  const root = document.documentElement.style
  root.setProperty('--g-accent', color)
  const [r, g, b] = color.match(/\w\w/g).map((n) => parseInt(n, 16))
  root.setProperty('--g-ink', r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#131020' : '#ffffff')
  root.setProperty('--g-pull', state.motion ? 1 : 0)
  root.setProperty('--g-bounce', state.motion ? 1 : 0)
}
function top(active) {
  for (const a of $$('nav a'))
    if (a.hash === '#' + active) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  $('header').innerHTML =
    `<div class="crumb"><span>Workspace</span>${icon('ChevronRight')}${title(active)}</div>
  <a class="compact-brand" href="#overview">${icon('Orbit')}Orbit Studio</a>
  <div class="g-command">
  <button aria-haspopup="dialog" aria-label="Quick actions ⌘ K" aria-keyshortcuts="Meta+k Control+k"><span>Quick actions</span><kbd aria-hidden="true">⌘ K</kbd></button>
  <div hidden>${nav.map((n) => `<a href="#${n}" data-icon="↗">${labels[n]}</a>`).join('')}${state.projects.map((p) => `<a data-icon="◫" href="${path(p.id)}">Open ${escape(p.name)}</a>`).join('')}</div></div>
  <button class="bell" data-g-open="notifications" aria-label="Notifications">${icon('Bell')}<i ${state.events.some((e) => e.unread) ? '' : 'hidden'}></i></button>
  <details class="g-menu user"><summary aria-label="JD profile menu">JD</summary><div>${link('settings')}<a href="${$('.back').getAttribute('href')}">${icon('ArrowLeft')}Gravita UI</a></div></details>`
}
const heading = (name, action = '') =>
  `<div class="heading"><h1>${escape(name)}</h1>${action}</div>`
const more = (label, to) => `<a class="more" href="${to}">${label}${icon('ArrowUpRight')}</a>`
const panel = (name, html, action = '', css = '') =>
  `<section class="panel g-react ${css}"><div class="row"><h2>${name}</h2>${action}</div>${html}</section>`
const dialog = (id, name, body) =>
  `<dialog class="g-dialog" id="${id}" aria-label="${name}"><div class="row"><h2>${name}</h2><form method="dialog"><button class="close" aria-label="Close">${icon('X')}</button></form></div>${body}</dialog>`
function dialogs() {
  const inbox = dialog(
    'notifications',
    'Notifications',
    `<section class="g-inbox" aria-label="Studio updates">${state.events.map((e) => `<button data-id="${e.id}" ${e.unread ? 'data-unread' : ''}><span data-avatar="${e.tone}">${escape(e.name[0])}</span><span>${escape(e.name)}</span><time>${e.time}</time></button>`).join('')}</section>`,
  )
  return (
    inbox +
    dialog(
      'create',
      'New project',
      `<form class="g-steps" data-finish="Create project" aria-label="New project">
  <section data-step="Details">
    <div class="g-field"><label>Project name</label><input name="name" required pattern=".*\\S.*" maxlength="40" placeholder="Untitled project" data-error="Enter a project name."><small></small></div>
    <div class="g-combobox"><input name="client" aria-label="Client" autocomplete="off" placeholder="Find or enter a client" maxlength="40"><ul role="listbox" aria-label="Clients" hidden>${[...new Set(state.projects.map((p) => p.client))].map((name) => `<li role="option">${escape(name)}</li>`).join('')}</ul></div>
    <div class="g-date"><input type="date" name="due" aria-label="Due date" data-format="long" data-week-start="1" value="${day(7)}"></div>
  </section>
  <section data-step="Artwork" hidden>Choose a cover
    <div class="g-deck">${state.assets
      .slice(0, 3)
      .map(
        (a, i) =>
          `<button type="button" class="g-card" data-asset="${a.id}" aria-pressed="${i === 1}" aria-label="${escape(a.name)}"><img alt="" src="${a.src}"></button>`,
      )
      .join('')}</div>
    <div class="g-tags" data-name="tags" data-limit="5" data-suggestions="Editorial,Landscape,Campaign,Social"><label>Tags</label><input type="text" placeholder="Add tags…" autocomplete="off" maxlength="32"></div>
  </section>
  <section data-step="Review" hidden><img class="review-cover" src="${state.assets[1].src}" alt="Selected cover"><strong data-field="name"></strong><span data-field="client"></span><span data-field="due"></span><span data-field="tags"></span></section>
  <section data-complete hidden>Project created</section></form>`,
    )
  )
}
function table(items, full = false, pageSize = 4) {
  if (!items.length) return '<p>No projects match these filters.</p>'
  return `<div class="g-pagination" data-page-size="${pageSize}" data-label="Project pages"><div class="g-table"><table aria-label="Projects"><thead><tr>
    <th data-sort="text">Project</th><th data-sort="text">Status</th>${full ? '<th data-sort="text">Due</th>' : ''}<th data-sort="number">Views</th><th>Actions</th>
    </tr></thead><tbody data-items>${items
      .map(
        (p) => `<tr data-project="${p.id}">
    <td><a href="${path(p.id)}"><img alt="" src="${cover(p)}"><span>${escape(p.name)}</span></a></td>
    <td><span data-state="${status(p).toLowerCase()}">${status(p)}</span></td>
    ${full ? `<td data-value="${p.due}">${p.due ? short(p.due) : '—'}</td>` : ''}
    <td data-value="${p.views}">${p.views.toLocaleString('en-US')}</td>
    <td class="g-row-actions"><button type="button" class="g-row-button" data-g-row="view" aria-label="View ${escape(p.name)}" title="Open project"></button>
    <details class="g-menu"><summary aria-label="Actions for ${escape(p.name)}">•••</summary><div><button data-g-row="copy">Copy row</button><button data-g-row="download">Download JSON</button></div></details></td></tr>`,
      )
      .join('')}</tbody></table></div></div>`
}
const historyList = () =>
  `<section class="g-timeline" aria-label="Recent activity">${state.events
    .slice(0, 4)
    .map(
      (e, i) =>
        `<details data-tone="${e.tone}" ${i ? '' : 'open'}><summary>${escape(e.name)}<time>${e.time}</time></summary>${escape(e.note)}</details>`,
    )
    .join('')}</section>`
const daily = [
  1260, 1640, 1380, 1920, 1410, 1090, 1770, 1480, 2150, 1620, 2180, 1820, 2490, 2010, 1740, 2280,
  1980, 2380, 2090, 2860, 2020, 1640, 2290, 2580, 2220, 2450, 3090, 2840, 2990, 3580,
]
function chart(n = 14) {
  return `<div class="g-area" aria-label="Daily views" data-labels="${daily
    .slice(-n)
    .map((_, i) => short(day(i - n + 1)))
    .join(',')}" data-values="${daily.slice(-n).join(' ')}"></div>`
}
function overview() {
  return (
    heading('Studio overview', newButton) +
    `<div class="grid dashboard">
  <section class="g-carousel g-react" aria-label="Featured projects"><div class="featured">${icon('Sparkles')}Featured</div>
    ${state.order
      .map(project)
      .map(
        (p, i) =>
          `<figure ${i ? 'hidden' : ''}><img src="${cover(p)}" alt=""><figcaption><a href="${path(p.id)}">${escape(p.name)} ${icon('ArrowUpRight')}</a></figcaption></figure>`,
      )
      .join('')}
  </section>
  ${panel('Gallery views', chart(), more('Analytics', '#analytics'), 'stats')}
  ${panel('Recent projects', table(state.projects.slice(0, 4)), more('View all', '#projects'), 'projects')}
  ${panel('Activity', historyList(), '<button class="more" data-g-open="notifications">Inbox ' + icon('ArrowUpRight') + '</button>')}
  </div>`
  )
}
function projects() {
  const clients = [...new Set(state.projects.map((p) => p.client))].sort()
  const counts = Array.from(
    { length: 26 },
    (_, i) => state.projects.filter((p) => Math.floor(p.views / 500) === i).length + 0.12,
  )
  return (
    heading('Projects', newButton) +
    panel(
      'All projects',
      `<div class="filters">
    <input id="filter" type="search" aria-label="Find projects" placeholder="Search projects or clients…">
    <div class="g-interval" role="group" aria-label="Views"  data-bars="${counts.join(' ')}">
    ${['Minimum', 'Maximum'].map((name, i) => `<input type="range" min="0" max="13000" step="100" value="${i * 13000}" aria-label="${name} views">`).join('')}</div></div>
    <div class="filters options">
      <details class="g-multiselect">
        <summary>Clients</summary>
        <input type="search" aria-label="Filter clients" placeholder="Find a client…">
        <div>${clients.map((client) => `<label class="g-check"><input type="checkbox" name="clients" value="${escape(client)}">${escape(client)}</label>`).join('')}</div>
      </details>
      <div class="g-stepper"><label>Rows per page</label><input id="page-size" type="number" min="1" max="50" value="4" required></div>
    </div>
    <div id="rows">${table(state.projects, true)}</div>`,
      '',
      'projects',
    )
  )
}

function detail(p) {
  const photo = asset(p.asset)
  const intensity = p.intensity ?? 155
  return (
    `<a class="more" href="#projects">${icon('ArrowLeft')}Projects</a>` +
    heading(
      p.name,
      '<button class="g-button g-primary g-magnet" data-g-open="crop">' +
        icon('Crop') +
        'Edit cover</button>',
    ) +
    `<div class="grid">
  ${panel('Cover', `<div class="g-lightbox single"><button><img src="${cover(p)}" alt="${escape(p.name)}"></button></div><div class="metadata"><span>${escape(p.client)}</span>${p.due ? `<span>${icon('CalendarDays')}Due ${short(p.due)}</span>` : ''}${p.tags.map((t) => `<small>${escape(t)}</small>`).join('')}</div>`, `<a class="more" download="cover.webp" href="${cover(p)}">Download ${icon('Download')}</a>`)}
  ${panel(
    'Production',
    `<div class="g-progress"><label>Project progress</label><progress max="3" value="${p.tasks.length}"></progress></div>
  <fieldset class="g-checks" aria-label="Production tasks"><label><input type="checkbox" data-select-all>All tasks</label>${tasks.map((t, i) => `<label><input type="checkbox" value="${i}" ${p.tasks.includes(t) ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>
  <fieldset class="g-rating"><legend>Rate the cover</legend>${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="rating" value="${n}" aria-label="${n} star${n === 1 ? '' : 's'}" ${p.rating === n ? 'checked' : ''}>`).join('')}</fieldset>
  <div class="g-textarea"><label>Project notes</label><textarea id="notes" rows="3" maxlength="500" placeholder="Add a note…">${escape(p.notes || '')}</textarea></div>`,
    `<span id="status">${status(p)}</span>`,
  )}
  ${panel(
    'Color preview',
    `<div class="g-compare" data-before="Original" data-after="Graded"><div class="g-night"><img style="filter:saturate(${intensity}%)" src="${photo.src}" alt="Color adjustment"></div><img src="${photo.src}" alt="Original image"><input type="range" min="0" max="100" value="45" aria-label="Reveal original"></div>
  <label class="saturation">Saturation <input class="g-range" type="range" id="intensity" value="${intensity}" min="0" max="250"><output>${intensity}%</output></label>`,
  )}
  ${panel('Source image', `<div class="g-lightbox single"><button><img src="${photo.src}" alt="${escape(photo.name)}"></button></div><p>${escape(photo.name)}</p><p>Choose a new source from the media library to reframe this project.</p>`, more('Change', '#library-' + p.id))}
  </div>` +
    dialog(
      'crop',
      'Edit cover',
      `<div class="g-crop" data-action="Use cover" data-x="${p.frame?.x ?? 0.5}" data-y="${p.frame?.y ?? 0.5}" data-zoom="${p.frame?.zoom ?? 1}"><img src="${photo.src}" alt="${escape(photo.name)}"></div><p>Drag the image or use the arrow keys to position it.</p>`,
    )
  )
}
function library(target) {
  const select = target
    ? `<p>Choose a source image for ${escape(target.name)}. This will replace its current cover.</p>`
    : ''
  const images = state.assets
    .map(
      (a) =>
        `<button ${target ? `data-source="${a.id}"` : ''}><img alt="${escape(a.name)}" src="${a.src}"><span>${escape(a.name)}</span></button>`,
    )
    .join('')
  return (
    heading('Media library', target ? more('Cancel', path(target.id)) : '') +
    `<div class="grid">
  ${panel(
    'Images',
    select +
      `<fieldset class="g-radios"><legend>View layout</legend>${['grid', 'list'].map((l) => `<label><input type="radio" name="layout" value="${l}" ${state.layout === l ? 'checked' : ''}><span class="g-layout" data-layout="${l}"></span>${title(l)}</label>`).join('')}</fieldset>
  <div class="album ${target ? 'choose' : 'g-lightbox'}" data-layout="${state.layout}">${images}</div>`,
    `<span class="muted">${state.assets.length} files</span>`,
  )}
  <div class="stack">
  ${panel(
    'Import images',
    `<form id="import"><div class="g-dropzone"><label><input type="file" multiple required name="files" accept=".png,.jpg,.jpeg,.webp" data-max-bytes="5242880" aria-label="Choose images"><span class="g-upload" aria-hidden="true"><span>↑</span></span><strong>Drop files or <span>browse</span></strong><small>PNG, JPG or WebP · 5 MB each</small></label></div>
  <button class="g-button g-primary">Add to library</button></form>`,
  )}
  ${panel(
    'Featured projects',
    `<p>Drag to reorder the overview slideshow.</p><ol class="g-sort" aria-label="Featured projects">${state.order
      .map(project)
      .map(
        (p) =>
          `<li data-id="${p.id}"><img src="${cover(p)}" alt=""><span>${escape(p.name)}</span></li>`,
      )
      .join('')}</ol>`,
  )}
  </div></div>`
  )
}
function analytics() {
  const periods = [7, 14, 30]
  const help = `<span class="g-tooltip"><button class="g-info" aria-label="About these numbers">i</button><span role="tooltip">Sample daily gallery traffic. The percentage compares the selected day with the day before.</span></span>`
  const days = Array.from({ length: 112 }, (_, i) =>
    i >= 82 ? daily[i - 82] : Math.floor(3700 * Math.sin(i * 12.23) ** 2),
  )
  return (
    heading('Analytics') +
    `<div class="grid">
  ${panel('Gallery views', `<div class="g-tabs"><div role="tablist" aria-label="Reporting period">${periods.map((n, i) => `<button role="tab" aria-selected="${i === 1}">${n} days</button>`).join('')}</div>${periods.map((n, i) => `<div role="tabpanel" ${i === 1 ? '' : 'hidden'}>${chart(n)}</div>`).join('')}</div>`, help)}
  ${panel('Project status', `<div class="g-chart" role="group" aria-label="Projects by status"><div>${['Live', 'Review', 'Draft'].map((s, i) => `<button data-value="${state.projects.filter((p) => status(p) === s).length}" data-color="${['#aa89ff', '#63ddca', '#ffb46f'][i]}">${s}</button>`).join('')}</div></div>`)}
  ${panel('Views by day', `<div class="g-heatmap" aria-label="Views per day" data-start="${day(-111)}" data-values="${days.join(' ')}"></div>`, '<span class="muted">16 weeks</span>')}
  ${panel('Activity', historyList())}
  </div>`
  )
}
function settings() {
  return (
    heading('Studio settings') +
    `<div class="grid">
  ${panel(
    'Appearance',
    `<p>Accent color</p><div class="g-color" data-swatches="#bba4ff #769fff #59e4c4 #ffae67 #ff8cb4"><input type="color" value="${state.accent}" aria-label="Accent color"></div>
  <label class="g-switch"><input type="checkbox" id="motion" role="switch" ${state.motion ? 'checked' : ''}>Magnetic pull</label><button id="defaults" class="g-button">Restore appearance</button>`,
  )}
  ${panel('Presentation break', `<p>Hide the studio during a screen share. This demo curtain resets on reload. Use a sample code only.</p><form id="pause"><div class="g-password"><label>Temporary code</label><input autocomplete="new-password" type="password" minlength="4" required placeholder="Sample code"></div><button class="g-button g-primary">Hide studio</button></form>`)}
  ${panel('Studio guide', `<div class="g-accordion"><details open><summary>Where are my changes stored?</summary><div>Projects and resized images stay in this browser. The gallery traffic and initial projects are sample data.</div></details><details><summary>How do I change a cover?</summary><div>Open a project with the eye button. Select Change next to the source image, then use Edit cover to crop it.</div></details><details><summary>How do I feature a project?</summary><div>New projects appear first on the overview. Reorder the four featured projects in the media library.</div></details></div>`)}
  </div>` +
    dialog(
      'curtain',
      'Presentation paused',
      `<form id="resume"><div class="g-password"><label>Temporary code</label><input type="password" required autocomplete="off"></div><button class="g-button g-primary">Resume studio</button></form>`,
    )
  )
}
let current, temporaryCode
function render() {
  temporaryCode = null
  const [route, id] = location.hash.slice(1).split('-')
  current = project(id)
  const view =
    route === 'project' && current ? 'project' : Object.hasOwn(routes, route) ? route : 'overview'
  for (const item of $$('dialog[open]')) item.close()
  top(view === 'project' ? 'projects' : view)
  $('#page').innerHTML = { overview, projects, project: detail, library, analytics, settings }[
    view
  ](current)
  $('#dialogs').innerHTML = dialogs()
  document.title = $('h1').textContent + ' · Orbit Studio'
  gravita.refresh()
  window.scrollTo(0, 0)
}
theme()
render()
window.addEventListener('hashchange', render)
document.addEventListener('g-complete', (e) => {
  const data = e.detail
  const p = {
    id: crypto.randomUUID().replaceAll('-', ''),
    name: data.get('name').trim(),
    client: data.get('client').trim() || 'Independent',
    asset: $('.g-deck [aria-pressed=true]').dataset.asset,
    due: data.get('due'),
    tags: data.getAll('tags'),
    tasks: [tasks[0]],
    rating: 0,
    views: 0,
  }
  state.projects.unshift(p)
  state.order = [p.id, ...state.order.slice(0, 3)]
  log(p.name + ' created', 'A new project for ' + p.client + '.')
  $('#create').close()
  save('Project created')
  location.hash = path(p.id)
})
document.addEventListener('g-row-action', (e) => {
  if (e.detail.action === 'view') {
    e.preventDefault()
    location.hash = path(e.target.dataset.project)
  }
})
document.addEventListener('g-reorder', (e) => {
  state.order = e.detail.order
  save('Slideshow updated')
})
document.addEventListener('g-inbox-change', (e) => {
  state.events.forEach((item) => (item.unread = e.detail.unread.includes(item.id)))
  $('.bell i').hidden = !e.detail.unread.length
  save()
})
document.addEventListener('g-crop', (e) => {
  e.preventDefault()
  const { x, y, zoom } = e.detail
  current.frame = { x, y, zoom }
  current.cover = e.detail.canvas.toDataURL('image/webp', 0.9)
  log(current.name + ' updated', 'A new cover was saved.')
  save('Cover saved')
  render()
})
document.addEventListener('click', (e) => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.matches('.g-card')) $('.review-cover').src = button.querySelector('img').src
  if (button.dataset.source) {
    current.asset = button.dataset.source
    delete current.cover
    delete current.frame
    log(current.name + ' updated', 'The source image changed.')
    save('Source updated')
    location.hash = path(current.id)
  }
  if (button.id === 'defaults') {
    state.accent = '#bba4ff'
    state.motion = true
    theme()
    save('Appearance restored')
    render()
  }
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (el.id === 'page-size' && el.validity.valid) {
    const pagination = $('#rows .g-pagination')
    if (pagination) {
      pagination.dataset.pageSize = el.valueAsNumber
      pagination.dataset.page = 1
      gravita.refresh()
    }
  }
  if (el.matches('#filter,.g-interval input,input[name=clients]')) {
    const [min, max] = $$('.g-interval input').map((n) => n.valueAsNumber)
    const query = $('#filter').value.trim().toLowerCase()
    const clients = $$('input[name=clients]:checked').map((box) => box.value)
    const size = $('#page-size')
    $('#rows').innerHTML = table(
      state.projects.filter(
        (p) =>
          (!clients.length || clients.includes(p.client)) &&
          p.views >= min &&
          p.views <= max &&
          (p.name + ' ' + p.client).toLowerCase().includes(query),
      ),
      true,
      size.validity.valid ? size.valueAsNumber : 4,
    )
    gravita.refresh()
  }
  if (el.id === 'intensity') {
    current.intensity = el.valueAsNumber
    $('.g-night img').style.filter = 'saturate(' + el.value + '%)'
    $('.saturation output').value = el.value + '%'
  }
  if (el.type === 'color') {
    state.accent = el.value
    theme()
  }
  if (el.closest('#resume')) el.setCustomValidity('')
})
document.addEventListener('change', (e) => {
  const el = e.target
  if (el.id === 'notes') {
    current.notes = el.value
    save('Notes saved')
  }
  if (el.name === 'layout') {
    state.layout = el.value
    $('.album').dataset.layout = state.layout
    save()
  }
  if (el.id === 'motion') {
    state.motion = el.checked
    theme()
    save()
  }
  if (el.type === 'color' || el.id === 'intensity') save()
  if (el.name === 'rating') {
    current.rating = el.checked ? Number(el.value) : 0
    save('Rating saved')
  }
  if (el.closest('.g-checks')) {
    const previous = current.tasks.join()
    current.tasks = $$('.g-checks input:checked:not([data-select-all])').map((n) => tasks[n.value])
    if (previous === current.tasks.join()) return
    $('progress').value = current.tasks.length
    $('#status').textContent = status(current)
    save('Progress saved')
  }
})
async function resizeImage(file) {
  const image = new Image()
  const src = URL.createObjectURL(file)
  try {
    image.src = src
    await image.decode()
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    return { id: crypto.randomUUID(), src: canvas.toDataURL('image/webp', 0.86), name: file.name }
  } finally {
    URL.revokeObjectURL(src)
  }
}
document.addEventListener('submit', async (e) => {
  const form = e.target
  if (form.id === 'import') {
    e.preventDefault()
    const files = [...form.elements.files.files]
    form.querySelector('button.g-button').disabled = true
    const imported = []
    for (const file of files)
      try {
        imported.push(await resizeImage(file))
      } catch {
        /* Report unreadable files together. */
      }
    state.assets.unshift(...imported)
    save(
      imported.length +
        ' imported' +
        (files.length > imported.length ? ' · Some files could not be opened' : ''),
    )
    if (form.isConnected) render()
  }
  if (form.id === 'pause') {
    e.preventDefault()
    temporaryCode = form.querySelector('input').value
    form.reset()
    const curtain = $('#curtain')
    curtain.oncancel = (e) => e.preventDefault()
    curtain.showModal()
  }
  if (form.id === 'resume') {
    e.preventDefault()
    const input = form.querySelector('input')
    if (input.value !== temporaryCode) {
      input.setCustomValidity('Enter the code you set for this break.')
      input.reportValidity()
      return
    }
    temporaryCode = null
    form.reset()
    $('#curtain').close()
  }
})
