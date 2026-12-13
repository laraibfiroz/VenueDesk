import http from 'node:http';
import { spawn } from 'node:child_process';

let apiProcess;

function startApi() {
  if (apiProcess && apiProcess.exitCode === null) return;
  apiProcess = spawn(process.execPath, ['src/server.js'], {
    cwd: process.cwd(),
    env: process.env,
    stdio: ['ignore', 'inherit', 'inherit']
  });
  apiProcess.once('exit', () => {
    apiProcess = undefined;
  });
}

async function stopApi() {
  const child = apiProcess;
  if (!child) return;
  apiProcess = undefined;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill();
  await exited;
}

const controlServer = http.createServer(async (request, response) => {
  try {
    if (request.method === 'POST' && request.url === '/stop') {
      await stopApi();
      response.writeHead(200).end('stopped');
      return;
    }
    if (request.method === 'POST' && request.url === '/start') {
      startApi();
      response.writeHead(202).end('starting');
      return;
    }
    response.writeHead(404).end('not found');
  } catch {
    response.writeHead(500).end('server control failed');
  }
});

controlServer.listen(5100, '127.0.0.1', startApi);

async function shutdown() {
  await stopApi();
  controlServer.close();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
