// Creates a consistent snapshot of the MediLink database.
// Usage: node server/backup.mjs [output-dir]
// Schedule via cron/Task Scheduler, e.g. daily.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { db } from './db.mjs';

const serverDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2] ?? join(serverDir, 'backups');
mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const target = join(outDir, `medilink-${stamp}.db`);

db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
console.log(`Backup written: ${target}`);
