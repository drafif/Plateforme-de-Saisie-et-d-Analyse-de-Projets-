import fs from 'fs';
import path from 'path';
import { DEFAULT_ADMIN_SETTINGS, INITIAL_PROJECT_DATA, INITIAL_USER_DATA } from '../src/data';

const output = {
  users: INITIAL_USER_DATA,
  projects: INITIAL_PROJECT_DATA,
  adminSettings: DEFAULT_ADMIN_SETTINGS,
  auditLogs: [] as unknown[],
  meta: {
    defaultCreatedByUserId: 'usr-admin',
  },
};

const outPath = path.join(
  process.cwd(),
  'backend',
  'data',
  'localStorage-export.example.json'
);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`, 'utf-8');
console.log(`Export exemple généré: ${outPath}`);
