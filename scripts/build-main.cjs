const { execSync, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('📦 Compiling Electron main thread...');
execSync('pnpm exec tsc -p electron/tsconfig.json', { stdio: 'inherit' });

console.log('📧 Bundling Sovereign Email & IMAP backend...');
const rootDir = path.join(__dirname, '..');
const emailEntry = path.join(rootDir, 'src', 'server', 'emailBackend.ts');
const emailOut = path.join(rootDir, 'dist-electron', 'emailBackend.cjs');

let esbuildMod = null;
try {
  esbuildMod = require('esbuild');
} catch {
  const pnpmDir = path.join(rootDir, 'node_modules', '.pnpm');
  if (fs.existsSync(pnpmDir)) {
    const candidates = fs.readdirSync(pnpmDir)
      .filter((name) => name.startsWith('esbuild@'))
      .sort()
      .reverse();
    for (const dir of candidates) {
      const modPath = path.join(pnpmDir, dir, 'node_modules', 'esbuild');
      if (fs.existsSync(modPath)) {
        esbuildMod = require(modPath);
        break;
      }
    }
  }
}

if (esbuildMod && typeof esbuildMod.buildSync === 'function') {
  esbuildMod.buildSync({
    entryPoints: [emailEntry],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'cjs',
    outfile: emailOut,
    logLevel: 'warning',
  });
  console.log('✅ Bundled dist-electron/emailBackend.cjs');
} else {
  console.warn('⚠️ Could not locate esbuild module — trying pnpm exec esbuild...');
  execFileSync('pnpm', ['exec', 'esbuild', emailEntry, '--bundle', '--platform=node', '--target=node20', '--format=cjs', `--outfile=${emailOut}`], { stdio: 'inherit', shell: process.platform === 'win32' });
}

console.log('📝 Writing dist-electron/package.json with valid JSON...');
fs.writeFileSync(
  path.join(__dirname, '..', 'dist-electron', 'package.json'),
  JSON.stringify({ type: 'commonjs' }, null, 2),
  'utf8'
);

console.log('✅ electron:build-main complete!');
