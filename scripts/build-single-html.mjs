import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const tmpDir = path.resolve(root, '.tmp-single-build');
const outDir = path.resolve(root, 'standalone');

fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await build({
  configFile: false,
  mode: 'production',
  root,
  base: './',
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: { '@': root },
  },
  build: {
    outDir: tmpDir,
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    target: 'es2020',
    rollupOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});

let html = fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8');

// Remove preload tags pointing to external /images/*.webp since we inline them as base64
html = html.replace(/\s*<link[^>]*rel="preload"[^>]*\/images\/portal-[^"]+\.webp"[^>]*\/?>/gi, '');

// Inline stylesheet(s)
html = html.replace(
  /<link[^>]*rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*\/?>/gi,
  (_match, href) => {
    const cssPath = path.join(tmpDir, href.replace(/^\.\//, '').replace(/^\//, ''));
    if (!fs.existsSync(cssPath)) return _match;
    const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
    return `<style>${css}</style>`;
  },
);

// Build base64 data URI map for the 5 Welcome portal WebP images
const imgDir = path.resolve(root, 'public/images');
const imageMap = {};
if (fs.existsSync(imgDir)) {
  for (const file of fs.readdirSync(imgDir)) {
    if (!file.endsWith('.webp')) continue;
    const b64 = fs.readFileSync(path.join(imgDir, file)).toString('base64');
    imageMap[`/images/${file}`] = `data:image/webp;base64,${b64}`;
  }
}

// Inline module script(s) and substitute /images/*.webp with base64 data URIs
html = html.replace(
  /<script[^>]*type="module"[^>]*src="([^"]+\.js)"[^>]*><\/script>/gi,
  (_match, src) => {
    const jsPath = path.join(tmpDir, src.replace(/^\.\//, '').replace(/^\//, ''));
    if (!fs.existsSync(jsPath)) return _match;
    let js = fs.readFileSync(jsPath, 'utf8');
    for (const [key, dataUri] of Object.entries(imageMap)) {
      js = js.split(key).join(dataUri);
    }
    // Escape raw ASCII C0 and C1 control characters (e.g. 0x01, 0x80, 0x85, 0x8A in jsPDF/whitespace libs)
    // so strict HTML5 parsers (parse5) never fail with control-character-in-input-stream.
    js = js.replace(
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g,
      (ch) => `\\x${ch.charCodeAt(0).toString(16).padStart(2, '0')}`,
    );
    js = js.replace(/<\/script/gi, '<\\/script');
    return `<script type="module">${js}</script>`;
  },
);

const finalPath = path.join(outDir, 'index.html');
fs.writeFileSync(finalPath, html, 'utf8');

const publicDownloadDir = path.resolve(root, 'public/downloads');
fs.mkdirSync(publicDownloadDir, { recursive: true });
const publicDownloadPath = path.join(publicDownloadDir, 'Xdimensions-index.html');
fs.writeFileSync(publicDownloadPath, html, 'utf8');

fs.rmSync(tmpDir, { recursive: true, force: true });

const stats = fs.statSync(finalPath);
console.log(`Built standalone single-file HTML: ${finalPath} & ${publicDownloadPath} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`);
