/**
 * Builds the pure-JS MATIP WebView bundle (no native libnode.so required) into
 * android/app/src/main/assets/matip-server-bundle.js, embedding static assets
 * (such as assets/logo.png and mobile.html) so the APK stays ~5-6 MB while
 * running the full MATIP platform offline inside Android WebView's V8 engine.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const bundlerDir = path.join(rootDir, 'scripts', 'android-bundler');
const require = createRequire(path.join(bundlerDir, 'package.json'));
const esbuild = require('esbuild');

const shimsDir = path.join(rootDir, 'scripts', 'webview-shims');
const assetsOutDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets');
const outFile = path.join(assetsOutDir, 'matip-server-bundle.js');

// Remove legacy nodejs-project assets so APK stays lean (~5-6 MB)
const legacyNodeAssets = path.join(assetsOutDir, 'nodejs-project');
if (fs.existsSync(legacyNodeAssets)) {
  fs.rmSync(legacyNodeAssets, { recursive: true, force: true });
}
fs.mkdirSync(assetsOutDir, { recursive: true });

// Embed small static assets referenced by fs.readFileSync in routes.ts
const embeddedAssets = {};
const logoPath = path.join(rootDir, 'assets', 'logo.png');
if (fs.existsSync(logoPath)) {
  embeddedAssets['assets/logo.png'] = fs.readFileSync(logoPath).toString('base64');
}
const mobileHtmlPath = path.join(rootDir, 'mobile.html');
if (fs.existsSync(mobileHtmlPath)) {
  embeddedAssets['mobile.html'] = fs.readFileSync(mobileHtmlPath).toString('base64');
}

const nodeBuiltinsPlugin = {
  name: 'matip-node-builtins',
  setup(build) {
    const map = {
      'node:http': path.join(shimsDir, 'http.mjs'),
      'http': path.join(shimsDir, 'http.mjs'),
      'node:fs': path.join(shimsDir, 'fs.mjs'),
      'fs': path.join(shimsDir, 'fs.mjs'),
      'node:path': path.join(shimsDir, 'path.mjs'),
      'path': path.join(shimsDir, 'path.mjs'),
      'node:crypto': path.join(shimsDir, 'crypto.mjs'),
      'crypto': path.join(shimsDir, 'crypto.mjs'),
      'node:buffer': path.join(shimsDir, 'buffer.mjs'),
      'buffer': path.join(shimsDir, 'buffer.mjs')
    };
    build.onResolve({ filter: /^(node:)?(http|fs|path|crypto|buffer)$/ }, args => {
      const target = map[args.path];
      return target ? { path: target } : null;
    });
  }
};

await esbuild.build({
  entryPoints: [path.join(shimsDir, 'entry.mjs')],
  bundle: true,
  platform: 'browser',
  target: ['chrome100', 'es2022'],
  format: 'iife',
  minify: true,
  treeShaking: true,
  outfile: outFile,
  nodePaths: [path.join(bundlerDir, 'node_modules')],
  plugins: [nodeBuiltinsPlugin],
  banner: {
    js: `globalThis.__MATIP_EMBEDDED_ASSETS = ${JSON.stringify(embeddedAssets)};`
  }
});

const stat = fs.statSync(outFile);
console.log(`Built self-contained MATIP WebView bundle: ${outFile} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
