import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/dist-jig/**',
      '**/declarations/**',
      '**/.generated/**',
      // Ember build tooling, kept as ember-cli generates it.
      'test-app/config/**',
      'test-app/*.{mjs,cjs}',
      '**/*.d.ts',
      '.claude/**',
      'docs/**',
      // The Ember Workbench footer kit: a copy, kept as the kit writes it.
      'scripts/workbench-footer/**',
      'scripts/release-kit/**',
      // The copy of buildIndex from the Scribe bundle (scripts/scribe-palette/sync.mjs).
      'scripts/scribe-palette/build-index.mjs',
      // Templates that `jig init` copies into an app.
      'packages/cli/templates/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Tests and build tooling are outside the publishable projects on purpose, so type-aware
    // linting is pointed at a project that includes them.
    files: [
      '*.config.ts',
      'eslint.config.js',
      'packages/*/tsup.config.ts',
      'packages/*/vitest.config.ts',
      'packages/*/rollup.config.mjs',
      'packages/*/tests/**/*.ts',
      'scripts/*.mjs',
      'scripts/scribe-palette/*.mjs',
      'packages/*/bin/*.mjs',
      'packages/*/addon-main.cjs',
    ],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: './tsconfig.tools.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // ember-cli loads addon-main.cjs with require(), so it is CommonJS.
    files: ['packages/*/addon-main.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { require: 'readonly', module: 'writable', __dirname: 'readonly' },
    },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['scripts/*.mjs', 'scripts/scribe-palette/*.mjs', 'packages/*/bin/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        fetch: 'readonly',
        process: 'readonly',
        // Callbacks that Playwright runs in the page.
        document: 'readonly',
        getComputedStyle: 'readonly',
      },
    },
  },
)
