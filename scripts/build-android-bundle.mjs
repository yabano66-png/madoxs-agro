/**
 * Builds the standalone Node 18 bundle for the embedded Android runtime.
 * Copies assets/ and writes main.js + server.cjs into android/app/src/main/assets/nodejs-project/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'nodejs-project');
const serverEntry = path.join(rootDir, 'src', 'server.ts');
const bundleOut = path.join(outDir, 'server.cjs');

fs.mkdirSync(outDir, { recursive: true });

const esbuildArgs = [
  '--yes',
  'esbuild@0.24.2',
  serverEntry,
  '--bundle',
  '--platform=node',
  '--target=node18',
  '--format=cjs',
  `--outfile=${bundleOut}`
];

if (process.platform === 'win32') {
  execFileSync('cmd.exe', ['/c', 'npx.cmd', ...esbuildArgs], { stdio: 'inherit' });
} else {
  execFileSync('npx', esbuildArgs, { stdio: 'inherit' });
}

const mainJs = `'use strict';
if (!process.env.PORT) process.env.PORT = '3000';
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'development';
process.chdir(__dirname);
require('./server.cjs');
`;
fs.writeFileSync(path.join(outDir, 'main.js'), mainJs, 'utf-8');

const srcAssets = path.join(rootDir, 'assets');
const dstAssets = path.join(outDir, 'assets');
if (fs.existsSync(srcAssets)) {
  fs.cpSync(srcAssets, dstAssets, { recursive: true, force: true });
}

console.log(`Built Android embedded Node bundle at ${outDir}`);
