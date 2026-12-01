import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jig } from '../src/index'

type Hook = (...args: unknown[]) => unknown
const hook = (plugin: object, name: string) => (plugin as Record<string, Hook>)[name]!.bind(plugin)

function appRoot() {
  const root = mkdtempSync(join(tmpdir(), 'jig-vite-'))
  mkdirSync(join(root, 'jig'))
  writeFileSync(join(root, 'jig/index.html'), '<html><body>jig page</body></html>')
  writeFileSync(join(root, 'index.html'), '<html><body>app page</body></html>')
  return root
}

afterEach(() => {
  delete process.env['JIG_BUILD']
})

describe('story source', () => {
  it('adds the file source to a story module, and to nothing else', () => {
    const [source] = jig()
    const code =
      'export const story = { name: "A" }\nexport const template = <template>hi</template>'
    const out = hook(source!, 'transform')(code, '/app/components/a.story.gts') as string
    expect(out.startsWith(code)).toBe(true)
    expect(out).toContain(`export const __jigSource = ${JSON.stringify(code)}`)
    expect(hook(source!, 'transform')(code, '/app/components/a.gts')).toBeNull()
  })
})

describe('dev server', () => {
  function serve(url: string, headers: Record<string, string> = { 'sec-fetch-dest': 'document' }) {
    const root = appRoot()
    const plugin = jig().find(p => p.name === 'jig:serve')!
    let middleware!: (req: object, res: object, next: () => void) => Promise<void>
    const transformIndexHtml = vi.fn(async (_url: string, html: string) => html.toUpperCase())
    hook(
      plugin,
      'configureServer',
    )({
      config: { root, logger: { info: vi.fn() } },
      middlewares: { use: (fn: typeof middleware) => (middleware = fn) },
      transformIndexHtml,
      printUrls: vi.fn(),
    })
    const res = {
      statusCode: 0,
      headers: {} as Record<string, string>,
      body: '',
      setHeader(name: string, value: string) {
        this.headers[name] = value
      },
      end(body = '') {
        this.body = body
      },
    }
    const next = vi.fn()
    return middleware({ method: 'GET', url, headers }, res, next).then(() => ({
      res,
      next,
      transformIndexHtml,
    }))
  }

  it('serves the jig page at /jig/, rendered as index.html so that Embroider fills it', async () => {
    const { res, transformIndexHtml } = await serve('/jig/?jig-canvas')
    expect(res.statusCode).toBe(200)
    expect(res.body).toBe('<HTML><BODY>JIG PAGE</BODY></HTML>')
    expect(transformIndexHtml.mock.calls[0]![0]).toBe('/index.html')
  })

  it('redirects /jig to /jig/ and keeps the query', async () => {
    const { res } = await serve('/jig?x=1')
    expect(res.statusCode).toBe(302)
    expect(res.headers['Location']).toBe('/jig/?x=1')
  })

  it('leaves other pages and asset requests alone', async () => {
    expect((await serve('/')).next).toHaveBeenCalled()
    expect((await serve('/jig/app.js', { 'sec-fetch-dest': 'script' })).next).toHaveBeenCalled()
  })
})

describe('static build', () => {
  it('does nothing to a normal build', () => {
    const plugin = jig().find(p => p.name === 'jig:build')!
    expect(hook(plugin, 'config')({}, { command: 'build' })).toBeUndefined()
  })

  it('builds the jig page in place of index.html, with relative asset paths', () => {
    process.env['JIG_BUILD'] = '1'
    const root = appRoot()
    const plugin = jig({ outDir: 'out' }).find(p => p.name === 'jig:build')!
    const config = hook(plugin, 'config')({ root }, { command: 'build' }) as {
      base: string
      build: { outDir: string }
    }
    expect(config.base).toBe('./')
    expect(config.build.outDir).toBe('out')
    hook(plugin, 'configResolved')({ root })
    expect(hook(plugin, 'load')(join(root, 'index.html'))).toContain('jig page')
    expect(hook(plugin, 'load')(join(root, 'other.html'))).toBeNull()
  })
})

describe('app entrypoint', () => {
  const entry = [
    'import * as amdModule0 from "./components/button.gts"',
    'import * as amdModule1 from "./components/button.story.gts"',
    'import * as amdModule2 from "./stories/chat.story.ts"',
    'let exportFastbootModules = {};',
    'export default Object.assign({',
    '      "test-app/components/button": amdModule0,',
    '      "test-app/components/button.story": amdModule1,',
    '      "test-app/stories/chat.story": amdModule2,',
    '}, exportFastbootModules);',
  ].join('\n')

  it('keeps story files out of the app modules: only the Jig page loads them', () => {
    const plugin = jig().find(p => p.name === 'jig:app-entry')!
    const out = hook(plugin, 'transform')(entry, '/app/-embroider-entrypoint.js') as string
    expect(out).not.toContain('story')
    expect(out).toContain('import * as amdModule0 from "./components/button.gts"')
    expect(out).toContain('"test-app/components/button": amdModule0,')
  })

  it('leaves other modules, and an entrypoint without stories, alone', () => {
    const plugin = jig().find(p => p.name === 'jig:app-entry')!
    expect(hook(plugin, 'transform')(entry, '/app/app.ts')).toBeNull()
    expect(
      hook(plugin, 'transform')(
        'import * as amdModule0 from "./a.ts"',
        '/-embroider-entrypoint.js',
      ),
    ).toBeNull()
  })
})

describe('docs files', () => {
  const docs = () => jig().find(p => p.name === 'jig:docs')!

  it('turns a *.docs.md file into its title and HTML', () => {
    const md = '---\ntitle: UI/Button\n---\n\nA **button** starts an action.\n'
    const out = hook(docs(), 'transform')(md, '/app/button.docs.md') as string
    expect(out).toContain('export const title = "UI/Button"')
    expect(out).toContain('<strong>button</strong>')
    expect(out).not.toContain('title: UI/Button')
  })

  it('exports the order of a guide page', () => {
    const md = '---\ntitle: Guide/Install\norder: 2\n---\n\nText.\n'
    expect(hook(docs(), 'transform')(md, '/app/install.docs.md')).toContain(
      'export const order = 2',
    )
  })

  it('names the file when it has no title', () => {
    expect(() => hook(docs(), 'transform')('# Hi', '/app/x.docs.md')).toThrow(/x\.docs\.md.*title/)
  })

  it('leaves other files alone', () => {
    expect(hook(docs(), 'transform')('# Hi', '/app/README.md')).toBeNull()
  })
})
