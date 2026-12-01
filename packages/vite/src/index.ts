import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { marked } from 'marked'
import type { Plugin, UserConfig } from 'vite'

export interface JigOptions {
  /** The stories page, from the app root. */
  page?: string
  /** Where the dev server serves the page. It starts and ends with `/`. */
  path?: string
  /** The folder of the static build. */
  outDir?: string
}

const STORY_FILE = /\.story\.(gts|gjs|ts|js)$/
const DOCS_FILE = /\.docs\.md$/
const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n?/
const STORY_MODULE = /\.story(\.(gts|gjs|ts|js))?$/

/** Whether the build is the Jig static build: `JIG_BUILD=1 vite build`. */
const isJigBuild = () => Boolean(process.env['JIG_BUILD'])

/**
 * Jig for an Embroider + Vite app. Put it before `ember()`:
 *
 *     plugins: [jig(), classicEmberSupport(), ember(), babel(...)]
 */
export function jig({
  page = 'jig/index.html',
  path = '/jig/',
  outDir = 'dist-jig',
}: JigOptions = {}): Plugin[] {
  if (isJigBuild()) {
    // Its own Embroider prebuild, so that it never replaces the one of the app build.
    process.env['EMBROIDER_WORKING_DIRECTORY'] ??= 'node_modules/.embroider-jig'
  }
  let root = process.cwd()

  return [
    {
      // The Source panel and the docs pages show the story file as the author wrote it.
      name: 'jig:source',
      enforce: 'pre',
      transform(code, id) {
        if (!STORY_FILE.test(id.split('?')[0]!)) return null
        return `${code}\nexport const __jigSource = ${JSON.stringify(code)}`
      },
    },
    {
      // Embroider puts every file under app/ in the app's module map. A story file there is
      // for the Jig page only, which loads it through its own glob.
      name: 'jig:app-entry',
      enforce: 'pre',
      transform(code, id) {
        if (!id.includes('-embroider-entrypoint')) return null
        const dropped = new Set<string>()
        const imports = code.replace(
          /^\s*import \* as (amdModule\d+) from "([^"]+)";?\s*$/gm,
          (line, name: string, file: string) => {
            if (!STORY_MODULE.test(file)) return line
            dropped.add(name)
            return ''
          },
        )
        if (dropped.size === 0) return null
        return imports.replace(/^\s*"[^"]+": (amdModule\d+),\s*$/gm, (line, name: string) =>
          dropped.has(name) ? '' : line,
        )
      },
    },
    {
      // Prose for a docs page: `title:` in the front matter names the story folder.
      name: 'jig:docs',
      enforce: 'pre',
      transform(code, id) {
        const file = id.split('?')[0]!
        if (!DOCS_FILE.test(file)) return null
        const front = FRONT_MATTER.exec(code)
        const title = front?.[1]?.match(/^title:\s*(.+)$/m)?.[1]?.trim()
        if (!title)
          throw new Error(`${file} needs a title in its front matter: ---\ntitle: UI/Button\n---`)
        const html = marked.parse(code.slice(front![0].length), { async: false })
        const order = Number(front![1]!.match(/^order:\s*(\d+)\s*$/m)?.[1] ?? NaN)
        return [
          `export const title = ${JSON.stringify(title)}`,
          ...(Number.isNaN(order) ? [] : [`export const order = ${order}`]),
          `export default ${JSON.stringify(html)}`,
        ].join('\n')
      },
    },
    {
      name: 'jig:serve',
      apply: 'serve',
      configureServer(server) {
        const file = join(server.config.root, page)
        const bare = path.slice(0, -1)

        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.originalUrl ?? req.url ?? '/', 'http://jig.invalid')
          const dest = req.headers['sec-fetch-dest']
          const wantsPage =
            (req.method === 'GET' || req.method === 'HEAD') &&
            (dest
              ? dest === 'document' || dest === 'iframe'
              : (req.headers.accept ?? '').includes('text/html'))
          if (!wantsPage) return next()
          if (url.pathname === bare) {
            res.statusCode = 302
            res.setHeader('Location', `${path}${url.search}`)
            res.end()
            return
          }
          if (url.pathname !== path) return next()
          try {
            // Embroider fills `{{content-for}}` only for index.html, by page path.
            const html = await server.transformIndexHtml(
              '/index.html',
              await readFile(file, 'utf8'),
              req.originalUrl,
            )
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html')
            res.setHeader('Cache-Control', 'no-cache')
            res.end(html)
          } catch (error) {
            next(error)
          }
        })

        const printUrls = server.printUrls.bind(server)
        server.printUrls = () => {
          printUrls()
          const address = server.httpServer?.address()
          if (address && typeof address !== 'string') {
            server.config.logger.info(`  ➜  Jig:     http://localhost:${address.port}${path}`)
          }
        }
      },
    },
    {
      name: 'jig:build',
      apply: 'build',
      enforce: 'pre',
      config(config): UserConfig | undefined {
        if (!isJigBuild()) return undefined
        return {
          // Relative asset paths: the site runs from any folder.
          base: './',
          build: {
            outDir,
            emptyOutDir: true,
            ...(config.build?.sourcemap ? {} : { sourcemap: false }),
          },
        }
      },
      configResolved(config) {
        root = config.root
      },
      load(id) {
        if (!isJigBuild() || id !== join(root, 'index.html')) return null
        return readFileSync(join(root, page), 'utf8')
      },
    },
  ]
}
