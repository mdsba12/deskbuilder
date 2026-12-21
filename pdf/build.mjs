// Bundles the editor into one classic script (dist/editor.js) so it also runs when opened from disk.
// The PDF.js worker is embedded as text and started from a Blob URL, which also works from disk.
import * as esbuild from 'esbuild';
import fs from 'fs';

const workerText = fs.readFileSync('node_modules/pdfjs-dist/build/pdf.worker.mjs', 'utf8');
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/worker-source.js', 'export default ' + JSON.stringify(workerText) + ';\n');
fs.mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  outfile: 'dist/editor.js',
  logLevel: 'warning',
});
console.log('built dist/editor.js');
