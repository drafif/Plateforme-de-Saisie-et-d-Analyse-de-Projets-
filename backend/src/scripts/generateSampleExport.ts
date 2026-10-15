import { execSync } from 'child_process';
import path from 'path';

const projectRoot = path.resolve(process.cwd(), '..');
const scriptPath = path.join(projectRoot, 'scripts', 'writeMigrationSampleExport.ts');

execSync(`npx tsx "${scriptPath}"`, {
  cwd: projectRoot,
  stdio: 'inherit',
});
