module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'modules-are-isolated',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/([^/]+)/', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'module-public-api',
      severity: 'error',
      from: { pathNot: '^src/modules/' },
      to: {
        path: '^src/modules/[^/]+/',
        pathNot: '^src/modules/[^/]+/(index\\.ts|i18n/[a-z]+\\.json)$',
      },
    },
    {
      name: 'entities-public-api',
      severity: 'error',
      from: { pathNot: '^src/entities/' },
      to: {
        path: '^src/entities/[^/]+/',
        pathNot: '^src/entities/[^/]+/index\\.ts$',
      },
    },
    {
      name: 'entities-look-down',
      severity: 'error',
      from: { path: '^src/entities/' },
      to: { path: '^src/(app|modules)/' },
    },
    {
      name: 'shared-looks-at-nothing',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(app|modules|entities)/' },
    },
    {
      name: 'only-main-imports-app',
      severity: 'error',
      from: { pathNot: '^src/(app/|main\\.tsx$)' },
      to: { path: '^src/app/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.json'] },
  },
};
