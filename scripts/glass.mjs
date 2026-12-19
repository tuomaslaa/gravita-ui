// Bake the radial refraction, studio lights and nebula into transparent textures.
// The demo can move them at full resolution without requiring a GPU.
import sharp from 'sharp'
const { hypot, abs, sin, cos, sqrt, exp, atan2, PI, floor, max, min } = Math
let seed = 910
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const hash = Float32Array.from({ length: 65536 }, random)
const lerp = (x, y, t) => x + (y - x) * t
const clamp = (t) => max(0, min(1, t))
function noise(x, y) {
  let i = floor(x),
    j = floor(y)
  x -= i
  y -= j
  x = x * x * (3 - 2 * x)
  y = y * y * (3 - 2 * y)
  const k = i + j * 321
  return lerp(
    lerp(hash[k & 65535], hash[(k + 1) & 65535], x),
    lerp(hash[(k + 321) & 65535], hash[(k + 322) & 65535], x),
    y,
  )
}
function fract(x, y, n = 6) {
  let f = 0,
    amp = 0.54
  for (let i = 0; i < n; i++) {
    f += (noise(x, y) - 0.5) * amp
    ;[x, y] = [1.74 * x + y, 1.74 * y - x]
    amp *= 0.55
  }
  return f
}
const gauss = (x, w) => exp(-(x * x) / (w * w))
async function render(name, size, metal) {
  const img = Buffer.alloc(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) * 2) / size - 1,
        y = ((j + 0.5) * 2) / size - 1
      const r = hypot(x, y),
        z = sqrt(max(0, 1 - r * r)),
        a = atan2(y, x)
      if (r > 1) continue
      let R = 8,
        G = 5,
        B = 23
      function add(light, red, green, blue) {
        R += red * light
        G += green * light
        B += blue * light
      }
      const glow = (cx, cy, w, h = w) => gauss(x - cx, w) * gauss(y - cy, h)
      const ring = (radius, width, angle, spread) =>
        gauss(r - radius, width) * gauss(sin(0.5 * (a - angle)) * 2, spread)
      if (metal) {
        // Chrome with a dark, curved horizon and reflected ground
        let v = y + 0.24 * x - 0.32 * x * x + 0.06
        add(0.15 + z * 0.13, 135, 118, 180)
        add(clamp(-4 * v) * (0.5 + 0.5 * z), 180, 168, 209)
        add(gauss(v - 0.39, 0.12) * (0.4 + 0.5 * x), 142, 119, 255)
        add(gauss(v - 0.55, 0.09), 52, 36, 90)
        add(glow(-0.58, -0.54, 0.48), 160, 164, 166)
        add(glow(0.6, -0.52, 0.14, 0.4), 65, 61, 73)
        add(ring(0.95, 0.1, 0.91, 0.85), 198, 188, 234)
        add(ring(0.93, 0.05, -2.62, 0.8), 112, 118, 163)
      } else {
        const u = (x * 1.6) / (z + 0.62),
          v = (y * 1.6) / (z + 0.62)
        const p = fract(3 * u, 3 * v),
          q = fract(4 * u + p, 4 * v + p)
        const t = fract(6 * u + p * 2, 6 * v + q * 2, 8)
        const neb = 0.6 + p * 0.6 + q * 0.7 + t * 0.85
        let path = v + 0.38 * u - 0.08 * u * u + 0.48 * p + 0.22 * q + 0.11 * t
        add(neb * glow(-0.6, -0.48, 0.78, 0.62), 126, 74, 295)
        add(glow(0.66, 0.34, 0.65) * neb, 56, 25, 206)
        add(glow(0.18, 0.69, 0.74, 0.3) * neb, 64, 15, 194)
        add(gauss(path + 0.35, 0.24) * neb ** 2, 27, 6, 118)
        add(gauss(path - 0.53, 0.19) * neb ** 3, 62, 18, 176)
        add(gauss(path - 0.51, 0.055) * neb ** 3, 49, 26, 125)
        add(gauss(path - 0.68, 0.035) * neb ** 2, 45, 19, 89)
        add(glow(-0.38, -0.55, 0.49, 0.28), 42, 28, 69)
        // Internal caustics
        add(ring(0.82, 0.19, 0.95, 1.28) * neb, 67, 13, 221)
        add(ring(0.89, 0.065, 1.36, 0.98), 72, 30, 151)
        add(ring(0.78 + 0.083 * cos(a * 3 + 0.6) + 0.02 * p, 0.008, 0.68, 0.78), 72, 38, 151)
        add(ring(0.862 + 0.045 * cos(a * 5), 0.016, 1.71, 0.72), 104, 40, 152)
        add(ring(0.84, 0.024, -2.3, 0.55), 30, 25, 64)
        const spark = random()
        if (spark > 0.997) add((spark - 0.997) * 400 * neb, 164, 135, 243)
      }
      const factor = 1 - 0.67 * gauss(r - 0.948, 0.043)
      R *= factor
      G *= factor
      B *= factor
      add(ring(0.99, 0.034, 1.14, 1.27), 121, 72, 286)
      add(ring(0.97, 0.043, -2.32, 1.36), 126, 94, 255)
      add(ring(0.987, 0.014, -2.06, 1.08), 219, 214, 255)
      add(ring(0.979, 0.012, 0.67, 0.8), 251, 180, 255)
      add(ring(0.925, 0.014, 2.77, 0.5), 125, 88, 254)
      add(ring(0.968, 0.027, -0.43, 0.46), 134, 106, 237)
      add(gauss(r - 0.996, 0.005), 122, 111, 181)
      // Softbox and curved strip reflections
      add(ring(0.895, 0.085, -2.32, 0.68), 93, 86, 147)
      add(ring(0.89, 0.033, -2.2, 0.52), 160, 160, 197)
      add(ring(0.875, 0.012, -2.1, 0.38), 147, 139, 145)
      add(ring(0.91, 0.006, -1.7, 0.53), 70, 75, 111)
      add(ring(0.949, 0.016, 0.32, 0.49), 98, 81, 180)
      add(ring(0.945, 0.006, 0.42, 0.3), 202, 178, 231)
      add(ring(0.95, 0.006, 1.67, 0.43), 139, 132, 232)
      add(glow(-0.55, -0.66, 0.35, 0.32), 54, 51, 63)
      add(glow(-0.62, -0.54, 0.08), 124, 141, 145)
      add(random() - 0.5, 5, 5, 7)
      const pos = (j * size + i) * 4
      img[pos] = min(255, R)
      img[pos + 1] = min(255, G)
      img[pos + 2] = min(255, B)
      img[pos + 3] = 255 * clamp(((1 - r) * size) / 2)
    }
  await sharp(img, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 95 })
    .toFile('src/' + name + '.webp')
}
await render('gravita', 1024, false)
await render('chrome', 256, true)
