import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { init } from '../src/index'

const BLUEPRINT_VITE = `import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';

export default defineConfig({
  plugins: [
    classicEmberSupport(),
    ember(),
    babel({ babelHelpers: 'runtime', extensions }),
  ],
});
`

function app({ vite = BLUEPRINT_VITE, lock = 'pnpm-lock.yaml' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'jig-init-'))
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'my-app',
        scripts: { start: 'vite' },
        devDependencies: { 'ember-source': '~6.8.0', vite: '^7.0.0' },
      },
      null,
      2,
    ),
  )
  writeFileSync(join(dir, 'vite.config.mjs'), vite)
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({ include: ['app', 'tests', 'types'] }, null, 2),
  )
  writeFileSync(join(dir, lock), '')
  mkdirSync(join(dir, 'app'))
  return dir
}

const read = (dir: string, file: string) => readFileSync(join(dir, file), 'utf8')

describe('jig init', () => {
  it('adds the page, the entry, a first story, the plugin, scripts and dependencies', () => {
    const dir = app()
    const report = init(dir)
    expect(read(dir, 'jig/index.html')).toContain(
      '<script type="module" src="/jig/main.ts"></script>',
    )
    const main = read(dir, 'jig/main.ts')
    expect(main).toContain("import App from 'my-app/app'")
    expect(main).toContain("import config from 'my-app/config/environment'")
    expect(main).toContain("import.meta.glob('../app/**/*.story.{gts,md}', { eager: true })")
    expect(existsSync(join(dir, 'app/stories/welcome.story.gts'))).toBe(true)

    const vite = read(dir, 'vite.config.mjs')
    expect(vite).toContain("import { jig } from '@jig-ts/vite';")
    expect(vite).toMatch(/plugins: \[\s*jig\(\),\s*classicEmberSupport\(\)/)

    const pkg = JSON.parse(read(dir, 'package.json'))
    expect(pkg.devDependencies['@jig-ts/ember']).toMatch(/^\^/)
    expect(pkg.devDependencies['@jig-ts/vite']).toMatch(/^\^/)
    expect(pkg.scripts['jig']).toBe('vite --open /jig/')
    expect(pkg.scripts['build:jig']).toBe('JIG_BUILD=1 vite build')
    expect(JSON.parse(read(dir, 'tsconfig.json')).include).toContain('jig')
    expect(report.install).toBe('pnpm install')
    expect(report.manual).toEqual([])
  })

  it('changes nothing the second time', () => {
    const dir = app()
    init(dir)
    const before = ['vite.config.mjs', 'package.json', 'jig/main.ts', 'tsconfig.json'].map(f =>
      read(dir, f),
    )
    const report = init(dir)
    expect(
      ['vite.config.mjs', 'package.json', 'jig/main.ts', 'tsconfig.json'].map(f => read(dir, f)),
    ).toEqual(before)
    expect(report.written).toEqual([])
  })

  it('says what to do by hand when it cannot find the plugins list', () => {
    const dir = app({ vite: 'export default makeConfig()\n', lock: 'package-lock.json' })
    const report = init(dir)
    expect(read(dir, 'vite.config.mjs')).toBe('export default makeConfig()\n')
    expect(report.manual.join('\n')).toMatch(/jig\(\)/)
    expect(report.install).toBe('npm install')
  })

  it('refuses a folder that is not an Ember app on Vite', () => {
    const dir = mkdtempSync(join(tmpdir(), 'jig-init-'))
    writeFileSync(join(dir, 'package.json'), '{"name":"x"}')
    expect(() => init(dir)).toThrow(/ember-source/)
  })

  it('keeps a one-line plugins list on one line', () => {
    const dir = app({
      vite: "import { defineConfig } from 'vite'\nimport { ember } from '@embroider/vite'\n\nexport default defineConfig({\n  plugins: [ember()],\n})\n",
    })
    init(dir)
    expect(read(dir, 'vite.config.mjs')).toContain('  plugins: [jig(), ember()],')
    expect(read(dir, 'vite.config.mjs')).toContain(
      "import { ember } from '@embroider/vite'\nimport { jig } from '@jig-ts/vite'\n",
    )
  })

  it('finds the lockfile of a workspace in a parent folder', () => {
    const root = mkdtempSync(join(tmpdir(), 'jig-workspace-'))
    writeFileSync(join(root, 'pnpm-lock.yaml'), '')
    const dir = join(root, 'apps', 'web')
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name: 'web', devDependencies: { 'ember-source': '~6.8.0' } }),
    )
    writeFileSync(join(dir, 'vite.config.mjs'), BLUEPRINT_VITE)
    expect(init(dir).install).toBe('pnpm install')
  })
})
