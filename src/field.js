import orbUrl from './gravita.webp'
import chromeUrl from './chrome.webp'
import { spring } from '../lib/gravita.js'

const { PI, sin, cos, exp, max, min, hypot } = Math
const tau = PI * 2
const clamp = (x, lo, hi) => min(hi, max(lo, x))
const texture = (url) => Object.assign(new Image(), { src: url })
const glass = texture(orbUrl),
  metal = texture(chromeUrl)
const byId = (id) => document.getElementById(id)

export function createField(params) {
  const sky = byId('sky'),
    canvas = byId('field'),
    orb = byId('orb')
  const bg = sky.getContext('2d'),
    ctx = canvas.getContext('2d')
  const body = { x: 0, y: 0, vx: 0, vy: 0 }
  const target = { x: 0, y: 0 }
  let w,
    h,
    r,
    cx,
    cy,
    light,
    scale,
    time = 0,
    last = 0,
    frame,
    visible = false
  let drag,
    keyboard = false,
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches

  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    light = document.documentElement.dataset.theme === 'light'
    scale = min(2, window.devicePixelRatio || 1)
    for (const c of [canvas, sky]) {
      c.width = w * scale
      c.height = h * scale
      c.getContext('2d').scale(scale, scale)
      c.getContext('2d').imageSmoothingQuality = 'high'
    }
    const mobile = innerWidth <= 760
    r = min(h * 0.272, w * (mobile ? 0.205 : 0.126))
    cx = mobile ? w * 0.5 : w / 2 + min(620, w * 0.432) * 0.51
    cy = h * (mobile ? 0.426 : 0.435)
    orb.style.width = orb.style.height = 2 * r + 'px'
    backdrop()
    wake()
  }
  function aura(c, x, y, width, height, color) {
    c.save()
    c.translate(x, y)
    c.scale(width, height)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function star(c, x, y, b, alpha) {
    c.save()
    c.translate(x, y)
    c.globalAlpha = alpha
    aura(c, 0, 0, b * 2, b * 2, '#9475ff80')
    c.fillStyle = light ? '#6848aa' : '#f7f6ff'
    c.beginPath()
    for (let i = 0; i < 4; i++) {
      c.lineTo(b, 0)
      c.quadraticCurveTo(b * 0.04, b * 0.04, 0, b)
      c.rotate(PI / 2)
    }
    c.fill()
    c.restore()
  }
  function backdrop() {
    let seed = 139
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    aura(bg, cx, cy, 5 * r, 2.4 * r, light ? '#a897ff62' : '#4720935c')
    aura(bg, cx + 2.25 * r, cy + 0.6 * r, 3.8 * r, 1.3 * r, light ? '#baaff855' : '#38218f48')
    for (let i = 0; i < (w * h) / 680; i++) {
      const x = random() * w,
        y = random() * h,
        s = random()
      bg.fillStyle = light ? '#50319b' : s > 0.6 ? '#e0dbff' : '#a486ff'
      bg.globalAlpha = (random() * 0.72 + 0.14) * (s + 0.22)
      bg.beginPath()
      bg.arc(x, y, 0.23 + 0.7 * s ** 4, 0, tau)
      bg.fill()
    }
    bg.globalAlpha = 1
    for (const [x, y, b] of [
      [-2.14, -0.38, 4],
      [-1.42, -1.23, 2.4],
      [0.88, -1.15, 3],
      [2.12, -0.17, 4.2],
      [-2.65, 0.43, 3.5],
      [1.06, 1.17, 2],
    ]) {
      star(bg, cx + x * r, cy + y * r, b, 0.86)
    }
  }
  function mesh(x, y) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    const fade = ctx.createRadialGradient(0, 1, 0.05, 0, 0.78, 4.65)
    const rgb = light ? '98,55,194' : '151,115,255'
    for (const [s, a] of [
      [0, 0.94],
      [0.26, 0.62],
      [0.55, 0.43],
      [1, 0.04],
    ])
      fade.addColorStop(s, 'rgba(' + rgb + ',' + a + ')')
    ctx.strokeStyle = fade
    ctx.lineWidth = 0.77 / r
    const mass = 0.6 + params.mass * 0.4
    const tilt = 0.06 * sin(0.45 * time)
    const depth = clamp(1.05 - (body.y / r) * 0.2, 0.75, 1.4) * mass * min(1.15, params.pull)
    // A perspective lattice bends toward the center of the mass.
    function point(u, v, first) {
      const d = 1 / (1 - 0.085 * v)
      const xx = u * d
      const l = xx * xx + v * v * 0.69
      const pull = exp(-l * 0.39)
      const px = xx * (1 - pull * 0.25 * params.pull)
      const py =
        0.43 +
        0.39 * v * d +
        depth * pull -
        0.035 * xx +
        tilt * xx +
        0.26 * sin(xx * 1.35 + 0.25 * v + time * 0.22) +
        0.015 * xx * xx
      if (first) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.beginPath()
    for (let i = -38; i <= 34; i++) {
      for (let j = -54; j <= 36; j++) point(i * 0.195, j * 0.14, j === -54)
    }
    for (let j = -36; j <= 24; j++) {
      for (let i = -60; i <= 54; i++) point(i * 0.14, j * 0.2, i === -60)
    }
    ctx.stroke()
    ctx.restore()
    const mask = ctx.createLinearGradient(0, 0, 0, h)
    for (const [stop, alpha] of [
      [0, 0],
      [0.28, 0],
      [0.44, 0.15],
      [0.63, 1],
      [0.85, 1],
      [1, 0.45],
    ])
      mask.addColorStop(stop, 'rgba(0,0,0,' + alpha + ')')
    ctx.save()
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = mask
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
  function sphere(img, x, y, size, halo) {
    if (halo) aura(ctx, x, y, size * 1.45, size * 1.45, halo)
    if (img.naturalWidth) ctx.drawImage(img, x - size, y - size, size * 2, size * 2)
  }
  function draw() {
    const x = cx + body.x,
      y = cy + body.y + (paused && !time ? 0 : sin(time * 0.88) * r * 0.035)
    orb.style.transform = 'translate(' + (x - r) + 'px,' + (y - r) + 'px)'
    ctx.clearRect(0, 0, w, h)
    const base = cy + body.y * 0.49
    aura(ctx, x, base + r * 0.83, 2.1 * r, 0.54 * r, light ? '#8056ff45' : '#6a31ff94')
    mesh(x, base)
    aura(ctx, x, base + r * 1.03, 1.25 * r, 0.25 * r, light ? '#9068ff80' : '#774bffd0')
    const angle = -0.375 + sin(time * 0.35) * 0.045
    const radius = 1.97 * r,
      minor = 0.49 * r
    function orbit(front) {
      ctx.beginPath()
      ctx.ellipse(x, y, radius, minor, angle, front ? 0 : PI, front ? PI : tau)
      const gradient = ctx.createLinearGradient(x - radius, y, x + radius, y)
      const color = light ? '80,42,164' : '224,209,255'
      for (const [pos, a] of [
        [0, 0.5],
        [0.22, 0.93],
        [0.5, 0.27],
        [0.77, 0.67],
        [1, 0.46],
      ])
        gradient.addColorStop(pos, 'rgba(' + color + ',' + a * (front ? 1 : 0.54) + ')')
      ctx.strokeStyle = gradient
      ctx.lineWidth = front ? 1.05 : 0.8
      ctx.stroke()
    }
    orbit(false)
    sphere(metal, x - r * 1.33, y - r * (0.68 + sin(0.66 * time) * 0.052), r * 0.177, '#907dff58')
    aura(ctx, x, y, r * 1.6, r * 1.6, light ? '#836effa1' : '#6c38ffa8')
    sphere(glass, x, y, r, '#ad83ffc2')
    orbit(true)
    const theta = 0.44 + 0.28 * sin(0.38 * time)
    const sx = x + radius * cos(theta) * cos(angle) - minor * sin(theta) * sin(angle)
    const sy = y + radius * cos(theta) * sin(angle) + minor * sin(theta) * cos(angle)
    sphere(metal, sx, sy, r * 0.087, '#9777ffb0')
    sphere(glass, x + r * 1.38, y + r * (0.65 + 0.07 * sin(0.82 * time)), r * 0.145, '#aa7fffbb')
    star(ctx, x - r * 0.59, y - r * 0.79, r * 0.078, 0.8 + sin(time) * 0.15)
    star(ctx, x - r * 1.54, y + r * 0.91, r * 0.044, 0.78)
  }
  function tick(now) {
    frame = 0
    if (!visible || !w || !h) return
    const dt = clamp((now - last) / 1000, 0.001, 0.04)
    if (!paused) time += dt
    last = now
    const moving = spring(
      body,
      target.x,
      target.y,
      dt,
      (params.mass * (drag ? 0.45 : 2.2)) / max(0.4, params.pull),
      params.bounce * 1.65,
    )
    draw()
    if (!paused || moving) frame = requestAnimationFrame(tick)
  }
  function wake() {
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function move(x, y) {
    target.x = clamp(x, max(-cx + r, -2 * r), min(2 * r, w - cx - r))
    target.y = clamp(y, -cy + r, h - cy - r)
    wake()
  }
  orb.onpointerdown = (e) => {
    orb.setPointerCapture(e.pointerId)
    drag = { x: e.clientX - body.x, y: e.clientY - body.y }
  }
  orb.onpointermove = (e) => {
    if (drag) move(e.clientX - drag.x, e.clientY - drag.y)
  }
  orb.onlostpointercapture = () => {
    drag = null
    move(0, 0)
  }
  orb.onkeydown = (e) => {
    const v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
    if (v) {
      e.preventDefault()
      keyboard = true
      move(target.x + v[0] * 22, target.y + v[1] * 22)
    }
  }
  orb.onkeyup = orb.onblur = () => {
    if (keyboard) {
      keyboard = false
      move(0, 0)
    }
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  }).observe(canvas)
  glass.onload = metal.onload = wake
  return {
    resize,
    wake,
    get paused() {
      return paused
    },
    set paused(value) {
      paused = value
      wake()
    },
  }
}
