import fs from 'fs';

const path = 'src/components/Dashboard.tsx';
let s = fs.readFileSync(path, 'utf8');

const start = '  return (\n\n    <div className="space-y-8" id="dashboard-root">';
const end = '      {/* 3. APP LISTING AND ADVANCED FILTERBAR */}';
const i = s.indexOf(start);
const j = s.indexOf(end);
if (i < 0 || j < 0) {
  console.error('markers not found', i, j);
  process.exit(1);
}

const insert = `  return (
    <>
      <StickyFilters
        periodStartYear={periodStartYear}
        periodEndYear={periodEndYear}
        typeFilter={typeFilter}
        availableYears={availableYears}
        endYearOptions={endYearOptions}
        activeProjectsCount={filteredByPeriodProjects.length}
        totalProjectsCount={projects.length}
        searchTerm={searchTerm}
        onPeriodStartChange={handlePeriodStartYearChange}
        onPeriodEndChange={handlePeriodEndYearChange}
        onTypeFilterChange={setTypeFilter}
        onSearchChange={setSearchTerm}
        onPresetAll={() => { setPeriodStartYear(''); setPeriodEndYear(''); }}
        onPresetYear={(year) => { setPeriodStartYear(year); setPeriodEndYear(year); }}
        isPresetActive={isPresetActive}
      />

      <div className="max-w-[1600px] mx-auto px-4 py-8 space-y-10" id="dashboard-root">
        <CommonKPISection
          projects={filteredByPeriodProjects}
          periodStart={periodStart}
          periodEnd={periodEnd}
          materialsPdfAction={
            <button
              id="btn-report-materials-pdf"
              onClick={generateMaterialsReportPDF}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Générer le rapport de synthèse annuel/périodique des matériels"
              type="button"
            >
              <Printer className="h-4 w-4" />
              <span>Générer Rapport Matériels (PDF)</span>
            </button>
          }
        />

        <div className={\`grid grid-cols-1 gap-8 \${typeFilter === 'all' ? 'xl:grid-cols-2' : ''}\`}>
          {(typeFilter === 'all' || typeFilter === 'bilateral') && (
            <BilateralKPISection
              projects={filteredByPeriodProjects}
              periodStart={periodStart}
              periodEnd={periodEnd}
            />
          )}
          {(typeFilter === 'all' || typeFilter === 'multilateral') && (
            <MultilateralKPISection
              projects={filteredByPeriodProjects}
              periodStart={periodStart}
              periodEnd={periodEnd}
            />
          )}
        </div>

`;

s = s.slice(0, i) + insert + s.slice(j);

const oldEnd = '    </div>\n  );\n}';
const ni = s.lastIndexOf(oldEnd);
if (ni < 0) {
  console.error('closing not found');
  process.exit(1);
}
s = s.slice(0, ni) + '    </div>\n    </>\n  );\n}' + s.slice(ni + oldEnd.length);

fs.writeFileSync(path, s);
console.log('Dashboard patched');
