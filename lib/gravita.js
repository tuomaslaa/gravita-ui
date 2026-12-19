/** A damped spring, integrated in small steps for consistent motion across frame rates. */
export function spring(body, x, y, dt, mass = 1, bounce = 1) {
  const stiffness = 230 / Math.max(0.25, mass)
  const damping = (2 * Math.sqrt(stiffness)) / (1 + 0.48 * bounce)
  for (let t = Math.min(dt, 0.064); t > 0; t -= 0.008) {
    const h = Math.min(0.008, t)
    body.vx += ((x - body.x) * stiffness - damping * body.vx) * h
    body.vy += ((y - body.y) * stiffness - damping * body.vy) * h
    body.x += body.vx * h
    body.y += body.vy * h
  }
  if (Math.abs(body.x - x) + Math.abs(body.y - y) + Math.abs(body.vx) + Math.abs(body.vy) < 0.04) {
    Object.assign(body, { x, y, vx: 0, vy: 0 })
    return false
  }
  return true
}

let tabId = 0

function selectTab(group, selected) {
  const list = group.querySelector(':scope > [role=tablist]')
  if (!list) return
  const tabs = [...list.querySelectorAll(':scope > [role=tab]')]
  const panels = [...group.querySelectorAll(':scope > [role=tabpanel]')]
  if (!tabs.length || tabs.length !== panels.length) return
  const enabled = tabs.filter((tab) => !tab.disabled)
  const active =
    selected || enabled.find((tab) => tab.getAttribute('aria-selected') === 'true') || enabled[0]
  if (!enabled.includes(active)) return

  list.style.setProperty('--g-count', tabs.length)
  list.style.setProperty('--g-index', tabs.indexOf(active))
  tabs.forEach((tab, i) => {
    const panel = panels[i]
    if (!tab.id) tab.id = 'gravita-tab-' + ++tabId
    if (!panel.id) panel.id = tab.id + '-panel'
    tab.setAttribute('aria-controls', panel.id)
    tab.setAttribute('aria-selected', String(tab === active))
    tab.tabIndex = tab === active ? 0 : -1
    panel.setAttribute('aria-labelledby', tab.id)
    if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0
    panel.hidden = tab !== active
  })
  if (selected) active.focus()
}

function setupTabs(root, listen) {
  const selector = '.g-tabs > [role=tablist] > [role=tab]'
  listen(root, 'click', (e) => {
    const tab = e.target.closest(selector)
    if (tab) selectTab(tab.closest('.g-tabs'), tab)
  })
  listen(root, 'keydown', (e) => {
    if (!e.target.matches(selector) || e.altKey || e.ctrlKey || e.metaKey) return
    const list = e.target.parentElement
    const tabs = [...list.querySelectorAll(':scope > [role=tab]:enabled')]
    const i = tabs.indexOf(e.target)
    const step = getComputedStyle(list).direction === 'rtl' ? -1 : 1
    const next = { ArrowRight: i + step, ArrowLeft: i - step, Home: 0, End: tabs.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    selectTab(list.parentElement, tabs[(next + tabs.length) % tabs.length])
  })
}

function setupToasts(root, listen, reduced) {
  const stack = document.createElement('div')
  stack.className = 'g-toasts'
  stack.setAttribute('aria-live', 'polite')
  stack.setAttribute('aria-relevant', 'additions')
  const host = root === document ? document.body : root
  host.append(stack)
  const entries = new Map()
  function clear() {
    for (const remove of entries.values()) remove()
  }
  // Keep the live region inside the active dialog so it remains accessible.
  function mount(container) {
    if (stack.parentElement !== container) {
      clear()
      container.append(stack)
    }
  }
  function toast(message, { duration = 5000, trigger = document.activeElement } = {}) {
    const modal =
      trigger?.closest('dialog[open]') || [...root.querySelectorAll('dialog[open]')].at(-1)
    mount(modal || host)
    if (entries.size >= 3) {
      const oldest = [...entries.keys()].find((item) => !item.contains(document.activeElement))
      entries.get(oldest)()
    }
    const item = document.createElement('div')
    item.className = 'g-toast'
    const text = document.createElement('span')
    text.textContent = message
    const close = document.createElement('button')
    close.type = 'button'
    close.setAttribute('aria-label', 'Dismiss notification')
    close.textContent = '×'
    item.append(text, close)
    stack.append(item)
    let timer,
      closing = false
    const stop = () => clearTimeout(timer)
    function start() {
      stop()
      if (!closing && duration > 0 && !item.matches(':hover, :focus-within'))
        timer = setTimeout(dismiss, duration)
    }
    function remove() {
      stop()
      entries.delete(item)
      item.remove()
    }
    function dismiss() {
      if (closing || !entries.has(item)) return
      closing = true
      stop()
      if (item.contains(document.activeElement)) {
        const neighbor = item.nextElementSibling || item.previousElementSibling
        const destination = neighbor?.querySelector('button') || trigger
        destination?.focus({ preventScroll: true })
      }
      item.inert = true
      if (reduced.matches) return remove()
      item.getAnimations().forEach((animation) => animation.cancel())
      item
        .animate(
          [
            { height: item.offsetHeight + 'px', opacity: 1 },
            {
              height: '0px',
              opacity: 0,
              paddingBlock: 0,
              borderWidth: 0,
              marginBlockStart: 0,
              transform: 'scale(.92)',
            },
          ],
          { duration: 210, easing: 'ease-in', fill: 'forwards' },
        )
        .finished.then(remove, remove)
    }
    entries.set(item, remove)
    close.onclick = dismiss
    close.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        dismiss()
      }
    }
    item.onpointerenter = stop
    item.onpointerleave = start
    close.onfocus = stop
    close.onblur = start
    start()
    return dismiss
  }
  listen(root, 'click', (e) => {
    const trigger = e.target.closest('[data-g-toast]')
    if (trigger) toast(trigger.dataset.gToast, { trigger })
  })
  const onClose = (e) => {
    if (e.target.contains(stack)) mount(host)
  }
  root.addEventListener('close', onClose, true)
  return {
    toast,
    destroy() {
      root.removeEventListener('close', onClose, true)
      clear()
      stack.remove()
    },
  }
}

let widgetId = 0
const nextId = () => 'g-widget-' + ++widgetId

function setupSearch(root, listen) {
  const selector = '.g-combobox > input'
  const listFor = (input) => input.parentElement.querySelector('[role=listbox]')
  function highlight(input, option) {
    const list = listFor(input)
    list.querySelector('[aria-selected=true]')?.setAttribute('aria-selected', 'false')
    if (!option) {
      input.removeAttribute('aria-activedescendant')
      return
    }
    option.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', option.id)
    option.scrollIntoView({ block: 'nearest' })
  }
  function hide(input) {
    highlight(input, null)
    input.setAttribute('aria-expanded', 'false')
    listFor(input).hidden = true
    input.parentElement.querySelector('[role=status]').textContent = ''
  }
  function show(input) {
    const list = listFor(input)
    const query = input.value.trim().toLowerCase()
    let count = 0
    for (const option of list.querySelectorAll('[role=option]')) {
      option.hidden = !option.textContent.toLowerCase().includes(query)
      if (!option.hidden) count++
    }
    highlight(input, null)
    input.setAttribute('aria-expanded', 'true')
    list.hidden = false
    const box = input.getBoundingClientRect()
    const above = box.top > innerHeight - box.bottom && innerHeight - box.bottom < 210
    input.parentElement.toggleAttribute('data-above', above)
    list.scrollTop = 0
    input.parentElement.querySelector('[role=status]').textContent = count ? '' : 'No matches'
  }
  function choose(input, option) {
    input.value = option.textContent.trim()
    input.focus({ preventScroll: true })
    input.dispatchEvent(new Event('input', { bubbles: true }))
    hide(input)
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }
  listen(root, 'focusin', (e) => {
    if (e.target.matches(selector)) show(e.target)
  })
  listen(root, 'focusout', (e) => {
    if (e.target.matches(selector)) hide(e.target)
  })
  listen(root, 'input', (e) => {
    if (e.target.matches(selector) && document.activeElement === e.target) show(e.target)
  })
  // Keep the text field focused while choosing with a mouse.
  listen(root, 'mousedown', (e) => {
    if (e.target.closest('.g-combobox [role=option]')) e.preventDefault()
  })
  listen(root, 'click', (e) => {
    const option = e.target.closest('.g-combobox [role=option]')
    if (option) choose(option.closest('.g-combobox').querySelector('input'), option)
    else if (e.target.matches(selector)) show(e.target)
  })
  listen(root, 'keydown', (e) => {
    const input = e.target
    if (!input.matches(selector) || e.isComposing) return
    const list = listFor(input)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (list.hidden) show(input)
      const choices = [...list.querySelectorAll('[role=option]:not([hidden])')]
      if (!choices.length) return
      const index = choices.findIndex((el) => el.getAttribute('aria-selected') === 'true')
      const next =
        e.key === 'ArrowDown'
          ? (index + 1) % choices.length
          : index <= 0
            ? choices.length - 1
            : index - 1
      highlight(input, choices[next])
    } else if (!list.hidden && e.key === 'Escape') {
      e.preventDefault()
      hide(input)
    } else if (!list.hidden && e.key === 'Enter') {
      const active = list.querySelector('[aria-selected=true]')
      e.preventDefault()
      if (active) choose(input, active)
      else hide(input)
    }
  })
  function refresh() {
    for (const input of root.querySelectorAll(selector)) {
      const list = listFor(input)
      list.id ||= nextId()
      input.setAttribute('role', 'combobox')
      input.setAttribute('aria-autocomplete', 'list')
      input.setAttribute('aria-controls', list.id)
      for (const option of list.querySelectorAll('[role=option]')) option.id ||= nextId()
      if (!input.parentElement.querySelector('[role=status]')) {
        const status = document.createElement('span')
        status.setAttribute('role', 'status')
        input.parentElement.append(status)
      }
      if (input === document.activeElement) show(input)
      else hide(input)
    }
  }
  return {
    refresh,
    destroy() {
      root.querySelectorAll(selector).forEach(hide)
    },
  }
}

function setupTooltips(root, listen) {
  let open
  function close() {
    open?.removeAttribute('data-visible')
    open = null
  }
  function reveal(wrapper) {
    if (open !== wrapper) close()
    open = wrapper
    wrapper.setAttribute('data-visible', '')
    const tip = wrapper.querySelector('[role=tooltip]')
    const bounds = wrapper.getBoundingClientRect()
    const dialog = wrapper.closest('dialog')?.getBoundingClientRect()
    const left = Math.max(0, dialog?.left || 0) + 10
    const right = Math.min(innerWidth, dialog?.right || innerWidth) - 10
    const center = bounds.left + bounds.width / 2
    const half = tip.offsetWidth / 2
    const shift = Math.min(right - center - half, Math.max(left - center + half, 0))
    wrapper.style.setProperty('--g-shift', shift + 'px')
    wrapper.toggleAttribute('data-below', bounds.top < (dialog?.top || 0) + tip.offsetHeight + 12)
  }
  listen(root, 'pointerover', (e) => {
    const wrapper = e.target.closest('.g-tooltip')
    if (wrapper && e.pointerType !== 'touch' && !wrapper.contains(e.relatedTarget)) reveal(wrapper)
  })
  listen(root, 'pointerout', (e) => {
    if (
      open &&
      e.pointerType !== 'touch' &&
      open.contains(e.target) &&
      !open.contains(e.relatedTarget) &&
      !open.matches(':focus-within')
    )
      close()
  })
  listen(root, 'focusin', (e) => {
    const wrapper = e.target.closest('.g-tooltip')
    if (wrapper) reveal(wrapper)
    else close()
  })
  listen(root, 'focusout', (e) => {
    if (open?.contains(e.target)) close()
  })
  listen(root, 'click', (e) => {
    const wrapper = e.target.closest('.g-tooltip')
    if (wrapper) reveal(wrapper)
    else close()
  })
  listen(root, 'keydown', (e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  })
  listen(window, 'resize', () => {
    if (open) reveal(open)
  })
  return {
    close,
    refresh() {
      if (open && !root.contains(open)) close()
      for (const wrapper of root.querySelectorAll('.g-tooltip')) {
        const tip = wrapper.querySelector('[role=tooltip]')
        tip.id ||= nextId()
        const trigger = wrapper.firstElementChild
        const descriptions = new Set(
          (trigger.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean),
        )
        descriptions.add(tip.id)
        trigger.setAttribute('aria-describedby', [...descriptions].join(' '))
      }
    },
  }
}

// Carousel controls are derived from the slides, so the HTML stays usable without scripts.
function setupCarousels(root, listen) {
  function goTo(group, index, direction = 0) {
    const slides = [...group.querySelectorAll(':scope > figure')]
    const current = (index + slides.length) % slides.length
    const dots = group.querySelectorAll('.g-pages button')
    group.dataset.index = current
    group.style.setProperty('--g-direction', direction)
    slides.forEach((slide, i) => {
      slide.hidden = i !== current
      dots[i].setAttribute('aria-current', i === current ? 'true' : 'false')
    })
    group.querySelector('.g-count').textContent =
      String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0')
  }
  function step(group, delta) {
    goTo(group, Number(group.dataset.index) + delta, delta)
  }
  function control(label) {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-label', label)
    return button
  }
  function refresh() {
    for (const group of root.querySelectorAll('.g-carousel')) {
      const slides = [...group.querySelectorAll(':scope > figure')]
      const existing = group.querySelector(':scope > .g-carousel-controls')
      if (existing && existing.querySelectorAll('.g-pages button').length === slides.length)
        continue
      existing?.remove()
      if (!slides.length) continue
      group.setAttribute('aria-roledescription', 'carousel')
      const controls = document.createElement('div')
      controls.className = 'g-carousel-controls'
      const pages = document.createElement('div')
      pages.className = 'g-pages'
      slides.forEach((slide, i) => {
        slide.setAttribute('role', 'group')
        slide.setAttribute('aria-roledescription', 'slide')
        slide.setAttribute('aria-label', i + 1 + ' of ' + slides.length)
        const title = slide.querySelector('figcaption')?.textContent.trim()
        const dot = control(title ? 'Show ' + title : 'Show slide ' + (i + 1))
        dot.dataset.page = i
        pages.append(dot)
      })
      const count = document.createElement('span')
      count.className = 'g-count'
      count.setAttribute('aria-live', 'polite')
      count.setAttribute('aria-atomic', 'true')
      const prev = control('Previous slide'),
        next = control('Next slide')
      prev.dataset.step = -1
      next.dataset.step = 1
      controls.append(count, pages, prev, next)
      controls.hidden = slides.length < 2
      group.append(controls)
      goTo(group, Number(group.dataset.index) || 0)
    }
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-carousel-controls button')
    if (!button) return
    const group = button.closest('.g-carousel')
    if (button.dataset.step) step(group, Number(button.dataset.step))
    else {
      const index = Number(button.dataset.page)
      goTo(group, index, Math.sign(index - Number(group.dataset.index)))
    }
  })
  listen(root, 'keydown', (e) => {
    const group = e.target.closest('.g-carousel')
    if (!group || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    step(group, e.key === 'ArrowRight' ? 1 : -1)
    if (e.target.matches('[data-page]')) group.querySelector('[aria-current=true]').focus()
  })
  let drag
  listen(root, 'pointerdown', (e) => {
    const group = e.target.closest('.g-carousel')
    if (!group || e.target.closest('button,a') || e.button !== 0 || !e.isPrimary || drag) return
    group.setPointerCapture(e.pointerId)
    drag = { group, id: e.pointerId, x: e.clientX }
    group.setAttribute('data-dragging', '')
  })
  listen(root, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = Math.max(-36, Math.min(36, (e.clientX - drag.x) * 0.22))
    drag.group.style.setProperty('--g-drag', dx + 'px')
  })
  function release(e) {
    if (!drag || (e && drag.id !== e.pointerId)) return
    const { group, x } = drag
    drag = null
    group.removeAttribute('data-dragging')
    group.style.removeProperty('--g-drag')
    if (e?.type === 'pointerup' && Math.abs(e.clientX - x) > Math.min(48, group.clientWidth * 0.12))
      step(group, e.clientX < x ? 1 : -1)
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(root, name, release)
  return { refresh, destroy: () => release() }
}

function setupCharts(root, listen) {
  const svgNode = (name, attrs = {}) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    return el
  }
  function display(chart, button) {
    if (!button || button.disabled) return
    const output = chart.querySelector('.g-chart-value')
    if (output.dataset.slice === button.dataset.slice) return
    output.dataset.slice = button.dataset.slice
    output.querySelector('strong').textContent = button.dataset.share
    output.querySelector('span').textContent = button.textContent.trim()
    for (const segment of chart.querySelectorAll('svg g[data-slice]'))
      segment.classList.toggle('g-highlight', segment.dataset.slice === button.dataset.slice)
  }
  function refresh() {
    for (const chart of root.querySelectorAll('.g-chart')) {
      const buttons = [...chart.querySelectorAll('button[data-value]')]
      const values = buttons.map((b) => Math.max(0, Number(b.dataset.value) || 0))
      const total = values.reduce((sum, n) => sum + n, 0)
      const signature = JSON.stringify(
        buttons.map((b) => [b.textContent, b.dataset.value, b.dataset.color]),
      )
      const old = chart.querySelector('.g-chart-dial')
      if (old?.dataset.signature === signature) continue
      old?.remove()
      if (!buttons.length) continue
      const dial = document.createElement('div')
      dial.className = 'g-chart-dial'
      dial.dataset.signature = signature
      const svg = svgNode('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' })
      const defs = svgNode('defs')
      svg.append(
        defs,
        svgNode('circle', { cx: 100, cy: 100, r: 74, stroke: 'var(--g-line)', 'stroke-width': 12 }),
      )
      const output = document.createElement('div')
      output.className = 'g-chart-value'
      output.append(document.createElement('strong'), document.createElement('span'))
      dial.append(svg, output)
      chart.prepend(dial)
      let start = 0
      const nonzero = values.filter(Boolean).length
      buttons.forEach((button, i) => {
        const share = total ? (values[i] * 100) / total : 0
        const hue = button.dataset.color || ['#ac8aff', '#53dbc8', '#ff946e', '#74acff'][i % 4]
        button.style.setProperty('--g-hue', hue)
        button.dataset.slice = i
        button.dataset.share = Number(share.toFixed(1)) + '%'
        button.setAttribute('aria-label', button.textContent.trim() + ', ' + button.dataset.share)
        button.disabled = !share
        if (!share) return
        const gradient = svgNode('linearGradient', { id: nextId(), x1: 0, y1: 0, x2: 0.75, y2: 1 })
        gradient.append(
          svgNode('stop', {
            offset: '0%',
            'stop-color': 'color-mix(in srgb,' + hue + ',white 34%)',
          }),
          svgNode('stop', {
            offset: '100%',
            'stop-color': 'color-mix(in srgb,' + hue + ',#250356 21%)',
          }),
        )
        defs.append(gradient)
        const segment = svgNode('g', { 'data-slice': i })
        const gap = nonzero === 1 ? 0 : Math.min(1.7, share * 0.25)
        segment.style.setProperty('--g-glow', 'color-mix(in srgb,' + hue + ' 55%,transparent)')
        const arc = svgNode('circle', {
          cx: 100,
          cy: 100,
          r: 74,
          pathLength: 100,
          stroke: 'url(#' + gradient.id + ')',
          'stroke-dasharray': share - gap + ' 100',
          transform: 'rotate(' + (start * 3.6 + gap * 1.8 - 90) + ' 100 100)',
        })
        segment.append(arc)
        svg.append(segment)
        start += share
      })
      const selected =
        buttons.find((b) => !b.disabled && b.getAttribute('aria-pressed') === 'true') ||
        buttons.find((b) => !b.disabled)
      for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected))
      if (selected) display(chart, selected)
      else output.textContent = 'No data'
    }
  }
  const getButton = (chart) => chart.querySelector('button[aria-pressed=true]')
  function interact(e) {
    const target = e.target.closest('.g-chart [data-slice]:is(button,g)')
    if (!target) return
    const chart = target.closest('.g-chart')
    const button = chart.querySelectorAll('button[data-value]')[target.dataset.slice]
    if (e.type === 'click') {
      getButton(chart)?.setAttribute('aria-pressed', 'false')
      button.setAttribute('aria-pressed', 'true')
    }
    display(chart, button)
  }
  for (const name of ['pointerover', 'focusin', 'click']) listen(root, name, interact)
  for (const name of ['pointerout', 'focusout'])
    listen(root, name, (e) => {
      const target = e.target.closest('.g-chart [data-slice]:is(button,g)')
      if (!target || target.contains(e.relatedTarget)) return
      const chart = target.closest('.g-chart')
      display(chart, getButton(chart))
    })
  return refresh
}

function syncComparison(input) {
  const group = input.closest('.g-compare')
  const min = Number(input.min || 0),
    max = Number(input.max || 100)
  const percent = ((input.valueAsNumber - min) * 100) / (max - min)
  group.style.setProperty('--g-split', percent + '%')
  input.setAttribute(
    'aria-valuetext',
    Math.round(percent) + '% ' + (group.dataset.before || 'before'),
  )
  if (!group.querySelector('.g-handle')) {
    const handle = document.createElement('span')
    handle.className = 'g-handle'
    handle.setAttribute('aria-hidden', 'true')
    const line = document.createElement('span')
    line.className = 'g-line'
    line.setAttribute('aria-hidden', 'true')
    group.append(line, handle)
  }
}

function setupFields(root, listen, signal) {
  const selector = '.g-field > input'
  function render(input, validate = false) {
    const field = input.parentElement
    const hint = field.querySelector('small')
    const message = field.querySelector('.g-error')
    const clear = field.querySelector('.g-clear')
    const invalid = validate && input.willValidate && !input.validity.valid
    clear.hidden = !input.value || input.readOnly || input.disabled
    input.setAttribute('aria-invalid', String(invalid))
    field.toggleAttribute(
      'data-valid',
      Boolean(input.value && input.willValidate && input.validity.valid),
    )
    if (hint) hint.hidden = invalid
    message.textContent = invalid ? input.dataset.error || input.validationMessage : ''
  }
  function refresh() {
    for (const input of root.querySelectorAll(selector)) {
      const field = input.parentElement
      const label = field.querySelector('label')
      const hint = field.querySelector('small')
      input.id ||= nextId()
      if (label) label.htmlFor = input.id
      if (!input.placeholder) input.placeholder = ' '
      let error = field.querySelector('.g-error')
      if (!error) {
        const clear = document.createElement('button')
        clear.type = 'button'
        clear.className = 'g-clear'
        clear.setAttribute('aria-label', 'Clear ' + (label?.textContent.trim() || 'field'))
        clear.textContent = '×'
        error = document.createElement('span')
        error.className = 'g-error'
        error.setAttribute('aria-live', 'polite')
        field.append(clear, error)
      }
      const ids = new Set(
        (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean),
      )
      for (const el of [hint, error]) {
        if (el) ids.add((el.id ||= nextId()))
      }
      input.setAttribute('aria-describedby', [...ids].join(' '))
      render(input, input.getAttribute('aria-invalid') === 'true')
    }
  }
  listen(root, 'focusout', (e) => {
    if (e.target.matches(selector)) render(e.target, true)
  })
  root.addEventListener(
    'invalid',
    (e) => {
      if (e.target.matches(selector)) render(e.target, true)
    },
    { capture: true, signal },
  )
  listen(root, 'input', (e) => {
    if (e.target.matches(selector))
      render(e.target, e.target.getAttribute('aria-invalid') === 'true')
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-field > .g-clear')
    if (!button) return
    const input = button.parentElement.querySelector('input')
    input.value = ''
    input.focus()
    input.setAttribute('aria-invalid', 'false')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (!e.defaultPrevented) e.target.querySelectorAll(selector).forEach((input) => render(input))
    }),
  )
  return refresh
}

// Keep native controls as the source of truth for submission, constraints and reset.
function setupFormControls(root, listen) {
  const number = '.g-stepper > input[type=number]'
  const notes = '.g-textarea > textarea'
  function labelFor(input) {
    const label = input.parentElement.querySelector(':scope > label')
    if (label) {
      input.id ||= nextId()
      label.htmlFor = input.id
    }
    return label?.textContent.trim() || input.getAttribute('aria-label') || 'value'
  }
  const locked = (input) =>
    input.matches(':disabled') || input.readOnly || input.step.toLowerCase() === 'any'
  function stepper(input) {
    const name = labelFor(input)
    // Let the browser handle fractional steps, step bases and off-grid limits.
    const probe = input.cloneNode()
    for (const direction of ['down', 'up']) {
      let button = input.parentElement.querySelector('[data-g-step="' + direction + '"]')
      const up = direction === 'up'
      if (!button) {
        button = document.createElement('button')
        button.type = 'button'
        button.dataset.gStep = direction
        button.textContent = up ? '+' : '−'
        if (up) input.after(button)
        else input.before(button)
      }
      button.setAttribute('aria-label', (up ? 'Increase ' : 'Decrease ') + name)
      button.disabled = locked(input)
      probe.value = input.value
      if (!button.disabled) up ? probe.stepUp() : probe.stepDown()
      button.setAttribute('aria-disabled', String(button.disabled || probe.value === input.value))
    }
  }
  function textarea(input) {
    labelFor(input)
    let count = input.parentElement.querySelector('.g-form-count')
    if (!count) {
      count = document.createElement('small')
      count.className = 'g-form-count'
      count.id = nextId()
      input.after(count)
      const ids = input.getAttribute('aria-describedby') || ''
      input.setAttribute('aria-describedby', (ids + ' ' + count.id).trim())
    }
    count.hidden = input.maxLength < 0
    count.textContent = count.hidden ? '' : input.textLength + ' / ' + input.maxLength
  }
  function multiselect(group) {
    const summary = group.querySelector('summary')
    const search = group.querySelector('input[type=search]')
    if (!summary || !search) return
    let count = summary.querySelector('.g-form-count')
    if (!count) {
      count = document.createElement('span')
      count.className = 'g-form-count'
      summary.append(count)
    }
    let status = group.querySelector('.g-matches')
    if (!status) {
      status = document.createElement('small')
      status.className = 'g-matches'
      status.setAttribute('role', 'status')
      search.after(status)
    }
    const query = search.value.trim().toLowerCase()
    let selected = 0,
      matches = 0
    for (const label of group.querySelectorAll('label')) {
      const box = label.querySelector('input[type=checkbox]')
      if (!box) continue
      if (box.checked) selected++
      label.hidden = !label.textContent.toLowerCase().includes(query)
      if (!label.hidden) matches++
    }
    count.textContent = selected + ' selected'
    status.textContent = !matches
      ? 'No matches'
      : query
        ? matches + (matches === 1 ? ' match' : ' matches')
        : ''
  }
  function refresh(scope = root) {
    scope.querySelectorAll(number).forEach(stepper)
    scope.querySelectorAll(notes).forEach(textarea)
    scope.querySelectorAll('details.g-multiselect').forEach(multiselect)
  }
  listen(root, 'click', (event) => {
    const button = event.target.closest('.g-stepper > [data-g-step]')
    if (!button) return
    const input = button.parentElement.querySelector(number)
    if (!input || locked(input)) return
    const previous = input.value
    if (button.dataset.gStep === 'up') input.stepUp()
    else input.stepDown()
    if (previous === input.value) return
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  listen(root, 'input', ({ target }) => {
    if (target.matches(number)) stepper(target)
    if (target.matches(notes)) textarea(target)
    const group = target.closest('details.g-multiselect')
    if (group) multiselect(group)
  })
  listen(root, 'keydown', (event) => {
    const group = event.target.closest('details.g-multiselect[open]')
    if (!group) return
    const search = group.querySelector('input[type=search]')
    if (event.key === 'Enter' && event.target === search) event.preventDefault()
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (search?.value) {
      search.value = ''
      multiselect(group)
      search.focus()
    } else {
      group.open = false
      group.querySelector('summary').focus()
    }
  })
  listen(root, 'reset', (event) =>
    queueMicrotask(() => {
      if (!event.defaultPrevented) refresh(event.target)
    }),
  )
  return refresh
}

function setupChecks(root, listen) {
  function sync(group, applyAll = false) {
    const master = group.querySelector('input[data-select-all]')
    if (!master) return
    const boxes = [...group.querySelectorAll('input[type=checkbox]:enabled:not([data-select-all])')]
    if (applyAll) {
      const checked = master.checked
      const changed = boxes.filter((box) => box.checked !== checked)
      for (const box of changed) box.checked = checked
      for (const box of changed) {
        box.dispatchEvent(new Event('input', { bubbles: true }))
        box.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }
    const count = boxes.filter((box) => box.checked).length
    master.checked = count > 0 && count === boxes.length
    master.indeterminate = count > 0 && count < boxes.length
  }
  listen(root, 'change', (e) => {
    if (!e.target.matches('.g-checks input[type=checkbox]')) return
    sync(e.target.closest('.g-checks'), e.target.hasAttribute('data-select-all'))
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (!e.defaultPrevented)
        e.target.querySelectorAll('.g-checks').forEach((group) => sync(group))
    }),
  )
  return () => root.querySelectorAll('.g-checks').forEach((group) => sync(group))
}

function setupPagination(root, listen) {
  function pageButton(text, label, action) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    button.setAttribute('aria-label', label)
    button.dataset.go = action
    return button
  }
  function render(group, requested, focus) {
    const list = group.querySelector(
      ':scope > [data-items], :scope > .g-table > table > tbody[data-items]',
    )
    if (!list) return
    const size = Math.max(1, parseInt(group.dataset.pageSize, 10) || 10)
    const total = list.childElementCount
    const pages = Math.ceil(total / size)
    const page = Math.max(1, Math.min(pages, parseInt(requested, 10) || 1))
    group.dataset.page = page
    const start = (page - 1) * size
    Array.from(list.children).forEach(
      (item, index) => (item.hidden = index < start || index >= start + size),
    )
    let bar = group.querySelector(':scope > .g-pages-nav')
    if (!bar) {
      bar = document.createElement('div')
      bar.className = 'g-pages-nav'
      bar.setAttribute('role', 'navigation')
      bar.setAttribute('aria-label', group.dataset.label || 'Pagination')
      const status = document.createElement('span')
      status.setAttribute('role', 'status')
      bar.append(status)
      group.append(bar)
    }
    bar.hidden = pages <= 1
    const status = bar.firstElementChild
    const summary = total
      ? start + 1 + '–' + Math.min(start + size, total) + ' of ' + total
      : 'No results'
    if (
      status.textContent === summary &&
      bar.dataset.pages === String(pages) &&
      bar.dataset.current === String(page)
    )
      return
    status.textContent = summary
    bar.dataset.pages = pages
    bar.dataset.current = page
    bar.querySelectorAll('button').forEach((button) => button.remove())
    const prev = pageButton('', 'Previous page', 'prev')
    const next = pageButton('', 'Next page', 'next')
    prev.disabled = page === 1
    next.disabled = page >= pages
    bar.append(prev)
    const first = Math.max(1, Math.min(page - 1, pages - 2))
    for (let n = first; n <= Math.min(pages, first + 2); n++) {
      const button = pageButton(n, 'Page ' + n + ' of ' + pages, n)
      if (n === page) button.setAttribute('aria-current', 'page')
      bar.append(button)
    }
    bar.append(next)
    if (focus) {
      const target =
        bar.querySelector('[data-go="' + focus + '"]:enabled') ||
        bar.querySelector('[aria-current]')
      target?.focus({ preventScroll: true })
      group.dispatchEvent(
        new CustomEvent('g-pagechange', { bubbles: true, detail: { page, pages, total } }),
      )
    }
  }
  listen(root, 'g-sortchange', (e) => {
    const pager = e.target.closest('.g-pagination')
    if (pager && e.target.matches('tbody[data-items]')) render(pager, 1)
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-pages-nav button')
    if (!button) return
    const group = button.closest('.g-pagination')
    const action = button.dataset.go
    const page = Number(group.dataset.page)
    render(group, action === 'prev' ? page - 1 : action === 'next' ? page + 1 : action, action)
  })
  listen(root, 'keydown', (e) => {
    const bar = e.target.closest('.g-pages-nav')
    if (!bar || e.altKey || e.ctrlKey || e.metaKey) return
    const group = bar.parentElement
    const page = Number(group.dataset.page)
    const next = {
      Home: 1,
      End: Number(bar.dataset.pages),
      ArrowLeft: page - 1,
      ArrowRight: page + 1,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    render(group, next, String(next))
  })
  return () =>
    root.querySelectorAll('.g-pagination').forEach((group) => render(group, group.dataset.page))
}

// Calendar math uses UTC days. Times are local wall-clock minutes, including across DST changes.
function setupDates(root, listen, signal) {
  const selector = '.g-date > input:is([type=date],[type=time],[type=datetime-local])'
  const format = (date, options) =>
    date.toLocaleDateString('en-US', { timeZone: 'UTC', ...options })
  const iso = (date) => date.toISOString().slice(0, 10)
  const add = (date, days) => new Date(+date + days * 86400000)
  const pad = (n) => String(n).padStart(2, '0')
  const time = (minutes) => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
  const minutes = (value) => {
    const [hour, minute] = value.split('T').at(-1).split(':')
    return Number(hour) * 60 + Number(minute)
  }
  function options(input) {
    const hasDate = input.type !== 'time'
    const hasTime = input.type !== 'date'
    const twelve = input.dataset.clock === '12'
    const weekStart = input.dataset.weekStart === '0' ? 0 : 1
    const offset = (date) => (date.getUTCDay() + 7 - weekStart) % 7
    const now = new Date()
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    const currentTime = now.getHours() * 60 + now.getMinutes()
    const min = hasDate && input.min.slice(0, 10)
    const max = hasDate && input.max.slice(0, 10)
    const clamp = (date) =>
      min && iso(date) < min ? new Date(min) : max && iso(date) > max ? new Date(max) : date
    const date = hasDate && input.value ? new Date(input.value.slice(0, 10)) : clamp(today)
    const selected = hasTime && input.value ? minutes(input.value) : currentTime
    const step = Number(input.step) / 60
    const interval = Number.isInteger(step) && step > 0 && 60 % step === 0 ? step : 1
    const start = hasTime ? (minutes(input.min || input.defaultValue) || 0) % interval : 0
    // Align the minute grid with the native step base. A time range may cross midnight.
    function slots(day) {
      const key = iso(day)
      const lower = input.min && (!hasDate || key === min) ? minutes(input.min) : 0
      const upper = input.max && (!hasDate || key === max) ? minutes(input.max) : 1439
      const values = []
      for (let m = start; m < 1440; m += interval) {
        if (!hasDate && lower > upper ? m >= lower || m <= upper : m >= lower && m <= upper)
          values.push(m)
      }
      return values
    }
    function allowed(day) {
      const value = iso(day)
      if ((min && value < min) || (max && value > max)) return false
      return !hasTime || (value !== min && value !== max) || slots(day).length > 0
    }
    function nearest(day, target) {
      return slots(day).reduce(
        (best, m) => (Math.abs(m - target) < Math.abs(best - target) ? m : best),
        Infinity,
      )
    }
    function value(day, m) {
      if (!hasTime) return iso(day)
      if (!Number.isFinite(m)) return ''
      return (hasDate ? iso(day) + 'T' : '') + time(m)
    }
    function label(day, m) {
      const style = ['short', 'medium', 'long', 'full'].includes(input.dataset.format)
        ? input.dataset.format
        : hasTime
          ? 'medium'
          : 'long'
      const dateText = hasDate ? format(day, { dateStyle: style }) : ''
      if (!hasTime) return dateText
      const h = Math.floor(m / 60)
      const clock = twelve
        ? (h % 12 || 12) + ':' + pad(m % 60) + (h >= 12 ? ' PM' : ' AM')
        : time(m)
      return dateText ? dateText + ' · ' + clock : clock
    }
    return {
      hasDate,
      hasTime,
      twelve,
      offset,
      weekStart,
      today,
      currentTime,
      clamp,
      date,
      selected,
      slots,
      allowed,
      nearest,
      value,
      label,
    }
  }
  function dateButton(input, opts, date, compact, selected) {
    const el = document.createElement('button')
    el.type = 'button'
    el.dataset.date = iso(date)
    el.disabled = input.matches(':disabled') || input.readOnly || !opts.allowed(date)
    el.setAttribute('aria-label', format(date, { dateStyle: 'full' }))
    el.setAttribute('aria-pressed', String(selected === iso(date)))
    if (iso(date) === iso(opts.today)) el.setAttribute('aria-current', 'date')
    if (compact) {
      const label = document.createElement('small')
      label.textContent = format(date, { weekday: 'short' })
      el.setAttribute(
        'aria-label',
        label.textContent +
          ' ' +
          date.getUTCDate() +
          ' ' +
          format(date, { month: 'long', year: 'numeric' }),
      )
      el.append(label, ' ')
    }
    const number = document.createElement('span')
    number.textContent = date.getUTCDate()
    el.append(number)
    return el
  }
  function dial(node, m) {
    node.style.setProperty('--hour', m / 2 + 'deg')
    node.style.setProperty('--minute', (m % 60) * 6 + 'deg')
  }
  function sync(input) {
    const view = input.parentElement.querySelector('.g-date-view')
    const opts = options(input)
    const trigger = view.querySelector('.g-date-open')
    if (input.validity.valid) trigger.removeAttribute('aria-invalid')
    trigger.disabled = input.matches(':disabled') || input.readOnly
    trigger.querySelector('small').textContent =
      input.getAttribute('aria-label') || (opts.hasDate ? 'Date' : 'Time')
    trigger.querySelector('strong').textContent = input.value
      ? opts.label(opts.date, opts.selected)
      : opts.hasDate
        ? 'Choose a date'
        : 'Choose a time'
    dial(trigger, opts.selected)
    const week = view.querySelector('.g-week')
    week.hidden = !opts.hasDate || input.hasAttribute('data-compact')
    const first = add(opts.date, -opts.offset(opts.date))
    week.replaceChildren(
      ...(week.hidden
        ? []
        : Array.from({ length: 7 }, (_, i) =>
            dateButton(input, opts, add(first, i), true, input.value.slice(0, 10)),
          )),
    )
  }
  function choose(input, value) {
    if (input.value === value) return
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }
  let dialog
  function open(input) {
    if (dialog?.open) return
    const opts = options(input)
    const { hasDate, hasTime, twelve, today, offset, allowed } = opts
    const calendar = document.createElement('dialog')
    dialog = calendar
    calendar.className = 'g-calendar'
    calendar.setAttribute('aria-label', input.getAttribute('aria-label') || 'Choose a value')
    calendar.innerHTML =
      (hasDate
        ? `<div class="g-month">
      <button type="button" aria-label="Previous month" data-month="-1">‹</button>
      <strong aria-live="polite"></strong>
      <button type="button" aria-label="Next month" data-month="1">›</button>
    </div>
    <div class="g-weekdays" aria-hidden="true"></div>
    <div class="g-days"></div>`
        : '') +
      (hasTime
        ? `<div class="g-clock">
      <strong aria-live="polite"></strong>
      <div class="g-dial" aria-hidden="true"></div>
      <select aria-label="Hours"></select><b>:</b><select aria-label="Minutes"></select>
      ${twelve ? '<select aria-label="Period"><option>AM</option><option>PM</option></select>' : ''}
    </div>`
        : '') +
      `<div class="g-date-actions"><button type="button" data-today>${hasDate ? 'Today' : 'Now'}</button><button type="button" data-clear>Clear</button><button type="button" data-cancel>Cancel</button>${hasTime ? '<button type="button" data-apply>Apply</button>' : ''}</div>`
    input.parentElement.append(calendar)
    let picked = opts.clamp(opts.date)
    let draft = opts.selected
    let cursor = picked
    const days = calendar.querySelector('.g-days')
    const clock = calendar.querySelector('.g-clock')
    const [hours, mins, period] = calendar.querySelectorAll('select')
    calendar.querySelector('[data-clear]').hidden = input.required
    calendar.querySelector('[data-today]').disabled = hasDate && !allowed(today)
    function renderClock() {
      const values = opts.slots(picked)
      const empty = !values.length
      calendar.querySelector('[data-apply]').disabled = empty
      clock.querySelectorAll('select').forEach((el) => (el.disabled = empty))
      const summary = clock.querySelector('strong')
      if (empty) {
        summary.textContent = 'No times available'
        return
      }
      draft = opts.nearest(picked, draft)
      const hour = Math.floor(draft / 60)
      if (period) {
        period.selectedIndex = Number(hour >= 12)
        for (const option of period.options)
          option.disabled = !values.some((m) => Math.floor(m / 720) === option.index)
      }
      const availableHours = new Set(values.map((m) => Math.floor(m / 60)))
      hours.replaceChildren(
        ...Array.from(availableHours)
          .filter((h) => !period || h >= 12 === hour >= 12)
          .map((h) => new Option(pad(twelve ? h % 12 || 12 : h), h)),
      )
      hours.value = hour
      mins.replaceChildren(
        ...values
          .filter((m) => Math.floor(m / 60) === hour)
          .map((m) => new Option(pad(m % 60), m % 60)),
      )
      mins.value = draft % 60
      summary.textContent = opts.label(picked, draft)
      dial(clock, draft)
    }
    if (clock)
      clock.onchange = (e) => {
        if (e.target === period) draft = (draft % 720) + period.selectedIndex * 720
        else draft = Number(hours.value) * 60 + Number(mins.value)
        renderClock()
      }
    const monthStart = (shift) =>
      new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + shift, 1))
    function turn(shift) {
      const first = monthStart(shift)
      const last = add(monthStart(shift + 1), -1)
      return add(first, Math.min(cursor.getUTCDate(), last.getUTCDate()) - 1)
    }
    function render(date, focus) {
      cursor = opts.clamp(date)
      const first = monthStart(0)
      calendar.querySelector('.g-month strong').textContent = format(cursor, {
        month: 'long',
        year: 'numeric',
      })
      calendar.querySelector('[data-month="-1"]').disabled = !allowed(add(first, -1))
      calendar.querySelector('[data-month="1"]').disabled = !allowed(monthStart(1))
      const count = add(monthStart(1), -1).getUTCDate()
      const cells = Array.from({ length: count }, (_, i) => {
        const button = dateButton(
          input,
          opts,
          add(first, i),
          false,
          hasTime ? iso(picked) : input.value,
        )
        button.tabIndex = i + 1 === cursor.getUTCDate() ? 0 : -1
        return button
      })
      cells[0].style.gridColumnStart = offset(first) + 1
      days.replaceChildren(...cells)
      if (focus) days.querySelector('[tabindex="0"]').focus()
    }
    if (days) {
      const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
      for (let i = 0; i < 7; i++) {
        const cell = document.createElement('span')
        cell.textContent = weekdays[(i + opts.weekStart) % 7]
        calendar.querySelector('.g-weekdays').append(cell)
      }
      render(cursor, false)
      days.onkeydown = (e) => {
        const moves = {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -7,
          ArrowDown: 7,
          Home: -offset(cursor),
          End: 6 - offset(cursor),
        }
        if (Object.hasOwn(moves, e.key)) render(add(cursor, moves[e.key]), true)
        else if (e.key === 'PageUp' || e.key === 'PageDown')
          render(turn(e.key === 'PageUp' ? -1 : 1), true)
        else return
        e.preventDefault()
      }
    }
    calendar.onclick = (e) => {
      const button = e.target.closest('button')
      if (!button) return
      if (button.dataset.month) {
        render(turn(Number(button.dataset.month)), false)
        if (button.disabled) days.querySelector('[tabindex="0"]').focus()
        return
      }
      if (button.hasAttribute('data-clear')) choose(input, '')
      else if (button.hasAttribute('data-apply')) choose(input, opts.value(picked, draft))
      else if (!button.hasAttribute('data-cancel')) {
        picked = button.dataset.date ? new Date(button.dataset.date) : today
        if (hasTime) {
          if (hasDate) render(picked, true)
          else draft = opts.currentTime
          renderClock()
          return
        }
        choose(input, iso(picked))
      }
      calendar.close()
    }
    calendar.onclose = () => calendar.remove()
    if (clock) renderClock()
    calendar.showModal()
    ;(days?.querySelector('[tabindex="0"]') || hours).focus()
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-date-view button')
    if (!button) return
    const input = button.closest('.g-date').querySelector('input')
    if (button.dataset.date) {
      const opts = options(input)
      const date = new Date(button.dataset.date)
      choose(input, opts.value(date, opts.hasTime ? opts.nearest(date, opts.selected) : 0))
      input.parentElement
        .querySelector('.g-week [aria-pressed=true]')
        ?.focus({ preventScroll: true })
    } else {
      button.focus({ preventScroll: true })
      open(input)
    }
  })
  listen(root, 'change', (e) => {
    if (e.target.matches(selector)) sync(e.target)
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (!e.defaultPrevented) e.target.querySelectorAll(selector).forEach(sync)
    }),
  )
  root.addEventListener(
    'invalid',
    (e) => {
      if (!e.target.matches(selector)) return
      e.preventDefault()
      const trigger = e.target.parentElement.querySelector('.g-date-open')
      trigger.setAttribute('aria-invalid', 'true')
      trigger.focus()
    },
    { capture: true, signal },
  )
  return {
    refresh() {
      for (const input of root.querySelectorAll(selector)) {
        if (!input.parentElement.querySelector('.g-date-view')) {
          if (input.hasAttribute('data-today') && !input.value) {
            const opts = options(input)
            if (opts.allowed(opts.today))
              input.defaultValue = opts.value(
                opts.today,
                opts.hasTime ? opts.nearest(opts.today, opts.currentTime) : 0,
              )
          }
          const view = document.createElement('div')
          view.className = 'g-date-view'
          view.innerHTML =
            '<button type="button" class="g-date-open" aria-haspopup="dialog"><small></small><strong></strong><span class="g-dial" aria-hidden="true"></span></button><div class="g-week"></div>'
          input.after(view)
          input.hidden = true
        }
        sync(input)
      }
    },
    destroy() {
      dialog?.close()
      for (const input of root.querySelectorAll(selector)) {
        input.parentElement.querySelector('.g-date-view')?.remove()
        input.hidden = false
      }
    },
  }
}

function setupDropzones(root, listen) {
  const selector = '.g-dropzone input[type=file]'
  function matches(file, accept) {
    if (!accept) return true
    return accept
      .toLowerCase()
      .split(',')
      .some((token) => {
        token = token.trim()
        if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token)
        if (token.endsWith('/*')) return file.type.startsWith(token.slice(0, -1))
        return file.type === token
      })
  }
  function setFiles(input, files) {
    const transfer = new DataTransfer()
    for (const file of files) transfer.items.add(file)
    input.files = transfer.files
  }
  function render(input) {
    const zone = input.closest('.g-dropzone')
    const list = zone.querySelector('.g-file-list')
    const limit = Number(input.dataset.maxBytes)
    const valid = []
    const errors = []
    for (const file of input.files) {
      if (!matches(file, input.accept)) errors.push(file.name + ' is not an accepted file type.')
      else if (limit && file.size > limit) errors.push(file.name + ' exceeds the size limit.')
      else valid.push(file)
    }
    if (errors.length) setFiles(input, valid)
    zone.querySelector('[role=status]').textContent = errors.join(' ')
    list.replaceChildren()
    valid.forEach((file, i) => {
      const row = document.createElement('div')
      const name = document.createElement('span')
      name.textContent = file.name
      name.title = file.name
      const size = document.createElement('small')
      size.textContent =
        file.size < 1024 * 1024
          ? Math.ceil(file.size / 1024) + ' KB'
          : (file.size / 1024 / 1024).toFixed(1) + ' MB'
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.dataset.removeFile = i
      remove.setAttribute('aria-label', 'Remove ' + file.name)
      remove.textContent = '×'
      remove.disabled = input.disabled
      row.append(name, size, remove)
      list.append(row)
    })
  }
  function update(input, files) {
    setFiles(input, files)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }
  listen(root, 'change', (e) => {
    if (e.target.matches(selector)) render(e.target)
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (!e.defaultPrevented) e.target.querySelectorAll(selector).forEach(render)
    }),
  )
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-dropzone [data-remove-file]')
    if (!button) return
    const zone = button.closest('.g-dropzone')
    const input = zone.querySelector('input')
    const index = Number(button.dataset.removeFile)
    update(
      input,
      [...input.files].filter((_, i) => i !== index),
    )
    const remaining = zone.querySelectorAll('[data-remove-file]')
    ;(remaining[index] || remaining[remaining.length - 1] || input).focus({ preventScroll: true })
  })
  for (const event of ['dragenter', 'dragover', 'dragleave', 'drop'])
    listen(root, event, (e) => {
      const zone = e.target.closest('.g-dropzone')
      if (!zone) return
      const input = zone.querySelector('input')
      e.preventDefault()
      if (event === 'dragleave' && zone.contains(e.relatedTarget)) return
      const dragging = event === 'dragenter' || event === 'dragover'
      zone.toggleAttribute('data-dragging', dragging && !input.disabled)
      if (event === 'drop' && e.dataTransfer.files.length && !input.disabled) {
        const files = [...e.dataTransfer.files]
        update(input, input.multiple ? files : files.slice(0, 1))
      }
    })
  return () => {
    for (const input of root.querySelectorAll(selector)) {
      const zone = input.closest('.g-dropzone')
      if (zone.querySelector('.g-file-list')) continue
      const list = document.createElement('div')
      list.className = 'g-file-list'
      list.setAttribute('aria-live', 'polite')
      const status = document.createElement('div')
      status.setAttribute('role', 'status')
      zone.append(status, list)
      render(input)
    }
  }
}

function setupCommands(root, listen) {
  let dialog, restore
  function open(trigger) {
    if (dialog?.open || !trigger) return
    // A second shortcut can arrive before the browser dispatches the previous close event.
    restore?.()
    const list = trigger.nextElementSibling
    const actions = [...list.querySelectorAll('a:not([hidden]),button:not([hidden])')]
    const palette = document.createElement('dialog')
    dialog = palette
    palette.className = 'g-palette'
    palette.setAttribute('aria-label', 'Command palette')
    palette.innerHTML = `<div class="g-command-search"><input type="search" aria-label="Search commands" placeholder="Search commands…" autofocus><button type="button" aria-label="Close commands">Esc</button></div>
      <div class="g-results"></div><div role="status"></div>
      <div class="g-shortcuts"><span>↑ ↓ &nbsp; Navigate</span><span>↵ &nbsp; Select</span></div>`
    trigger.after(palette)
    const input = palette.querySelector('input')
    const results = palette.querySelector('.g-results')
    results.append(list)
    list.hidden = false
    let matches, active
    function highlight(action) {
      active?.removeAttribute('data-active')
      active = action
      active?.setAttribute('data-active', '')
      palette.querySelector('[role=status]').textContent = active
        ? active.textContent
        : 'No matching commands'
      if (active && palette.open) active.scrollIntoView({ block: 'nearest' })
    }
    function filter() {
      const query = input.value.toLowerCase().trim()
      matches = actions.filter((action) => {
        action.hidden = !action.textContent.toLowerCase().includes(query)
        return !action.hidden && !action.disabled
      })
      highlight(matches[0])
    }
    input.oninput = filter
    palette.onkeydown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        if (!matches.length) return
        const index = matches.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1)
        input.focus()
        highlight(matches[(index + matches.length) % matches.length])
      } else if (e.key === 'Enter' && e.target === input) {
        e.preventDefault()
        active?.click()
      }
    }
    const focusAction = (e) => {
      const action = e.target.closest('a,button')
      if (action && action !== active && !action.disabled) highlight(action)
    }
    results.onpointermove = focusAction
    results.addEventListener('focusin', focusAction)
    palette.onclick = (e) => {
      if (e.target.closest('button,a')) palette.close()
      else if (e.target === palette) {
        const { left, right, top, bottom } = palette.getBoundingClientRect()
        if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
          palette.close()
      }
    }
    restore = () => {
      palette.onclose = null
      restore = dialog = null
      list.hidden = true
      actions.forEach((action) => {
        action.hidden = false
        action.removeAttribute('data-active')
      })
      trigger.after(list)
      palette.remove()
    }
    palette.onclose = restore
    filter()
    palette.showModal()
  }
  listen(root, 'click', (e) => {
    const trigger = e.target.closest('.g-command > button')
    if (trigger) {
      // WebKit does not focus a clicked button before opening the native dialog.
      trigger.focus({ preventScroll: true })
      open(trigger)
    }
  })
  listen(root, 'keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k' || e.altKey || e.repeat) return
    if (dialog?.open) {
      e.preventDefault()
      dialog.close()
      return
    }
    const scope = [...root.querySelectorAll('dialog[open]')].at(-1) || root
    const trigger = [...scope.querySelectorAll('.g-command > button:enabled')].find(
      (el) => el.getClientRects().length,
    )
    if (trigger) {
      e.preventDefault()
      open(trigger)
    }
  })
  return () => {
    dialog?.close()
    restore?.()
  }
}

function setupIntervals(root, listen) {
  function sync(group, changed) {
    const [low, high] = group.querySelectorAll('input[type=range]')
    const min = Number(low.min || 0),
      max = Number(low.max || 100)
    const step = Number(low.step) || 1
    const gap = Math.min(
      max - min,
      Math.max(0, Math.ceil((Number(group.dataset.gap) || 0) / step) * step),
    )
    if (high.valueAsNumber - low.valueAsNumber < gap) {
      if (changed === high) high.valueAsNumber = Math.min(max, low.valueAsNumber + gap)
      else {
        high.valueAsNumber = Math.max(high.valueAsNumber, min + gap)
        low.valueAsNumber = high.valueAsNumber - gap
      }
    }
    const percent = (input) => (100 * (input.valueAsNumber - min)) / (max - min)
    const label = (input) =>
      (group.dataset.prefix || '') + input.value + (group.dataset.suffix || '')
    for (const input of [low, high]) input.setAttribute('aria-valuetext', label(input))
    group.style.setProperty('--low', percent(low) + '%')
    group.style.setProperty('--high', percent(high) + '%')
    group.querySelector('output').value = label(low) + ' – ' + label(high)
    const bars = group.querySelector('.g-bars').children
    for (let i = 0; i < bars.length; i++) {
      const point = (100 * (i + 0.5)) / bars.length
      bars[i].toggleAttribute('data-in', point >= percent(low) && point <= percent(high))
    }
  }
  function init(group) {
    if (!group.querySelector('.g-track')) {
      group.insertAdjacentHTML(
        'afterbegin',
        '<div class="g-interval-title"><span></span><output></output></div><div class="g-track"><div class="g-bars" aria-hidden="true"></div></div>',
      )
    }
    group.querySelector('.g-interval-title span').textContent = group.getAttribute('aria-label')
    const bars = group.querySelector('.g-bars')
    if (bars.dataset.values !== (group.dataset.bars || '')) {
      bars.dataset.values = group.dataset.bars || ''
      const values = bars.dataset.values.split(/\s+/).filter(Boolean).map(Number)
      const peak = Math.max(1, ...values)
      bars.replaceChildren(
        ...values.map((v) => {
          const bar = document.createElement('i')
          bar.style.height = (100 * v) / peak + '%'
          return bar
        }),
      )
    }
    sync(group)
  }
  listen(root, 'input', (e) => {
    if (e.target.matches('.g-interval input[type=range]'))
      sync(e.target.closest('.g-interval'), e.target)
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => e.target.querySelectorAll('.g-interval').forEach(init)),
  )
  // Track and chart share the same pointer surface. The actual inputs handle keyboard interaction.
  let drag
  function move(x) {
    const { rect, input, min, max } = drag
    const value = input.value
    input.valueAsNumber = min + (max - min) * Math.max(0, Math.min(1, (x - rect.left) / rect.width))
    if (input.value !== value) input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  listen(root, 'pointerdown', (e) => {
    const track = e.target.closest('.g-interval .g-track')
    if (!track || e.button !== 0 || drag) return
    const [low, high] = track.parentElement.querySelectorAll('input')
    const min = Number(low.min || 0),
      max = Number(low.max || 100)
    const rect = track.getBoundingClientRect()
    const value = min + ((max - min) * (e.clientX - rect.left)) / rect.width
    const input = value < (low.valueAsNumber + high.valueAsNumber) / 2 ? low : high
    if (input.matches(':disabled')) return
    e.preventDefault()
    track.setPointerCapture(e.pointerId)
    input.focus({ preventScroll: true })
    drag = { input, min, max, rect, id: e.pointerId, initial: input.value }
    move(e.clientX)
  })
  listen(root, 'pointermove', (e) => {
    if (drag?.id === e.pointerId) move(e.clientX)
  })
  listen(root, 'lostpointercapture', (e) => {
    if (drag?.id !== e.pointerId) return
    const { input, initial } = drag
    drag = null
    if (input.value !== initial) input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  return () => root.querySelectorAll('.g-interval').forEach(init)
}

function setupSteps(root, listen) {
  function show(form, index, focus = true) {
    const panels = [...form.querySelectorAll(':scope > [data-step]')]
    const done = index === panels.length
    const last = index === panels.length - 1
    const footer = form.querySelector('.g-step-actions')
    const success = form.querySelector('[data-complete]')
    const rail = form.querySelector('.g-step-rail')
    panels.forEach((panel, i) => {
      panel.hidden = index !== i
      const mark = rail.children[i]
      mark.toggleAttribute('data-done', i < index)
      if (i === index) mark.setAttribute('aria-current', 'step')
      else mark.removeAttribute('aria-current')
      mark.firstElementChild.textContent = i < index ? '✓' : i + 1
    })
    const data = new FormData(form)
    for (const item of form.querySelectorAll('[data-field]')) {
      item.textContent = data
        .getAll(item.dataset.field)
        .map((v) => (v instanceof File ? v.name : v))
        .join(', ')
    }
    success.hidden = !done
    footer.hidden = done
    footer.firstElementChild.hidden = index === 0
    footer.lastElementChild.textContent = last ? form.dataset.finish || 'Finish ✓' : 'Continue →'
    footer.querySelector('small').textContent = 'Step ' + (index + 1) + ' of ' + panels.length
    footer.querySelector('small').hidden = index !== 0
    const active = done ? success : panels[index]
    active.tabIndex = -1
    if (focus)
      (
        active.querySelector('input:not([type=hidden]):not([hidden]),select,textarea') || active
      ).focus({
        preventScroll: true,
      })
  }
  const position = (form) =>
    [...form.querySelectorAll(':scope > [data-step]')].findIndex((panel) => !panel.hidden)
  listen(root, 'click', (e) => {
    const back = e.target.closest('.g-steps [data-back]')
    if (back) show(back.form, position(back.form) - 1)
  })
  listen(root, 'submit', (e) => {
    const form = e.target
    if (!form.matches('.g-steps')) return
    e.preventDefault()
    const index = position(form)
    if (index < 0) return
    const panels = form.querySelectorAll(':scope > [data-step]')
    for (let i = 0; i <= index; i++) {
      const invalid = panels[i].querySelector(':invalid')
      if (invalid) {
        if (i !== index) show(form, i)
        invalid.reportValidity()
        return
      }
    }
    if (
      index === panels.length - 1 &&
      !form.dispatchEvent(
        new CustomEvent('g-complete', {
          bubbles: true,
          cancelable: true,
          detail: new FormData(form),
        }),
      )
    )
      return
    show(form, index + 1)
  })
  listen(root, 'reset', (e) => {
    if (e.target.matches('.g-steps'))
      queueMicrotask(() => {
        if (!e.defaultPrevented) show(e.target, 0)
      })
  })
  return () => {
    for (const form of root.querySelectorAll('form.g-steps')) {
      if (form.querySelector('.g-step-rail')) continue
      form.noValidate = true
      const rail = document.createElement('ol')
      rail.className = 'g-step-rail'
      for (const panel of form.querySelectorAll(':scope > [data-step]')) {
        const item = document.createElement('li')
        item.append(document.createElement('span'), panel.dataset.step)
        rail.append(item)
      }
      form.prepend(rail)
      form.insertAdjacentHTML(
        'beforeend',
        '<div class="g-step-actions"><button type="button" data-back>← Back</button><small></small><button type="submit"></button></div>',
      )
      show(form, 0, false)
    }
  }
}

// Coordinates use a fixed viewBox. The cursor is drawn in CSS so it stays circular at any width.
function setupAreas(root, listen) {
  const charts = new WeakMap()
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
  function display(plot, index, commit = false) {
    const state = charts.get(plot)
    const { points, labels, values, chart } = state
    index = Math.max(0, Math.min(index, values.length - 1))
    if (commit) state.index = index
    const [x, y] = points[index]
    const value = values[index]
    const previous = values[index - 1]
    const formatted = number.format(value)
    plot.style.setProperty('--point-x', x / 3 + '%')
    plot.style.setProperty('--point-y', y + '%')
    plot.setAttribute('aria-valuenow', index + 1)
    plot.setAttribute('aria-valuetext', labels[index] + ', ' + formatted)
    chart.querySelector('strong').textContent = formatted
    chart.querySelector('.g-area-label').textContent = labels[index]
    const badge = chart.querySelector('.g-area-delta')
    badge.hidden = !previous
    if (previous) {
      const delta = ((value - previous) / Math.abs(previous)) * 100
      badge.textContent =
        (delta > 0 ? '↗ ' : delta < 0 ? '↘ ' : '') + Math.abs(delta).toFixed(1) + '%'
      badge.toggleAttribute('data-down', delta < 0)
    }
  }
  function draw(chart) {
    const values = (chart.dataset.values || '').trim().split(/[ ,]+/).map(Number)
    const labels = (chart.dataset.labels || '').split(',')
    if (values.length < 2 || !values.every(Number.isFinite)) {
      chart.replaceChildren()
      return
    }
    const previous = charts.get(chart.querySelector('.g-area-plot'))
    if (
      previous &&
      previous.key === chart.dataset.values + '|' + chart.dataset.labels + '|' + chart.ariaLabel
    )
      return
    const low = Math.min(...values),
      span = Math.max(...values) - low
    const points = values.map((v, i) => [
      (300 * i) / (values.length - 1),
      span ? 89 - (78 * (v - low)) / span : 50,
    ])
    let path = 'M' + points[0]
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1],
        [x1, y1] = points[i]
      const middle = (x0 + x1) / 2
      path += ' C' + middle + ' ' + y0 + ' ' + middle + ' ' + y1 + ' ' + x1 + ' ' + y1
    }
    const fill = nextId(),
      stroke = nextId()
    chart.innerHTML = `<div class="g-area-heading"><span></span><span class="g-area-label"></span></div>
      <div class="g-area-value"><strong></strong><span class="g-area-delta"></span></div>
      <div class="g-area-plot" role="slider" aria-valuemin="1" tabindex="0">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="${fill}" x2="0" y2="1">
              <stop stop-color="var(--g-accent)" stop-opacity=".46"/>
              <stop offset="1" stop-color="#8856ff" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="${stroke}">
              <stop stop-color="var(--g-accent)"/><stop offset=".62" stop-color="#9586ff"/>
              <stop offset="1" stop-color="#39dcca"/>
            </linearGradient>
          </defs>
          <path d="${path} L300 100 H0 Z" fill="url(#${fill})"/>
          <path d="${path}" fill="none" stroke="url(#${stroke})" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
        </svg><i></i>
      </div>
      <div class="g-area-axis" aria-hidden="true"></div>`
    const plot = chart.querySelector('.g-area-plot')
    const name = chart.getAttribute('aria-label') || 'Value'
    chart.querySelector('.g-area-heading span').textContent = name
    plot.setAttribute('aria-label', name)
    plot.setAttribute('aria-valuemax', values.length)
    values.forEach((v, i) => {
      labels[i] = labels[i]?.trim() || String(i + 1)
    })
    const ticks = Math.min(4, values.length)
    for (let i = 0; i < ticks; i++) {
      const tick = document.createElement('span')
      tick.textContent = labels[Math.round((i * (values.length - 1)) / (ticks - 1))]
      chart.querySelector('.g-area-axis').append(tick)
    }
    charts.set(plot, {
      points,
      labels,
      values,
      chart,
      key: chart.dataset.values + '|' + chart.dataset.labels + '|' + chart.ariaLabel,
    })
    display(plot, previous?.index ?? values.length - 1, true)
  }
  function point(e) {
    const plot = e.target.closest('.g-area-plot')
    if (!plot || !e.isPrimary || (e.type === 'pointerdown' && e.button !== 0)) return
    if (e.type === 'pointerdown') {
      plot.setPointerCapture(e.pointerId)
      plot.focus({ preventScroll: true })
    }
    const rect = plot.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    display(
      plot,
      Math.round(ratio * (charts.get(plot).values.length - 1)),
      plot.hasPointerCapture(e.pointerId),
    )
  }
  listen(root, 'pointerdown', point)
  listen(root, 'pointermove', point)
  listen(root, 'pointerout', (e) => {
    const plot = e.target.closest('.g-area-plot')
    if (plot && !plot.contains(e.relatedTarget)) display(plot, charts.get(plot).index)
  })
  listen(root, 'keydown', (e) => {
    const plot = e.target.closest('.g-area-plot')
    if (!plot) return
    const { index, values } = charts.get(plot)
    const moves = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      Home: 0,
      End: values.length - 1,
    }
    if (!Object.hasOwn(moves, e.key)) return
    e.preventDefault()
    display(plot, moves[e.key], true)
  })
  return () => root.querySelectorAll('.g-area').forEach(draw)
}

function setupSortables(root, listen, reduced) {
  let drag
  const rows = (list) => [...list.querySelectorAll(':scope > li')]
  function update(list) {
    const items = rows(list)
    items.forEach((item, i) => {
      item.querySelector('[data-move="-1"]').disabled = i === 0
      item.querySelector('[data-move="1"]').disabled = i === items.length - 1
      item
        .querySelector('.g-grip')
        .setAttribute(
          'aria-label',
          'Reorder ' +
            item.querySelector('span:not(.g-grip)').textContent +
            ', ' +
            (i + 1) +
            ' of ' +
            items.length,
        )
    })
  }
  function commit(list, item, from) {
    update(list)
    const items = rows(list),
      to = items.indexOf(item)
    if (from === to) return
    list.nextElementSibling.textContent =
      item.querySelector('span:not(.g-grip)').textContent +
      ' moved to position ' +
      (to + 1) +
      ' of ' +
      items.length
    list.dispatchEvent(
      new CustomEvent('g-reorder', {
        bubbles: true,
        detail: { from, to, order: items.map((el) => el.dataset.id) },
      }),
    )
  }
  function move(item, to, control) {
    const list = item.parentElement,
      items = rows(list),
      from = items.indexOf(item)
    if (!items[to] || from === to) return
    const positions = items.map((el) => el.getBoundingClientRect().top)
    list.insertBefore(item, to > from ? items[to].nextSibling : items[to])
    commit(list, item, from)
    const focus = control.disabled ? item.querySelector('.g-grip') : control
    focus.focus({ preventScroll: true })
    if (!reduced.matches) {
      const mass = parseFloat(getComputedStyle(list).getPropertyValue('--g-mass')) || 1
      items.forEach((el, i) => {
        const shift = positions[i] - el.getBoundingClientRect().top
        if (shift)
          el.animate([{ transform: 'translateY(' + shift + 'px)' }, { transform: 'none' }], {
            duration: 140 + mass * 90,
            easing: 'cubic-bezier(.16,.85,.25,1.08)',
          })
      })
    }
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-sort [data-move]')
    if (!button || drag) return
    const item = button.closest('li')
    move(item, rows(item.parentElement).indexOf(item) + Number(button.dataset.move), button)
  })
  listen(root, 'keydown', (e) => {
    if (drag && e.key === 'Escape') {
      e.preventDefault()
      finish(false)
      return
    }
    const grip = e.target.closest('.g-grip')
    if (!grip || drag) return
    const item = grip.closest('li'),
      items = rows(item.parentElement),
      i = items.indexOf(item)
    const moves = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }
    if (!Object.hasOwn(moves, e.key)) return
    e.preventDefault()
    move(item, moves[e.key], grip)
  })
  listen(root, 'pointerdown', (e) => {
    const grip = e.target.closest('.g-grip')
    if (!grip || drag || e.button !== 0) return
    const item = grip.closest('li'),
      list = item.parentElement,
      items = rows(list)
    const from = items.indexOf(item)
    const rects = items.map((el) => el.getBoundingClientRect())
    grip.focus({ preventScroll: true })
    grip.setPointerCapture(e.pointerId)
    drag = { grip, item, items, from, to: from, id: e.pointerId, start: e.clientY, rects }
    item.setAttribute('data-lifted', '')
  })
  listen(root, 'pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { from, rects, items, start } = drag
    const y = rects[from].top + rects[from].height / 2 + e.clientY - start
    const to = rects.reduce(
      (best, r, i) =>
        Math.abs(r.top + r.height / 2 - y) < Math.abs(rects[best].top + rects[best].height / 2 - y)
          ? i
          : best,
      0,
    )
    drag.to = to
    items.forEach((el, i) => {
      const shift =
        i === from
          ? e.clientY - start
          : i > from && i <= to
            ? rects[i - 1].top - rects[i].top
            : i < from && i >= to
              ? rects[i + 1].top - rects[i].top
              : 0
      el.style.setProperty('--sort-y', shift + 'px')
    })
  })
  function finish(save) {
    if (!drag) return
    const { grip, items, item, from, to, id } = drag
    drag = null
    if (grip.hasPointerCapture(id)) grip.releasePointerCapture(id)
    item.removeAttribute('data-lifted')
    items.forEach((el) => el.style.removeProperty('--sort-y'))
    if (save && from !== to) {
      const list = item.parentElement
      list.insertBefore(item, to > from ? items[to].nextSibling : items[to])
      commit(list, item, from)
      grip.focus({ preventScroll: true })
    }
  }
  listen(root, 'pointerup', (e) => {
    if (e.pointerId === drag?.id) finish(true)
  })
  listen(root, 'lostpointercapture', (e) => {
    if (e.pointerId === drag?.id) finish(false)
  })
  listen(window, 'blur', () => finish(false))
  function refresh() {
    for (const list of root.querySelectorAll('.g-sort')) {
      if (!list.nextElementSibling?.classList.contains('g-sort-status'))
        list.insertAdjacentHTML('afterend', '<span role="status" class="g-sort-status"></span>')
      for (const item of rows(list)) {
        if (item.querySelector('.g-grip')) continue
        const title = item.querySelector('span:not(.g-grip)').textContent
        item.insertAdjacentHTML(
          'afterbegin',
          '<span class="g-grip" role="group" tabindex="0" aria-keyshortcuts="ArrowUp ArrowDown Home End"></span>',
        )
        for (const [delta, label] of [
          [-1, 'up'],
          [1, 'down'],
        ]) {
          const button = document.createElement('button')
          button.type = 'button'
          button.dataset.move = delta
          button.setAttribute('aria-label', 'Move ' + title + ' ' + label)
          item.append(button)
        }
      }
      update(list)
    }
  }
  return { refresh, destroy: () => finish(false) }
}

// Retain the last hue when a color is gray, and saturation when it is black.
function setupColors(root, listen) {
  const colors = new WeakMap()
  let drag
  const clamp = (n) => Math.min(1, Math.max(0, n))
  const valid = (hex) => /^#[0-9a-f]{6}$/i.test(hex)
  function read(input) {
    const [r, g, b] = input.value
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16) / 255)
    const v = Math.max(r, g, b),
      delta = v - Math.min(r, g, b)
    const previous = colors.get(input)
    const h = delta
      ? ((v === r ? (g - b) / delta : v === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60 +
          360) %
        360
      : (previous?.h ?? 0)
    return { h, s: v ? delta / v : (previous?.s ?? 0), v }
  }
  function hex({ h, s, v }) {
    const channel = (n) => {
      const k = (n + h / 60) % 6
      const value = v * (1 - s * clamp(Math.min(k, 4 - k)))
      return Math.round(255 * value)
        .toString(16)
        .padStart(2, '0')
    }
    return '#' + channel(5) + channel(3) + channel(1)
  }
  function paint(input, state, editing = false) {
    colors.set(input, state)
    const group = input.parentElement
    const { h, s, v } = state
    group.style.setProperty('--tone', h + 'deg')
    group.style.setProperty('--sat', s * 100 + '%')
    group.style.setProperty('--dark', (1 - v) * 100 + '%')
    group.style.setProperty('--sample', input.value)
    group.querySelector('.g-hue').value = Math.round(h)
    const pad = group.querySelector('.g-sv')
    pad.setAttribute('aria-valuenow', Math.round(s * 100))
    pad.setAttribute(
      'aria-valuetext',
      Math.round(s * 100) + '% saturation, ' + Math.round(v * 100) + '% brightness',
    )
    const field = group.querySelector('.g-hex')
    if (!editing) {
      field.value = input.value.toUpperCase()
      field.removeAttribute('aria-invalid')
    }
    for (const swatch of group.querySelectorAll('[data-swatch]'))
      swatch.setAttribute('aria-pressed', String(input.value === swatch.dataset.swatch))
  }
  function set(input, state, commit, editing = false) {
    const before = input.value
    input.value = typeof state === 'string' ? state : hex(state)
    paint(input, typeof state === 'string' ? read(input) : state, editing)
    if (input.value !== before) {
      input.dispatchEvent(new Event('input', { bubbles: true }))
      if (commit) input.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
  const control = (group) => group.querySelector('input[type=color]')
  listen(root, 'input', (e) => {
    const group = e.target.closest('.g-color')
    if (!group) return
    const input = control(group)
    if (e.target === input) {
      if (hex(colors.get(input)) !== input.value) paint(input, read(input))
    } else if (e.target.matches('.g-hue')) {
      set(input, { ...colors.get(input), h: e.target.valueAsNumber }, false)
    } else if (e.target.matches('.g-hex')) {
      const value = '#' + e.target.value.trim().replace(/^#/, '')
      e.target.setAttribute('aria-invalid', String(!valid(value)))
      if (valid(value)) set(input, value, false, true)
    }
  })
  listen(root, 'change', (e) => {
    const group = e.target.closest('.g-color')
    if (!group) return
    const input = control(group)
    if (e.target === input) {
      if (hex(colors.get(input)) !== input.value) paint(input, read(input))
    } else if (e.target.matches('.g-hue,.g-hex')) {
      paint(input, colors.get(input))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-color [data-swatch]')
    if (button) set(control(button.closest('.g-color')), button.dataset.swatch, true)
  })
  listen(root, 'keydown', (e) => {
    if (e.target.matches('.g-color .g-hex') && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault()
      e.target.blur()
      return
    }
    if (!e.target.matches('.g-sv')) return
    const input = control(e.target.closest('.g-color'))
    const { h, s, v } = colors.get(input)
    const step = e.shiftKey ? 0.1 : 0.01
    const moves = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }
    if (!Object.hasOwn(moves, e.key)) return
    e.preventDefault()
    const [ds, dv] = moves[e.key]
    set(input, { h, s: clamp(s + ds), v: clamp(v + dv) }, true)
  })
  function adjust(e) {
    const { pad, input } = drag
    const rect = pad.getBoundingClientRect()
    set(
      input,
      {
        h: colors.get(input).h,
        s: clamp((e.clientX - rect.left) / rect.width),
        v: clamp(1 - (e.clientY - rect.top) / rect.height),
      },
      false,
    )
  }
  listen(root, 'pointerdown', (e) => {
    const pad = e.target.closest('.g-sv')
    if (!pad || e.button !== 0 || drag) return
    const input = control(pad.closest('.g-color'))
    pad.focus({ preventScroll: true })
    pad.setPointerCapture(e.pointerId)
    drag = { input, pad, id: e.pointerId, initial: input.value }
    adjust(e)
  })
  listen(root, 'pointermove', (e) => {
    if (drag?.id === e.pointerId) adjust(e)
  })
  listen(root, 'lostpointercapture', (e) => {
    if (e.pointerId !== drag?.id) return
    const { initial, input } = drag
    drag = null
    if (initial !== input.value) input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (!e.defaultPrevented)
        for (const input of e.target.querySelectorAll('.g-color > input[type=color]'))
          paint(input, read(input))
    }),
  )
  return () => {
    for (const group of root.querySelectorAll('.g-color')) {
      const input = control(group)
      if (!group.querySelector('.g-sv')) {
        input.insertAdjacentHTML(
          'beforebegin',
          `<div class="g-sv" tabindex="0" role="slider" aria-label="Saturation and brightness" aria-description="Left and right adjust saturation. Up and down adjust brightness. Hold Shift for larger steps." aria-valuemin="0" aria-valuemax="100"></div>
          <input class="g-hue" type="range" min="0" max="360" aria-label="Hue">`,
        )
        input.insertAdjacentHTML(
          'afterend',
          '<input class="g-hex" type="text" aria-label="Hex color" autocomplete="off" spellcheck="false" maxlength="7"><div class="g-swatches"></div>',
        )
      }
      const swatches = group.querySelector('.g-swatches')
      if (swatches.dataset.palette !== (group.dataset.swatches || '')) {
        swatches.dataset.palette = group.dataset.swatches || ''
        swatches.replaceChildren()
        for (const value of swatches.dataset.palette.split(/\s+/).filter(valid)) {
          const button = document.createElement('button')
          button.type = 'button'
          button.dataset.swatch = value.toLowerCase()
          button.setAttribute('aria-label', 'Use ' + value.toUpperCase())
          button.style.backgroundColor = value
          swatches.append(button)
        }
      }
      paint(
        input,
        colors.has(input) && hex(colors.get(input)) === input.value
          ? colors.get(input)
          : read(input),
      )
    }
  }
}

// A manual popover stays in its original DOM position but paints above scroll containers.
function setupMenus(root, listen, signal) {
  let active
  function hide() {
    if (!active) return
    const { menu, panel } = active
    active = null
    if (panel.matches(':popover-open')) panel.hidePopover()
    panel.removeAttribute('popover')
    for (const prop of ['--menu-left', '--menu-top', '--menu-width', '--menu-height'])
      panel.style.removeProperty(prop)
    menu.removeAttribute('data-above')
  }
  function close(except) {
    if (active && active.menu !== except) hide()
    for (const menu of root.querySelectorAll('.g-menu[open]'))
      if (menu !== except) menu.open = false
  }
  function position() {
    if (!active) return
    const { menu, panel, trigger } = active
    const box = trigger.getBoundingClientRect()
    const width = document.documentElement.clientWidth,
      height = window.innerHeight
    if (!menu.open || !box.width || box.bottom < 0 || box.top > height) {
      close()
      return
    }
    const below = height - box.bottom - 18,
      above = box.top - 18
    panel.style.setProperty('--menu-width', Math.min(width - 20, box.width) + 'px')
    const up = panel.scrollHeight + 2 > below && above > below
    menu.toggleAttribute('data-above', up)
    panel.style.setProperty('--menu-height', Math.max(0, up ? above : below) + 'px')
    const start = menu.closest('.g-row-actions') ? box.right - panel.offsetWidth : box.left
    const x = Math.max(10, Math.min(start, width - panel.offsetWidth - 10))
    const y = up ? box.top - panel.offsetHeight - 8 : box.bottom + 8
    panel.style.setProperty('--menu-left', x + 'px')
    panel.style.setProperty('--menu-top', y + 'px')
  }
  function show(menu) {
    if (menu === active?.menu) return
    close(menu)
    const panel = menu.lastElementChild
    if (!panel.showPopover) return
    active = { menu, panel, trigger: menu.querySelector('summary') }
    panel.popover = 'manual'
    panel.showPopover()
    position()
  }
  root.addEventListener(
    'toggle',
    (e) => {
      const menu = e.target
      if (!menu.matches('.g-menu')) return
      if (menu.open) show(menu)
      else if (active?.menu === menu) hide()
    },
    { capture: true, signal },
  )
  root.addEventListener(
    'close',
    (e) => {
      if (active && e.target.contains(active.menu)) close()
    },
    { capture: true, signal },
  )
  window.addEventListener('scroll', position, { capture: true, passive: true, signal })
  listen(window, 'resize', position)
  listen(root, 'keydown', (e) => {
    const menu = e.target.closest('.g-menu')
    if (e.key === 'Escape') {
      const open = root.querySelector('.g-menu[open]')
      if (!open) return
      e.preventDefault()
      close()
      open.querySelector('summary').focus({ preventScroll: true })
    } else if (menu && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      const choices = [...menu.querySelectorAll('a[href],button:enabled')]
      if (!choices.length) return
      e.preventDefault()
      menu.open = true
      show(menu)
      const current = choices.indexOf(e.target)
      const next =
        e.key === 'ArrowDown' ? current + 1 : current <= 0 ? choices.length - 1 : current - 1
      choices[next % choices.length].focus({ preventScroll: true })
    }
  })
  listen(root, 'click', (e) => {
    const menu = e.target.closest('.g-menu')
    if (menu && e.target.closest('a,button')) {
      close()
      menu.querySelector('summary').focus({ preventScroll: true })
    } else close(menu)
  })
  listen(root, 'focusin', (e) => {
    // WebKit can focus a containing dialog or section between pointer down and click.
    // Leave that case to the click handler so the menu action can still run.
    if (active && !active.menu.contains(e.target) && !e.target.contains(active.menu)) close()
  })
  return {
    refresh() {
      if (active && !root.contains(active.menu)) hide()
      const open = root.querySelector('.g-menu[open]')
      if (open) show(open)
      position()
    },
    destroy: close,
  }
}

function setupTables(root, listen, reduced, toast) {
  function viewRow(group, fields) {
    const dialog = document.createElement('dialog')
    dialog.className = 'g-dialog g-row-view'
    const title = document.createElement('h2')
    title.id = nextId()
    title.textContent = fields[0][1]
    dialog.setAttribute('aria-labelledby', title.id)
    const details = document.createElement('dl')
    for (const [name, value] of fields) {
      const label = document.createElement('dt'),
        text = document.createElement('dd')
      label.textContent = name
      text.textContent = value
      details.append(label, text)
    }
    dialog.append(title, details)
    dialog.insertAdjacentHTML(
      'beforeend',
      '<form method="dialog"><button class="g-button g-primary">Close</button></form>',
    )
    dialog.onclose = () => dialog.remove()
    group.append(dialog)
    dialog.showModal()
  }
  listen(root, 'click', async (e) => {
    const button = e.target.closest('.g-table tbody [data-g-row]')
    if (!button) return
    const row = button.closest('tr')
    const group = row.closest('.g-table')
    const headers = row.closest('table').tHead.rows[0].cells
    const fields = [...row.cells]
      .filter((cell) => !cell.classList.contains('g-row-actions'))
      .map((cell) => [
        headers[cell.cellIndex]?.textContent.trim() || 'Column ' + (cell.cellIndex + 1),
        cell.textContent.trim(),
      ])
    const action = button.dataset.gRow
    if (
      !row.dispatchEvent(
        new CustomEvent('g-row-action', {
          detail: { action, row, fields },
          bubbles: true,
          cancelable: true,
        }),
      )
    )
      return
    if (!fields.length) return
    if (action === 'view') {
      const opener = button.closest('.g-menu')?.querySelector('summary') || button
      opener.focus({ preventScroll: true })
      viewRow(group, fields)
    }
    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(fields.map(([, value]) => value).join('\t'))
        toast('Row copied', { trigger: group, duration: 2200 })
      } catch {
        toast('Clipboard unavailable', { trigger: group })
      }
    }
    if (action === 'download') {
      const file = new Blob([JSON.stringify(Object.fromEntries(fields), null, 2)], {
        type: 'application/json',
      })
      const link = document.createElement('a')
      link.download = 'row.json'
      link.href = URL.createObjectURL(file)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  })

  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-table th[data-sort] > button')
    if (!button) return
    const th = button.parentElement
    const table = th.closest('table')
    const direction = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1
    for (const header of table.querySelectorAll('th[aria-sort]'))
      header.removeAttribute('aria-sort')
    th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending')
    for (const body of table.tBodies) {
      const rows = Array.from(body.rows, (row) => {
        const cell = row.cells[th.cellIndex]
        const value = cell?.dataset.value ?? cell?.textContent.trim() ?? ''
        return { row, value, top: row.getBoundingClientRect().top }
      })
      rows.sort((a, b) => {
        const result =
          th.dataset.sort === 'number'
            ? Number(a.value) - Number(b.value)
            : collator.compare(a.value, b.value)
        return direction * result
      })
      body.append(...rows.map((entry) => entry.row))
      body.dispatchEvent(new CustomEvent('g-sortchange', { bubbles: true }))
      if (!reduced.matches && !body.hasAttribute('data-items')) {
        const mass = parseFloat(getComputedStyle(table).getPropertyValue('--g-mass')) || 1
        for (const { row, top } of rows) {
          const offset = top - row.getBoundingClientRect().top
          if (offset)
            row.animate(
              [
                { translate: '0 ' + offset + 'px', opacity: 0.45 },
                { translate: '0 0', opacity: 1 },
              ],
              { duration: 160 + mass * 130, easing: 'cubic-bezier(.15,.83,.3,1.08)' },
            )
        }
      }
    }
  })
  return () => {
    for (const th of root.querySelectorAll('.g-table th[data-sort]')) {
      if (th.querySelector('button')) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', th.textContent.trim())
      button.append(...th.childNodes)
      th.append(button)
    }
  }
}

function setupPasswords(root, listen) {
  function render(input) {
    const group = input.closest('.g-password')
    const open = input.type === 'text'
    const toggle = group.querySelector('button')
    toggle.setAttribute('aria-label', open ? 'Hide password' : 'Show password')
    toggle.disabled = input.matches(':disabled')
    group.toggleAttribute('data-revealed', open)
    const min = input.minLength
    const length = input.value.length
    const meter = group.querySelector('.g-length')
    meter.hidden = min <= 0
    if (min > 0) {
      group.style.setProperty('--length', Math.min(100, (length / min) * 100) + '%')
      group.toggleAttribute('data-enough', length >= min)
      meter.querySelector('span').textContent =
        length >= min ? 'Minimum length met' : 'At least ' + min + ' characters'
      meter.querySelector('b').textContent = length + ' / ' + min
    }
  }
  listen(root, 'click', (e) => {
    const toggle = e.target.closest('.g-password button')
    if (!toggle) return
    const input = toggle.closest('.g-password').querySelector('input')
    input.type = input.type === 'password' ? 'text' : 'password'
    render(input)
  })
  listen(root, 'input', (e) => {
    if (e.target.matches('.g-password input')) render(e.target)
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (e.defaultPrevented) return
      for (const input of e.target.querySelectorAll('.g-password input')) {
        input.type = 'password'
        render(input)
      }
    }),
  )
  return () => {
    for (const group of root.querySelectorAll('.g-password')) {
      const input = group.querySelector('input')
      if (!group.querySelector('.g-length')) {
        input.id ||= nextId()
        group.querySelector('label').htmlFor = input.id
        const id = nextId()
        group.insertAdjacentHTML(
          'beforeend',
          `<button type="button">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="M3 3L21 21"/>
          </svg></button>
          <div class="g-length" id="${id}"><span></span><b></b></div>`,
        )
        group.querySelector('button').setAttribute('aria-controls', input.id)
        input.setAttribute(
          'aria-describedby',
          [input.getAttribute('aria-describedby'), id].filter(Boolean).join(' '),
        )
      }
      render(input)
    }
  }
}

function setupTags(root, listen) {
  const defaults = new WeakMap()
  const values = (group) => [...group.querySelectorAll('input[type=hidden]')]
  const editor = (group) => group.querySelector('input[type=text]')
  const limit = (group) => Number(group.dataset.limit) || Infinity
  function render(group, message = '') {
    const items = values(group)
    const input = editor(group)
    const cap = limit(group)
    const locked = input.matches(':disabled') || input.readOnly
    const full = items.length >= cap
    const chips = group.querySelector('.g-tag-list')
    chips.replaceChildren()
    const makeButton = (name, action) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset[action] = name
      button.textContent = name
      button.disabled = locked
      return button
    }
    const names = new Set()
    for (const item of items) {
      names.add(item.value.toLowerCase())
      const chip = makeButton(item.value, 'removeTag')
      chip.setAttribute('aria-label', 'Remove ' + item.value)
      chips.append(chip)
    }
    const suggestions = group.querySelector('.g-tag-ideas')
    suggestions.replaceChildren()
    if (!full)
      for (const value of (group.dataset.suggestions || '').split(',')) {
        const name = value.trim()
        if (name && !names.has(name.toLowerCase())) suggestions.append(makeButton(name, 'addTag'))
      }
    group.querySelector('.g-tag-count').textContent = Number.isFinite(cap)
      ? items.length + ' / ' + cap
      : items.length
    group.querySelector('[role=status]').textContent = message || (full ? 'Tag limit reached' : '')
  }
  function changed(group) {
    group.dispatchEvent(new Event('input', { bubbles: true }))
    group.dispatchEvent(new Event('change', { bubbles: true }))
  }
  function add(group, text) {
    const input = editor(group)
    if (input.readOnly || input.matches(':disabled')) return
    const names = new Set(values(group).map((item) => item.value.toLowerCase()))
    let message = '',
      added = 0
    for (const part of text.split(/[,\n]+/)) {
      const name = part.trim()
      if (!name) continue
      if (names.has(name.toLowerCase())) {
        message = 'Already added'
        continue
      }
      if (names.size >= limit(group)) {
        message = 'Tag limit reached'
        break
      }
      if (input.maxLength >= 0 && name.length > input.maxLength) {
        message = 'Use up to ' + input.maxLength + ' characters'
        continue
      }
      const item = document.createElement('input')
      item.type = 'hidden'
      item.name = group.dataset.name || 'tags'
      item.value = name
      group.append(item)
      names.add(name.toLowerCase())
      added++
    }
    input.value = ''
    render(group, message)
    if (added) changed(group)
  }
  function remove(group, item) {
    if (!item || editor(group).readOnly || editor(group).matches(':disabled')) return
    item.remove()
    render(group)
    changed(group)
  }
  listen(root, 'keydown', (e) => {
    if (!e.target.matches('.g-tags input[type=text]') || e.isComposing) return
    const group = e.target.closest('.g-tags')
    if (e.key === 'Backspace' && !e.target.value) remove(group, values(group).at(-1))
    else if (e.key === ',' || (e.key === 'Enter' && e.target.value.trim())) {
      e.preventDefault()
      add(group, e.target.value)
    }
  })
  listen(root, 'paste', (e) => {
    if (!e.target.matches('.g-tags input[type=text]')) return
    const text = e.clipboardData?.getData('text') || ''
    if (!/[,\n]/.test(text)) return
    e.preventDefault()
    const input = e.target
    add(
      input.closest('.g-tags'),
      input.value.slice(0, input.selectionStart) + text + input.value.slice(input.selectionEnd),
    )
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-tags button')
    if (!button) return
    const group = button.closest('.g-tags')
    if (button.dataset.removeTag)
      remove(
        group,
        values(group).find((input) => input.value === button.dataset.removeTag),
      )
    else if (button.dataset.addTag) {
      const draft = editor(group).value
      add(group, button.dataset.addTag)
      editor(group).value = draft
    }
    editor(group).focus({ preventScroll: true })
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => {
      if (e.defaultPrevented) return
      for (const group of e.target.querySelectorAll('.g-tags')) {
        values(group).forEach((item) => item.remove())
        group.append(...defaults.get(group).map((item) => item.cloneNode()))
        render(group)
      }
    }),
  )
  return () => {
    for (const group of root.querySelectorAll('.g-tags')) {
      const input = editor(group)
      if (!defaults.has(group))
        defaults.set(
          group,
          values(group).map((item) => item.cloneNode()),
        )
      if (!group.querySelector('.g-tag-list')) {
        input.id ||= nextId()
        const label = group.querySelector('label')
        label.htmlFor = input.id
        label.insertAdjacentHTML('afterend', '<small class="g-tag-count"></small>')
        const box = document.createElement('div')
        box.className = 'g-tag-box'
        box.innerHTML = '<div class="g-tag-list"></div>'
        input.before(box)
        box.append(input)
        group.insertAdjacentHTML(
          'beforeend',
          '<div class="g-tag-ideas"></div><small role="status"></small>',
        )
      }
      render(group)
    }
  }
}

function setupRatings(root, listen) {
  function show(group, hover) {
    const stars = [...group.querySelectorAll('input[type=radio]')]
    const chosen = group.querySelector('input:checked')
    const index = stars.indexOf(hover || chosen)
    stars.forEach((star, i) => star.toggleAttribute('data-lit', i <= index))
    group.querySelector('output').textContent =
      index < 0 ? 'Not rated' : index + 1 + ' out of ' + stars.length
    group.querySelector('button').disabled = !chosen || chosen.matches(':disabled')
  }
  listen(root, 'pointerover', (e) => {
    if (e.pointerType === 'mouse' && e.target.matches('.g-rating input:enabled'))
      show(e.target.closest('.g-rating'), e.target)
  })
  listen(root, 'pointerout', (e) => {
    if (e.target.matches('.g-rating input')) show(e.target.closest('.g-rating'))
  })
  listen(root, 'change', (e) => {
    if (e.target.matches('.g-rating input')) show(e.target.closest('.g-rating'))
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-rating button')
    if (!button) return
    const selected = button.closest('.g-rating').querySelector('input:checked')
    if (!selected) return
    selected.checked = false
    selected.dispatchEvent(new Event('input', { bubbles: true }))
    selected.dispatchEvent(new Event('change', { bubbles: true }))
    selected.focus({ preventScroll: true })
  })
  listen(root, 'reset', (e) =>
    queueMicrotask(() => e.target.querySelectorAll('.g-rating').forEach((group) => show(group))),
  )
  return () => {
    for (const group of root.querySelectorAll('.g-rating')) {
      if (!group.querySelector('output'))
        group.insertAdjacentHTML(
          'beforeend',
          '<div><output></output><button type="button" aria-label="Clear rating">Clear</button></div>',
        )
      show(group)
    }
  }
}

function setupInboxes(root, listen) {
  const messages = (group) => [...group.querySelectorAll(':scope > button')]
  function render(group) {
    const items = messages(group)
    const filter = group.querySelector('[data-unread-only]')
    const only = filter.getAttribute('aria-pressed') === 'true'
    let count = 0
    for (const item of items) {
      const unread = item.hasAttribute('data-unread')
      if (unread) count++
      item.hidden = only && !unread
      item.setAttribute('aria-pressed', String(unread))
      item.title = unread ? 'Mark as read' : 'Mark as unread'
    }
    filter.querySelector('span').textContent = count
    group.querySelector('[data-read-all]').disabled = !count
    group.querySelector('[role=status]').hidden = !!(only ? count : items.length)
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-inbox button')
    if (!button) return
    const group = button.closest('.g-inbox')
    const filter = group.querySelector('[data-unread-only]')
    if (button === filter) {
      filter.setAttribute('aria-pressed', String(filter.getAttribute('aria-pressed') !== 'true'))
      render(group)
      return
    }
    const items = messages(group)
    if (button.hasAttribute('data-read-all'))
      items.forEach((item) => item.removeAttribute('data-unread'))
    else button.toggleAttribute('data-unread')
    render(group)
    if (button.disabled || button.hidden)
      (items.find((item) => !item.hidden && item.hasAttribute('data-unread')) || filter).focus({
        preventScroll: true,
      })
    const unread = items
      .filter((item) => item.hasAttribute('data-unread'))
      .map((item) => item.dataset.id)
    group.dispatchEvent(new CustomEvent('g-inbox-change', { bubbles: true, detail: { unread } }))
  })
  return () => {
    for (const group of root.querySelectorAll('.g-inbox')) {
      if (!group.querySelector('.g-inbox-tools')) {
        group.insertAdjacentHTML(
          'afterbegin',
          '<div class="g-inbox-tools"><button type="button" data-unread-only aria-pressed="false" title="Show unread only">Unread <span></span></button><button type="button" data-read-all>Mark all read</button></div>',
        )
        group.insertAdjacentHTML('beforeend', '<div role="status">All caught up</div>')
      }
      render(group)
    }
  }
}

function setupProgress(root, listen) {
  // Timed playback is opt-in. The native progress value is the source of truth.
  const playing = new Map()
  const observer = new MutationObserver((records) => {
    for (const bar of new Set(records.map((record) => record.target))) {
      const group = bar.closest('.g-progress')
      if (group && !playing.has(group)) render(group)
    }
  })
  function render(group) {
    const bar = group.querySelector('progress')
    const amount = bar.position
    const complete = amount === 1
    group.querySelector('output').value = amount < 0 ? '…' : Math.floor(amount * 100) + '%'
    group.toggleAttribute('data-complete', complete)
    group.toggleAttribute('data-running', playing.has(group))
    const button = group.querySelector('button')
    if (button) {
      const label = complete
        ? 'Replay'
        : playing.has(group)
          ? 'Pause'
          : amount > 0
            ? 'Resume'
            : 'Start'
      button.setAttribute('aria-label', label + ' progress')
      button.title = label
    }
  }
  function stop(group) {
    clearInterval(playing.get(group))
    playing.delete(group)
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-progress button')
    if (!button) return
    const group = button.closest('.g-progress')
    if (playing.has(group)) {
      stop(group)
      render(group)
      return
    }
    const bar = group.querySelector('progress')
    if (bar.position === 1) bar.value = 0
    const start = performance.now(),
      initial = bar.value
    const duration = Number(group.dataset.duration) * 1000
    playing.set(
      group,
      setInterval(() => {
        if (!group.isConnected || !root.contains(group)) {
          stop(group)
          return
        }
        bar.value = Math.min(bar.max, initial + (bar.max * (performance.now() - start)) / duration)
        if (bar.position === 1) stop(group)
        render(group)
        if (bar.position === 1)
          bar.dispatchEvent(new CustomEvent('g-progress-complete', { bubbles: true }))
      }, 60),
    )
    render(group)
  })
  function refresh() {
    observer.disconnect()
    for (const group of playing.keys()) if (!root.contains(group)) stop(group)
    for (const group of root.querySelectorAll('.g-progress')) {
      const bar = group.querySelector('progress')
      observer.observe(bar, { attributes: true, attributeFilter: ['max', 'value'] })
      if (!group.querySelector('output')) {
        bar.id ||= nextId()
        group.querySelector('label').htmlFor = bar.id
        group.insertAdjacentHTML('beforeend', '<output aria-live="off"></output>')
      }
      if (Number(group.dataset.duration) > 0) {
        if (!group.querySelector('button'))
          group.insertAdjacentHTML('beforeend', '<button type="button"></button>')
      } else {
        stop(group)
        group.querySelector('button')?.remove()
      }
      render(group)
    }
  }
  return {
    refresh,
    destroy() {
      observer.disconnect()
      for (const group of playing.keys()) {
        stop(group)
        render(group)
      }
    },
  }
}

// The lightbox uses the original image until an optional full-size source is supplied.
function setupLightboxes(root, listen) {
  let active
  listen(root, 'click', (e) => {
    const trigger = e.target.closest('.g-lightbox button')
    if (!trigger || active?.open) return
    const gallery = trigger.closest('.g-lightbox')
    const buttons = [...gallery.querySelectorAll('button:enabled')].filter(
      (el) => el.querySelector('img') && el.getClientRects().length,
    )
    let index = buttons.indexOf(trigger)
    if (index < 0) return
    const dialog = document.createElement('dialog')
    active = dialog
    dialog.className = 'g-viewer'
    dialog.setAttribute('aria-label', 'Image viewer')
    dialog.innerHTML = `<div class="g-view-top"><strong aria-live="polite"></strong><button type="button" aria-label="Close viewer" data-close>×</button></div>
      <div class="g-view-stage"><img draggable="false" alt=""></div>
      <div class="g-view-tools">
        <button type="button" aria-label="Previous image" data-next="-1">‹</button>
        <span></span><button type="button" aria-label="Next image" data-next="1">›</button>
        <button type="button" aria-label="Zoom out" data-zoom="-0.5">−</button>
        <button type="button" aria-label="Reset zoom" data-fit></button>
        <button type="button" aria-label="Zoom in" data-zoom="0.5">+</button>
      </div>`
    gallery.after(dialog)
    const stage = dialog.querySelector('.g-view-stage')
    const image = stage.firstElementChild
    let scale = 1,
      x = 0,
      y = 0,
      drag
    function transform() {
      const clamp = (n, extent) => Math.max(-extent, Math.min(extent, n))
      x = clamp(x, Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2))
      y = clamp(y, Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2))
      image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
      stage.toggleAttribute('data-zoomed', scale > 1)
      dialog.querySelector('[data-fit]').textContent = scale * 100 + '%'
      dialog.querySelector('[data-zoom="-0.5"]').disabled = scale === 1
      dialog.querySelector('[data-zoom="0.5"]').disabled = scale === 4
    }
    function zoom(value) {
      scale = Math.max(1, Math.min(4, value))
      if (scale === 1) x = y = 0
      transform()
    }
    function go(delta) {
      index = (index + buttons.length + delta) % buttons.length
      const origin = buttons[index].querySelector('img')
      image.src = origin.dataset.full || origin.currentSrc || origin.src
      image.alt = origin.alt
      dialog.querySelector('strong').textContent = origin.alt
      dialog.querySelector('span').textContent = index + 1 + ' / ' + buttons.length
      for (const button of dialog.querySelectorAll('[data-next]'))
        button.disabled = buttons.length < 2
      zoom(1)
    }
    dialog.onclick = (event) => {
      const button = event.target.closest('button')
      if (event.target === dialog || button?.hasAttribute('data-close')) dialog.close()
      else if (button?.dataset.next) go(Number(button.dataset.next))
      else if (button?.dataset.zoom) zoom(scale + Number(button.dataset.zoom))
      else if (button?.hasAttribute('data-fit')) zoom(1)
    }
    dialog.onkeydown = (event) => {
      const key = event.key
      if (key === 'ArrowLeft' || key === 'ArrowRight') go(key === 'ArrowLeft' ? -1 : 1)
      else if (key === '+' || key === '=') zoom(scale + 0.5)
      else if (key === '-') zoom(scale - 0.5)
      else if (key === '0') zoom(1)
      else return
      event.preventDefault()
    }
    stage.ondblclick = () => zoom(scale === 1 ? 2 : 1)
    stage.onpointerdown = (event) => {
      if (!event.isPrimary || event.button !== 0) return
      stage.setPointerCapture(event.pointerId)
      drag = { x, y, start: event.clientX, top: event.clientY, id: event.pointerId }
    }
    stage.onpointermove = (event) => {
      if (scale === 1 || drag?.id !== event.pointerId) return
      x = drag.x + event.clientX - drag.start
      y = drag.y + event.clientY - drag.top
      transform()
    }
    stage.onpointerup = (event) => {
      if (drag?.id !== event.pointerId) return
      if (scale === 1 && Math.abs(event.clientX - drag.start) > 45)
        go(event.clientX < drag.start ? 1 : -1)
      drag = null
    }
    stage.onpointercancel = () => (drag = null)
    const resize = new ResizeObserver(transform)
    resize.observe(stage)
    image.onload = transform
    dialog.onclose = () => {
      resize.disconnect()
      dialog.remove()
      if (active === dialog) active = null
    }
    trigger.focus({ preventScroll: true })
    dialog.showModal()
    go(0)
  })
  return () => active?.close()
}

// CSS and the export use the same source rectangle, in natural image pixels.
function setupCrops(root, listen, toast) {
  const states = new WeakMap()
  let drag
  function draw(group) {
    const state = states.get(group)
    if (!state) return
    const { frame, img } = state
    if (!img.naturalWidth || !frame.clientWidth || !frame.clientHeight) return
    const scale =
      Math.max(frame.clientWidth / img.naturalWidth, frame.clientHeight / img.naturalHeight) *
      state.zoom
    const w = frame.clientWidth / scale,
      h = frame.clientHeight / scale
    const x = (img.naturalWidth - w) * state.x,
      y = (img.naturalHeight - h) * state.y
    Object.assign(img.style, {
      width: img.naturalWidth * scale + 'px',
      height: img.naturalHeight * scale + 'px',
      left: -x * scale + 'px',
      top: -y * scale + 'px',
    })
    state.rect = { x, y, w, h, scale }
    group.querySelector('output').value = Math.round(state.zoom * 100) + '%'
    group.querySelector('[data-crop]').disabled = false
  }
  const resize = new ResizeObserver((entries) => {
    for (const entry of entries) draw(entry.target.closest('.g-crop'))
  })
  const frames = new Set()
  function refresh() {
    for (const frame of frames)
      if (!root.contains(frame)) {
        resize.unobserve(frame)
        frames.delete(frame)
      }
    for (const group of root.querySelectorAll('.g-crop')) {
      if (!states.has(group)) {
        const img = group.querySelector('img')
        if (!img) continue
        const frame = group.querySelector('.g-crop-frame') || document.createElement('div')
        frame.className = 'g-crop-frame'
        frame.tabIndex = 0
        frame.setAttribute('role', 'group')
        frame.setAttribute('aria-label', 'Move image with the arrow keys')
        img.draggable = false
        if (img.parentElement !== frame) {
          img.before(frame)
          frame.append(img)
        }
        if (!group.querySelector('.g-crop-controls'))
          group.insertAdjacentHTML(
            'beforeend',
            `<div class="g-crop-controls">
          <button type="button" data-reset aria-label="Reset crop">↺</button>
          <input type="range" min="1" max="3" step=".05" aria-label="Crop zoom">
          <output></output><button type="button" data-crop disabled>Save PNG</button></div>`,
          )
        const slider = group.querySelector('input')
        slider.value = group.dataset.zoom || '1'
        states.set(group, {
          x: clamp(Number(group.dataset.x ?? 0.5)),
          y: clamp(Number(group.dataset.y ?? 0.5)),
          zoom: slider.valueAsNumber,
          frame,
          img,
        })
        img.onload = () => draw(group)
        group.querySelector('[data-crop]').textContent = group.dataset.action || 'Save PNG'
      }
      const { frame } = states.get(group)
      frames.add(frame)
      resize.observe(frame)
      draw(group)
    }
  }
  const clamp = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5)
  listen(root, 'input', (e) => {
    if (!e.target.matches('.g-crop-controls input')) return
    const group = e.target.closest('.g-crop')
    states.get(group).zoom = e.target.valueAsNumber
    draw(group)
  })
  listen(root, 'keydown', (e) => {
    if (!e.target.matches('.g-crop-frame')) return
    const group = e.target.closest('.g-crop')
    const state = states.get(group)
    const moves = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    if (!Object.hasOwn(moves, e.key)) return
    e.preventDefault()
    const [dx, dy] = moves[e.key]
    state.x = clamp(state.x + dx * 0.05)
    state.y = clamp(state.y + dy * 0.05)
    draw(group)
  })
  listen(root, 'pointerdown', (e) => {
    const frame = e.target.closest('.g-crop-frame')
    if (!frame || e.button !== 0 || !e.isPrimary) return
    const group = frame.closest('.g-crop')
    const { x, y, rect } = states.get(group)
    if (!rect) return
    frame.setPointerCapture(e.pointerId)
    drag = { group, id: e.pointerId, x, y, left: e.clientX, top: e.clientY }
  })
  listen(root, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    const state = states.get(drag.group)
    const { img, frame } = state
    const dx = img.offsetWidth - frame.clientWidth,
      dy = img.offsetHeight - frame.clientHeight
    if (dx > 0) state.x = clamp(drag.x - (e.clientX - drag.left) / dx)
    if (dy > 0) state.y = clamp(drag.y - (e.clientY - drag.top) / dy)
    draw(drag.group)
  })
  listen(root, 'lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = null
  })
  listen(root, 'click', (e) => {
    const button = e.target.closest('.g-crop-controls button')
    if (!button) return
    const group = button.closest('.g-crop')
    const state = states.get(group)
    if (!state.img.naturalWidth) return
    if (button.hasAttribute('data-reset')) {
      Object.assign(state, { x: 0.5, y: 0.5, zoom: 1 })
      group.querySelector('input').value = 1
      draw(group)
      return
    }
    const { x, y, w, h } = state.rect
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 2560 / Math.max(w, h))
    canvas.width = Math.max(1, Math.round(w * ratio))
    canvas.height = Math.max(1, Math.round(h * ratio))
    canvas.getContext('2d').drawImage(state.img, x, y, w, h, 0, 0, canvas.width, canvas.height)
    if (
      !group.dispatchEvent(
        new CustomEvent('g-crop', {
          bubbles: true,
          cancelable: true,
          detail: { canvas, x: state.x, y: state.y, zoom: state.zoom },
        }),
      )
    )
      return
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          toast('Unable to save crop', { trigger: group })
          return
        }
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = 'crop.png'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      })
    } catch {
      toast('Use a local image to save a crop', { trigger: group })
    }
  })
  return {
    refresh,
    destroy() {
      resize.disconnect()
      frames.clear()
    },
  }
}

function setupHeatmaps(root, listen) {
  const cache = new WeakMap()
  const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  function preview(button) {
    const group = button.closest('.g-heatmap')
    group.querySelector('output').value = button.getAttribute('aria-label')
  }
  function select(button) {
    const group = button.closest('.g-heatmap')
    const previous = group.querySelector('[aria-pressed=true]')
    if (previous) {
      previous.tabIndex = -1
      previous.setAttribute('aria-pressed', 'false')
    }
    button.setAttribute('aria-pressed', 'true')
    button.tabIndex = 0
    preview(button)
  }
  listen(root, 'pointerover', (e) => {
    if (e.target.matches('.g-heat-days button')) preview(e.target)
  })
  listen(root, 'pointerout', (e) => {
    const days = e.target.closest('.g-heat-days')
    if (days && !days.contains(e.relatedTarget)) preview(days.querySelector('[aria-pressed=true]'))
  })
  listen(root, 'click', (e) => {
    if (!e.target.matches('.g-heat-days button')) return
    const button = e.target
    select(button)
    button.dispatchEvent(
      new CustomEvent('g-daychange', {
        bubbles: true,
        detail: { date: button.dataset.date, value: Number(button.value) },
      }),
    )
  })
  listen(root, 'keydown', (e) => {
    if (!e.target.matches('.g-heat-days button')) return
    const days = Array.from(e.target.parentElement.children)
    const index = days.indexOf(e.target)
    const moves = {
      ArrowLeft: index - 7,
      ArrowRight: index + 7,
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: days.length - 1,
    }
    if (!Object.hasOwn(moves, e.key)) return
    e.preventDefault()
    const next = days[moves[e.key]]
    if (next) {
      next.focus()
      next.click()
    }
  })
  return () => {
    for (const group of root.querySelectorAll('.g-heatmap')) {
      const { start, values = '' } = group.dataset
      const key = start + '|' + values
      if (cache.get(group) === key) continue
      cache.set(group, key)
      const data = values
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((n) => Math.max(0, Number(n) || 0))
      const first = Date.parse(start + 'T00:00:00Z')
      const previous = group.querySelector('[aria-pressed=true]')?.dataset.date
      group.innerHTML =
        '<output></output><div class="g-heat-days"></div><div class="g-heat-scale" aria-hidden="true">Less <i></i><i></i><i></i><i></i><i></i> More</div>'
      if (!data.length || !Number.isFinite(first)) {
        group.querySelector('output').value = 'No activity data'
        continue
      }
      const days = group.querySelector('.g-heat-days')
      days.style.setProperty('--g-weeks', Math.ceil(data.length / 7))
      const max = data.reduce((peak, v) => Math.max(peak, v), 1)
      let selected
      data.forEach((value, i) => {
        const date = new Date(first + i * 86400000)
        const button = document.createElement('button')
        button.type = 'button'
        button.tabIndex = -1
        button.value = value
        button.dataset.date = date.toISOString().slice(0, 10)
        button.dataset.level = Math.ceil((4 * value) / max)
        button.setAttribute('aria-pressed', 'false')
        button.setAttribute(
          'aria-label',
          dateFormat.format(date) + ' · ' + value.toLocaleString('en-US'),
        )
        days.append(button)
        if (button.dataset.date === previous) selected = button
      })
      select(selected || days.lastElementChild)
    }
  }
}

export function initGravita(root = document) {
  const abort = new AbortController()
  const listen = (node, event, handler) =>
    node.addEventListener(event, handler, { signal: abort.signal })
  const all = (selector) => [...root.querySelectorAll(selector)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const refreshInboxes = setupInboxes(root, listen)
  const progress = setupProgress(root, listen)
  const menus = setupMenus(root, listen, abort.signal)
  const notifications = setupToasts(root, listen, reduced)
  const crops = setupCrops(root, listen, notifications.toast)
  const closeViewer = setupLightboxes(root, listen)
  const refreshHeatmaps = setupHeatmaps(root, listen)
  const refreshTables = setupTables(root, listen, reduced, notifications.toast)
  const refreshTags = setupTags(root, listen)
  const refreshPasswords = setupPasswords(root, listen)
  const refreshRatings = setupRatings(root, listen)
  const refreshAreas = setupAreas(root, listen)
  const sortables = setupSortables(root, listen, reduced)
  const refreshColors = setupColors(root, listen)
  const closeCommands = setupCommands(root, listen)
  const refreshIntervals = setupIntervals(root, listen)
  const refreshSteps = setupSteps(root, listen)
  const dates = setupDates(root, listen, abort.signal)
  const refreshDropzones = setupDropzones(root, listen)
  const refreshFields = setupFields(root, listen, abort.signal)
  const refreshFormControls = setupFormControls(root, listen)
  const refreshChecks = setupChecks(root, listen)
  const refreshPagination = setupPagination(root, listen)
  const search = setupSearch(root, listen)
  const tooltips = setupTooltips(root, listen)
  const carousels = setupCarousels(root, listen)
  const refreshCharts = setupCharts(root, listen)
  setupTabs(root, listen)
  const bodies = new Map()
  // The halo drifts toward the closest magnet. Keep native pointer hit testing intact.
  const halo = document.createElement('span')
  halo.className = 'g-halo'
  halo.setAttribute('aria-hidden', 'true')
  document.body.append(halo)
  let frame, last, pointer, dirty
  function request() {
    dirty = true
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(update)
    }
  }
  function targets() {
    let closest = 0
    const items = all('.g-magnet, .g-card')
    for (const [node] of bodies) if (!root.contains(node)) bodies.delete(node)
    for (const el of items) {
      const body = bodies.get(el) || { x: 0, y: 0, vx: 0, vy: 0 }
      bodies.set(el, body)
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const param = (name) => parseFloat(style.getPropertyValue('--g-' + name)) || 0
      const selected = el.getAttribute('aria-pressed') === 'true'
      body.mass = param('mass') * (selected ? 1.45 : 1)
      body.bounce = param('bounce')
      body.tx = body.ty = 0
      if (reduced.matches || !rect.width || el.matches(':disabled')) continue
      const pull = param('pull')
      const dx = pointer ? pointer.x - (rect.left + rect.width / 2 - body.x) : Infinity
      const dy = pointer ? pointer.y - (rect.top + rect.height / 2 - body.y) : Infinity
      if (el.classList.contains('g-card')) {
        const deck = el.closest('.g-deck')
        const active =
          deck?.querySelector('.g-card:hover') ||
          deck?.querySelector('.g-card:focus-visible') ||
          deck?.querySelector('[aria-pressed=true]')
        if (!active) continue
        if (el === active) {
          const hover = el.matches(':hover') && pointer
          body.ty = -pull * (hover ? 17 : 6)
          body.tx = hover ? Math.max(-6, Math.min(dx * 0.1, 6)) * pull : 0
        } else {
          const direction =
            active.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1
          body.tx = direction * (active.matches(':hover') ? 14 : 4) * pull
          body.ty = (selected ? 0 : 4) * pull
        }
      } else if (pointer) {
        const d = Math.hypot(dx, dy)
        const proximity = Math.max(0, 1 - d / (rect.width * 0.5 + 95))
        const factor = Math.min(0.27, (24 * proximity) / Math.max(1, d)) * pull
        body.tx = dx * factor
        body.ty = dy * factor
        if (
          proximity * pull > closest &&
          !el.closest('dialog') &&
          !document.querySelector('dialog[open]')
        ) {
          closest = proximity * pull
          halo.style.transform =
            'translate(' + (pointer.x - body.tx * 0.7) + 'px,' + (pointer.y - body.ty * 0.7) + 'px)'
        }
      }
    }
    halo.style.opacity = Math.min(1, closest * 1.35)
  }
  function update(now) {
    if (dirty) targets()
    dirty = false
    frame = 0
    for (const [el, b] of bodies) {
      if (reduced.matches) Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0 })
      else if (spring(b, b.tx, b.ty, (now - last) / 1000, b.mass, b.bounce) && !frame)
        frame = requestAnimationFrame(update)
      el.style.setProperty('--gx', b.x.toFixed(2) + 'px')
      el.style.setProperty('--gy', b.y.toFixed(2) + 'px')
    }
    last = now
  }
  listen(root, 'pointermove', (e) => {
    pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }
    request()
  })
  const clear = () => {
    pointer = null
    request()
  }
  listen(root, 'pointerleave', clear)
  listen(window, 'blur', clear)
  listen(window, 'scroll', clear)
  listen(reduced, 'change', request)
  listen(root, 'focusin', request)
  listen(root, 'focusout', request)

  function displace() {
    const open = all('.g-dialog[open]').at(-1)
    for (const el of all('.g-react')) {
      const move = Boolean(open && !reduced.matches && !open.contains(el))
      el.toggleAttribute('data-displaced', move)
      if (move) {
        const r = el.getBoundingClientRect()
        const a = Math.atan2(
          r.top + r.height / 2 - innerHeight / 2,
          r.left + r.width / 2 - innerWidth / 2,
        )
        el.style.setProperty('--g-dx', Math.cos(a) * 28 + 'px')
        el.style.setProperty('--g-dy', Math.sin(a) * 28 + 'px')
      }
    }
  }
  root.addEventListener(
    'close',
    (e) => {
      if (e.target.matches('.g-dialog')) displace()
    },
    { capture: true, signal: abort.signal },
  )
  listen(root, 'click', (e) => {
    const target = e.target
    const magnet = target.closest('.g-magnet')
    if (magnet && !reduced.matches) {
      const bounce = parseFloat(getComputedStyle(magnet).getPropertyValue('--g-bounce')) || 0
      magnet.animate(
        [
          { scale: 1 },
          { scale: 0.92 },
          { scale: 1 + 0.08 * bounce },
          { scale: 1 - 0.02 * bounce },
          { scale: 1 },
        ],
        { duration: 440 },
      )
    }
    const card = target.closest('.g-deck .g-card')
    if (card) {
      for (const sibling of card.closest('.g-deck').querySelectorAll('.g-card'))
        sibling.setAttribute('aria-pressed', String(card === sibling))
      request()
    }
    const opener = target.closest('[data-g-open]')
    const id = opener?.dataset.gOpen
    const dialog = id && root.querySelector('dialog#' + CSS.escape(id))
    if (dialog && !dialog.open) {
      opener.focus({ preventScroll: true })
      dialog.showModal()
      clear()
      displace()
    }
    if (target.matches('dialog.g-dialog')) {
      const r = target.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        target.close()
    }
  })
  const fill = (el) => {
    const min = Number(el.min || 0),
      max = Number(el.max || 100)
    el.style.setProperty('--g-fill', ((el.valueAsNumber - min) / (max - min)) * 100 + '%')
  }
  listen(root, 'input', (e) => {
    if (e.target.matches('.g-range')) fill(e.target)
    if (e.target.matches('.g-compare > input[type=range]')) syncComparison(e.target)
  })
  function refresh() {
    refreshInboxes()
    progress.refresh()
    menus.refresh()
    crops.refresh()
    refreshHeatmaps()
    refreshTables()
    refreshTags()
    refreshPasswords()
    refreshRatings()
    refreshAreas()
    sortables.refresh()
    refreshColors()
    refreshIntervals()
    refreshSteps()
    dates.refresh()
    refreshDropzones()
    refreshFields()
    refreshFormControls()
    refreshChecks()
    refreshPagination()
    carousels.refresh()
    refreshCharts()
    all('.g-compare > input[type=range]').forEach(syncComparison)
    search.refresh()
    tooltips.refresh()
    for (const group of all('.g-accordion')) {
      // Keep native disclosure controls independent across multiple accordions.
      group.dataset.gGroup ||= nextId()
      for (const item of group.querySelectorAll(':scope > details')) {
        item.name = group.hasAttribute('data-multiple') ? '' : group.dataset.gGroup
      }
    }
    all('.g-tabs').forEach((group) => selectTab(group))
    all('.g-range').forEach(fill)
    displace()
    request()
  }
  refresh()
  return {
    refresh,
    toast: notifications.toast,
    destroy() {
      abort.abort()
      progress.destroy()
      crops.destroy()
      closeViewer()
      menus.destroy()
      sortables.destroy()
      closeCommands()
      dates.destroy()
      carousels.destroy()
      notifications.destroy()
      tooltips.close()
      search.destroy()
      halo.remove()
      cancelAnimationFrame(frame)
      for (const el of bodies.keys()) {
        el.style.removeProperty('--gx')
        el.style.removeProperty('--gy')
      }
      all('.g-react').forEach((el) => el.removeAttribute('data-displaced'))
    },
  }
}
