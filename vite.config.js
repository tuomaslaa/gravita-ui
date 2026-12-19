import { defineConfig } from 'vite'
import { zipSync } from 'fflate'
import { readFileSync } from 'node:fs'

function archive() {
  const files = [
    'lib/gravita.css',
    'lib/gravita.js',
    'lib/gravita.d.ts',
    'lib/gravita.css.d.ts',
    'LICENSE',
    'ARTWORK.md',
    'README.md',
    'example.html',
    'studio.css',
    'studio.js',
    'studio.woff2',
  ]
  const archiveFiles = Object.fromEntries(files.map((path) => [path, readFileSync(path)]))
  archiveFiles['live.html'] = Buffer.from(
    readFileSync('live.html', 'utf8').replaceAll('./index.html', './example.html'),
  )
  for (const file of ['studio-icons.svg', 'studio-licenses.txt'])
    archiveFiles[file] = readFileSync('public/' + file)
  for (const scene of ['lyra', 'sol', 'cygnus', 'dusk']) {
    const path = 'scenes/' + scene + '.webp'
    archiveFiles[path] = readFileSync('public/' + path)
  }
  return zipSync(archiveFiles)
}

export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { index: 'index.html', live: 'live.html' } } },
  plugins: [
    {
      name: 'gravita-download',
      configureServer(server) {
        server.middlewares.use('/gravita-ui.zip', (_req, res) => {
          res.setHeader('content-type', 'application/zip')
          res.end(archive())
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'LICENSE', source: readFileSync('LICENSE') })
        this.emitFile({
          type: 'asset',
          fileName: 'licenses.txt',
          source: [
            readFileSync('public/studio-licenses.txt', 'utf8'),
            'highlight.js',
            readFileSync('node_modules/highlight.js/LICENSE', 'utf8'),
          ].join('\n\n'),
        })
        this.emitFile({ type: 'asset', fileName: 'gravita-ui.zip', source: archive() })
      },
    },
  ],
})
