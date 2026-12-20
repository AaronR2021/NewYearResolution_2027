const path = require('path');
const { spawn } = require('child_process');

const mobileModules = path.resolve(__dirname, '../node_modules');
const rootModules = path.resolve(__dirname, '../../../node_modules');
process.env.NODE_PATH = [mobileModules, rootModules, process.env.NODE_PATH]
  .filter(Boolean)
  .join(path.delimiter);

const command = process.argv[2];
const args = process.argv.slice(3);

if (!command) {
  console.error('Usage: node ./scripts/with-node-path.js <command> [...args]');
  process.exit(1);
}

const child = spawn(command, args, {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
