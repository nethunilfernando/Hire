import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Fresh throwaway test database for every run (never touches dev.db).
export default function setup() {
  const dbFile = path.resolve('prisma/test.db');
  fs.rmSync(dbFile, { force: true });
  fs.rmSync(`${dbFile}-journal`, { force: true });
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  });
}
