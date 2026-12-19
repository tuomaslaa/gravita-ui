import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const cwd = mkdtempSync(join(tmpdir(), 'gravita-ui-'))
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { encoding: 'utf8' })
try {
  const [pkg] = JSON.parse(npm('pack', '--json', '--ignore-scripts', '--pack-destination', cwd))
  assert.deepEqual(pkg.files.map((file) => file.path).sort(), [
    'LICENSE',
    'README.md',
    'lib/gravita.css',
    'lib/gravita.css.d.ts',
    'lib/gravita.d.ts',
    'lib/gravita.js',
    'package.json',
  ])
  npm(
    'install',
    '--prefix',
    cwd,
    '--ignore-scripts',
    '--offline',
    '--no-audit',
    '--no-fund',
    join(cwd, pkg.filename),
  )
  const run = (...args) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit' })
  run(
    '--input-type=module',
    '-e',
    `
    import assert from 'node:assert/strict'
    import { initGravita, spring } from '${pkg.name}'
    assert.equal(typeof initGravita, 'function')
    assert.equal(spring({x:0, y:0, vx:0, vy:0}, 0, 0, 0.016), false)
    assert.ok(import.meta.resolve('${pkg.name}/gravita.css').endsWith('/lib/gravita.css'))
  `,
  )
  writeFileSync(
    join(cwd, 'consumer.mts'),
    `
    import '${pkg.name}/gravita.css'
    import { initGravita, spring, type SpringBody } from '${pkg.name}'
    const gravita = initGravita(document.body)
    const dismiss = gravita.toast('Uploaded', { duration: 0 })
    dismiss()
    gravita.refresh()
    gravita.destroy()
    const body: SpringBody = { x: 0, y: 0, vx: 0, vy: 0 }
    const moving: boolean = spring(body, 1, 2, 0.016)
  `,
  )
  run(
    resolve('node_modules/typescript/bin/tsc'),
    '--strict',
    '--noEmit',
    '--module',
    'nodenext',
    'consumer.mts',
  )
  console.log(
    `Verified ${pkg.filename} (${pkg.size} bytes) and its JavaScript, CSS and TypeScript exports.`,
  )
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
