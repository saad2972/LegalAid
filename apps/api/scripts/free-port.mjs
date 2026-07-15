import { execSync } from 'node:child_process';

const port = process.argv[2] ?? process.env.PORT ?? '3000';

function killWindows(port) {
  let output;
  try {
    output = execSync(`netstat -ano -p tcp`, { encoding: 'utf8' });
  } catch {
    return;
  }

  const pids = new Set();
  for (const line of output.split('\n')) {
    const match = line.match(/^\s*TCP\s+\S*:(\d+)\s+\S+\s+LISTENING\s+(\d+)/i);
    if (match && match[1] === String(port)) {
      pids.add(match[2]);
    }
  }

  for (const pid of pids) {
    try {
      execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
      console.log(`[free-port] killed process ${pid} on port ${port}`);
    } catch {
      console.warn(
        `[free-port] could not kill process ${pid} on port ${port} (run this terminal as Administrator to force it)`,
      );
    }
  }
}

function killPosix(port) {
  let pids;
  try {
    pids = execSync(`lsof -ti tcp:${port}`, { encoding: 'utf8' }).trim();
  } catch {
    return;
  }
  if (!pids) return;

  for (const pid of pids.split('\n').filter(Boolean)) {
    try {
      execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
      console.log(`[free-port] killed process ${pid} on port ${port}`);
    } catch {
      console.warn(`[free-port] could not kill process ${pid} on port ${port}`);
    }
  }
}

if (process.platform === 'win32') {
  killWindows(port);
} else {
  killPosix(port);
}
