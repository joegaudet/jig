/**
 * Jig with `@harnessed-ts/mock`: a story declares the backend that it needs with the same
 * handlers that the app's harnessed tests use.
 *
 * ```ts
 * // jig/main.ts
 * startJig({ ..., plugins: [harnessed(), harnessedMocks()] })
 *
 * // user-card.story.gts
 * export const story = {
 *   name: 'App/User card',
 *   mocks: [UsersApi],
 *   scenarios: { loaded: [], missing: [http.get('/api/users/:id', () => notFound())] },
 *   play: async ({ mocks }: MockPlayContext) => {
 *     await mocks.waitFor('GET /api/users/:id')
 *   },
 * }
 * ```
 *
 * The mock intercepts `fetch` and `XMLHttpRequest` through `@mswjs/interceptors` (install it
 * with `@harnessed-ts/mock`). It patches the window of the module that runs it: on the Jig
 * page that is the canvas iframe, because only the canvas puts stories on the stage.
 */
import type { ScopedHarness } from '@harnessed-ts/core'
import { DOM_DRIVER } from '@harnessed-ts/dom'
import {
  mock,
  registerMockTransport,
  resetMocks,
  type ApiMock,
  type Mockable,
  type MockOptions,
  type MockTransport,
  type RawRequest,
} from '@harnessed-ts/dom/mock'
import { inPageTransport } from '@harnessed-ts/mock/in-page'
import { NetworkPanel } from '@jig-ts/ember'
import type { JigPlugin, StoryRunner } from '@jig-ts/ember'
import {
  mixedMockSystem,
  mockControls,
  mockKey,
  mockOptionsFor,
  mocksFor,
  OFFLINE_CONTROL,
} from './mock-controls.js'
import { storyEnv, type PlayContext } from './plugin.js'

/** What a `play` function receives when the `harnessedMocks()` plugin is on. */
export interface MockPlayContext<H extends ScopedHarness = ScopedHarness> extends PlayContext<H> {
  /** The mock of the story: override a route, wait for a request, or assert on the calls. */
  mocks: ApiMock
}

/** The runner whose story the mock serves now: it receives a report for each request. */
let serving: { runner: StoryRunner; api: ApiMock; key: string } | undefined

/** The requests that no handler answered: the blocked report is their only row. */
const unanswered = new WeakSet<RawRequest>()

/**
 * Jig's policy for a request that no handler answers: it fails at the network level, and the
 * runner reports it as blocked. The shell shows it, and a story test fails, as for the guard.
 */
const blockIn =
  (runner: StoryRunner): NonNullable<MockOptions['onUnhandled']> =>
  (raw, decide) => {
    unanswered.add(raw)
    runner.report({ type: 'blocked', method: raw.method.toUpperCase(), url: raw.url })
    decide.error()
  }

/** The in-page transport, with a report to the Network panel after each request. */
function reported(transport: MockTransport): MockTransport {
  return {
    ...transport,
    install: (env, dispatcher) =>
      transport.install(env, {
        ...dispatcher,
        dispatch: async raw => {
          const result = await dispatcher.dispatch(raw)
          const now = serving
          if (!now || unanswered.has(raw)) return result
          const url = new URL(raw.url)
          const call = [...now.api.calls()]
            .reverse()
            .find(c => c.url === url.href && c.method === raw.method.toUpperCase())
          // No handler, and it goes on: out of scope, so not a request of the mock.
          if (result.kind === 'passthrough' && call?.handler === undefined) return result
          now.runner.report({
            type: 'request',
            request: {
              method: raw.method.toUpperCase(),
              url: url.origin === location.origin ? url.pathname + url.search : url.href,
              status: call?.status ?? (result.kind === 'reply' ? result.reply.status : undefined),
              handler: call?.handler,
              time: call?.at ?? Date.now(),
            },
          })
          return result
        },
      }),
  }
}

// `@harnessed-ts/dom/mock` registered the plain in-page transport for the DOM driver.
registerMockTransport(DOM_DRIVER, reported(inPageTransport()))

/** The mocks that a harness class declares with `get mocks()`. */
const declaredBy = (harness: unknown): boolean => {
  if (typeof harness !== 'function') return false
  const declared: unknown = Reflect.get(harness.prototype as object, 'mocks', harness.prototype)
  return Array.isArray(declared) && declared.length > 0
}

/**
 * Installs the mocks of each story in the canvas before it renders, and removes them when
 * the story goes. The mocks are, in order: `startJig({ mocks })`, the `get mocks()` of the
 * story's harness (beneath, as defaults), the story's `mocks`, and its selected scenario.
 */
export function harnessedMocks(): JigPlugin {
  return {
    name: 'harnessed-mocks',
    panels: [
      {
        id: 'network',
        title: 'network.title',
        component: NetworkPanel,
        badge: jig => jig.m.requests.length || undefined,
      },
    ],
    controls: story => mockControls(story.module.story),
    async setup(story, runner) {
      const definition = story.module.story
      const other = mixedMockSystem(definition)
      if (other !== undefined) {
        throw new Error(
          `The story "${story.name}" has \`mocks\` and the \`${other}(...)\` setup. A story uses one mock system: put its ${other} handlers in \`mocks\`.`,
        )
      }
      const { args } = runner.context
      const mocks = mocksFor(definition, args, runner.mocks)
      if (mocks.length === 0 && !declaredBy(definition.harness)) return undefined

      const api = mock(
        storyEnv(runner.element ?? document.body),
        mockOptionsFor(definition, args, blockIn(runner), location.origin),
      )
      if (declaredBy(definition.harness)) await api.useFor(definition.harness as object)
      await api.use(...(mocks as Mockable[]))
      if (args[OFFLINE_CONTROL] === true) api.offline()
      serving = { runner, api, key: mockKey(definition, args) }
      return async () => {
        if (serving?.api === api) serving = undefined
        try {
          await resetMocks()
        } catch (error) {
          // The failure is in the story that goes: it must not fail the next story.
          console.warn('[jig] The mocks of the last story reported a problem:', error)
        }
      }
    },
    args(args, story, runner) {
      // A new scenario, latency or offline value: show the story again with the new mocks.
      if (serving?.runner !== runner) return
      if (mockKey(story.module.story, args) !== serving.key) runner.show(story.name, args)
    },
    playContext: (_context, _story, runner) =>
      serving?.runner === runner ? { mocks: serving.api } : {},
  }
}

export { LATENCY_CONTROL, OFFLINE_CONTROL, SCENARIO_CONTROL } from './mock-controls.js'
export * from '@harnessed-ts/dom/mock'
