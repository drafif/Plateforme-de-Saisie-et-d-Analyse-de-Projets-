import fs from 'fs';

const path = new URL('../src/components/Dashboard.tsx', import.meta.url);
let s = fs.readFileSync(path, 'utf8');

const start = '      {/* __REMOVE_LEGACY_KPI_START__ */}';
const end = '      {/* 3. APP LISTING AND ADVANCED FILTERBAR */}';
const i = s.indexOf(start);
const j = s.indexOf(end);
if (i < 0 || j < 0) {
  console.error('markers not found', i, j);
  process.exit(1);
}
s = s.slice(0, i) + end + s.slice(j + end.length);

const oldClose = '    </div>\n  );\n}';
const ni = s.lastIndexOf(oldClose);
if (ni < 0) {
  console.error('close not found');
  process.exit(1);
}
s = s.slice(0, ni) + '    </div>\n    </>\n  );\n}' + s.slice(ni + oldClose.length);

fs.writeFileSync(path, s);
console.log('removed legacy kpi block');
