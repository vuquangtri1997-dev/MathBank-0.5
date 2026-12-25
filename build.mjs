import { context } from 'esbuild'
import { copyFileSync } from 'node:fs'
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
  copyFileSync('node_modules/pdfjs-dist/build/' + name, 'public/' + name)
for (const [source, asset] of [
  ['tesseract.js/dist', 'tesseract.esm.min.js'],
  ['tesseract.js/dist', 'worker.min.js'],
  ['tesseract.js-core', 'tesseract-core-lstm.wasm.js'],
  ['@tesseract.js-data/vie/4.0.0_best_int', 'vie.traineddata.gz'],
])
  copyFileSync('node_modules/' + source + '/' + asset, 'public/assets/' + asset)
const ctx = await context({
  entryPoints: { app: 'src/main.jsx', reader: 'src/reader-worker.js' },
  external: ['./pdf.min.mjs', '/assets/tesseract.esm.min.js'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  outdir: 'public',
  assetNames: 'assets/[name]',
  legalComments: 'eof',
  loader: { '.woff': 'file', '.woff2': 'file', '.ttf': 'file' },
})
if (process.argv.includes('--watch')) {
  await ctx.watch()
  await import('./server/index.mjs')
} else {
  await ctx.rebuild()
  await ctx.dispose()
}
