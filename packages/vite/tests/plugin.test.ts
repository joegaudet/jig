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
    'import * as amdModule3 from "./stories/badge.story.md"',
    'let exportFastbootModules = {};',
    'export default Object.assign({',
    '      "test-app/components/button": amdModule0,',
    '      "test-app/components/button.story": amdModule1,',
    '      "test-app/stories/chat.story": amdModule2,',
    '      "test-app/stories/badge.story.md": amdModule3,',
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

describe('markdown files', () => {
  const plugin = () => jig().find(p => p.name === 'jig:docs')!
  const ctx = (watched: string[] = []) => ({
    resolve: async (source: string) => ({ id: source.replace(/^\.\//, '/app/') }),
    addWatchFile: (file: string) => watched.push(file),
  })
  const call = (name: string, context: object, ...args: unknown[]) =>
    (plugin() as unknown as Record<string, Hook>)[name]!.call(context, ...args)

  it('serves a *.docs.md or *.story.md file under an id that ends in .gts, for Embroider and Babel', async () => {
    expect(await call('resolveId', ctx(), './ui.docs.md', '/app/main.ts')).toBe(
      '/app/ui.docs.md.gts',
    )
    expect(await call('resolveId', ctx(), './badge.story.md', '/app/main.ts')).toBe(
      '/app/badge.story.md.gts',
    )
    // The dev server asks for the module again by its URL.
    expect(await call('resolveId', ctx(), '/app/badge.story.md.gts', undefined)).toBe(
      '/app/badge.story.md.gts',
    )
    expect(await call('resolveId', ctx(), './README.md', '/app/main.ts')).toBeNull()
    expect(await call('resolveId', ctx(), './ui.docs.md?raw', '/app/main.ts')).toBeNull()
  })

  it('loads the markdown as a gts module, and watches the markdown file', () => {
    const root = appRoot()
    writeFileSync(join(root, 'ui.docs.md'), '---\ntitle: UI\n---\n\nA **button**.\n')
    writeFileSync(
      join(root, 'badge.story.md'),
      '---\nname: UI/Badge\n---\n\n```gts\n<b>hi</b>\n```\n',
    )
    const watched: string[] = []
    const docs = call('load', ctx(watched), join(root, 'ui.docs.md.gts')) as string
    expect(docs).toContain('export const title = "UI"')
    expect(docs).toContain('<strong>button</strong>')
    const story = call('load', ctx(watched), join(root, 'badge.story.md.gts')) as string
    expect(story).toContain('export const template = <template><b>hi</b></template>')
    expect(watched).toEqual([join(root, 'ui.docs.md'), join(root, 'badge.story.md')])
    expect(call('load', ctx(), join(root, 'index.html'))).toBeNull()
  })

  it('adds no second source to a story from markdown', () => {
    const [source] = jig()
    expect(hook(source!, 'transform')('x', '/app/badge.story.md.gts')).toBeNull()
  })
})
