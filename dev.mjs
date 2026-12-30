import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();

const backend = spawn(
  'python',
  ['-m', 'uvicorn', 'app.main:app', '--reload', '--host', '127.0.0.1', '--port', '8000'],
  { cwd: path.join(root, 'backend'), stdio: 'inherit', shell: true }
);

const frontend = spawn(
  'npm',
  ['run', 'dev'],
  { cwd: path.join(root, 'frontend'), stdio: 'inherit', shell: true }
);

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
