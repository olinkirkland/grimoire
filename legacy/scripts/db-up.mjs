// Starts the local Postgres container when Docker is available.
// Never fails: without Docker it prints one line and exits 0 so `npm run dev:legacy` still starts the client.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const composeFile = fileURLToPath(new URL('../docker-compose.yml', import.meta.url));

const run = (args, stdio) => spawnSync('docker', args, { stdio, encoding: 'utf8' });

const info = run(['info', '--format', '{{.ServerVersion}}'], 'pipe');
if (info.error || info.status !== 0) {
    const reason = info.error ? 'docker is not installed' : 'the Docker daemon is not running';
    console.log(
        `[db] Skipped local Postgres: ${reason}. Start Docker and run "npm run db:up", or set DATABASE_URL yourself.`
    );
    process.exit(0);
}

const up = run(['compose', '-f', composeFile, 'up', '-d', '--wait'], 'inherit');
if (up.status !== 0) {
    console.log('[db] Skipped local Postgres: "docker compose up -d --wait" failed (see output above).');
}
process.exit(0);
