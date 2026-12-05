const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('📦 Compiling Electron main thread...');
execSync('pnpm exec tsc -p electron/tsconfig.json', { stdio: 'inherit' });

console.log('📝 Writing dist-electron/package.json with valid JSON...');
fs.writeFileSync(
  path.join(__dirname, '..', 'dist-electron', 'package.json'),
  JSON.stringify({ type: 'commonjs' }, null, 2),
  'utf8'
);

console.log('✅ electron:build-main complete!');
