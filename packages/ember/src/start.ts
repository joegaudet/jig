import type Application from '@ember/application'
import { buildRegistry } from '@jig-ts/core'
import type { Background, StoryModule, StorySetup, Viewport } from '@jig-ts/core'
import { withDocs } from './docs.gts'
import type { Messages } from './messages.ts'
import type { JigPlugin } from './plugin.ts'
import { addFavicon } from './favicon.ts'

export interface JigOptions {
  /** The host app's Application class: `import App from 'my-app/app'`. */
  App: typeof Application
  /** The host app's `config/environment`. */
  config: { modulePrefix: string; APP: Record<string, unknown> }
  /** `import compatModules from '@embroider/virtual/compat-modules'`. */
  modules: Record<string, unknown>
  /** `import.meta.glob('./**\/*.story.{gts,md}', { eager: true })`. */
  stories: Record<string, unknown>
  /** `import.meta.glob('../app/**\/*.docs.md', { eager: true })`: prose for the docs pages. */
  docs?: Record<string, unknown>
  /** A docs page for every folder with stories (the default), or only for folders with a docs file. */
  autodocs?: boolean
  /** The story to open when the URL names none, for example the first guide page. */
  start?: string
  /** The name in the sidebar header. */
  title?: string
  /** What a story must not reach: API origins, or patterns for same-origin paths. */
  block?: (string | RegExp)[]
  /** Route-level modules of the app that the canvas keeps, for example its application controller. */
  keep?: RegExp[]
  /** The app's route map, so that links in stories render: `function () { this.route('about') }`. */
  routes?: (this: { route(name: string, ...rest: unknown[]): void }) => void
  /** Setup functions that run before each story. */
  setup?: StorySetup[]
  /**
   * Mocks for every story, for `harnessedMocks()` from `@jig-ts/harnessed/mock`. The mocks of
   * a story come after them, so they win.
   */
  mocks?: readonly unknown[]
  /** Components that wrap every story, outermost first. Each yields the story. */
  decorators?: unknown[]
  /** Translations or other text for the shell. */
  messages?: Messages
  plugins?: JigPlugin[]
  /** The canvas sizes in the toolbar. */
  viewports?: Viewport[]
  /** The canvas backgrounds in the toolbar. */
  backgrounds?: Background[]
  /** The app's themes. The canvas sets the selected one as `data-theme` on `<html>`. */
  themes?: string[]
  /** The page that the shell loads as the canvas. The default is this page with `?jig-canvas`. */
  canvasUrl?: string
}

/** The query that makes the page a canvas. */
export const CANVAS_QUERY = 'jig-canvas'

/**
 * Starts Jig on the stories page. The page is the shell; the shell loads the same page in an
 * iframe with `?jig-canvas`, and that copy is the canvas.
 */
export async function startJig(options: JigOptions): Promise<void> {
  const stories = withDocs(options.stories, options.docs, { autodocs: options.autodocs ?? true })
  const registry = buildRegistry(stories as Record<string, StoryModule>)
  addFavicon()
  if (new URLSearchParams(window.location.search).has(CANVAS_QUERY)) {
    const { startCanvas } = await import('./canvas/app.gts')
    startCanvas(options, registry)
  } else {
    const { startShell } = await import('./shell/start.gts')
    await startShell(options, registry)
  }
}
