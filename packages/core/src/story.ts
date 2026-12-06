import type { Args, ControlDefinitions } from './controls.js'
import type { KnownA11yIssue } from './channel.js'

/** One line in the Actions panel. */
export interface LogEntry {
  /** The action's name in `createStoryActions`. */
  name: string
  /** The text the action returned. */
  message: string
  /** Milliseconds since the epoch. */
  time: number
}

/** A step of a `play` function, as the Interactions panel shows it. */
export interface PlayStep {
  id: number
  label: string
  status: 'pending' | 'passed' | 'failed'
  error?: string
}

/** Options a story sets for the tools around it. */
export interface StoryParameters {
  /** The id of a viewport in the toolbar. */
  viewport?: string
  /** The id of a background in the toolbar. */
  background?: string
  /** How the canvas places the story. */
  layout?: 'padded' | 'centered' | 'fullscreen'
  /** `disable` turns the checks off. `known` lists problems the story accepts, with the
   * reason: the Accessibility panel shows them apart and does not count them. */
  a11y?: { disable?: boolean; known?: KnownA11yIssue[] }
  snapshot?: { skip?: boolean }
  test?: { skip?: boolean }
  /** The place in its folder. Stories with an order come first, by order, and their folder
   * comes before the folders without one. */
  order?: number
  [key: string]: unknown
}

/** What a setup function and a `play` function receive. */
export interface StoryContext {
  /** The story name. */
  name: string
  /** The current args. */
  args: Args
  /** The Ember owner of the canvas app. */
  owner: object
  /** The element the story renders into. */
  element: HTMLElement
}

/** Runs before the story renders. It can return a function that runs when the story goes. */
export type StorySetup = (
  context: StoryContext,
) => void | (() => void | Promise<void>) | Promise<void | (() => void | Promise<void>)>

/**
 * The property that marks a setup function of a mock system: `msw(...)` sets it to `'msw'`,
 * and `mirage(...)` to `'mirage'`. A story uses one mock system only.
 */
export const MOCK_SYSTEM = 'jigMockSystem'

/** The reactive args object from `createStoryProps`. */
export type StoryProps<T extends ControlDefinitions = ControlDefinitions> = Record<
  keyof T,
  unknown
> & { readonly __controls: T }

/** The callbacks from `createStoryActions`. */
export type StoryActions = Record<string, unknown> & {
  readonly __log: LogEntry[]
  /** What each action means, by name, for the docs page. */
  readonly __descriptions?: Record<string, string>
}

/** The `story` export of a `*.story.gts` file. */
export interface StoryDefinition {
  /** The path in the sidebar: `UI/Overlays/Tooltip`. */
  name: string
  props?: StoryProps
  actions?: StoryActions
  /** Components that wrap the story, outermost first. Each yields the story. */
  decorators?: unknown[]
  setup?: StorySetup | StorySetup[]
  /** Runs after the story renders: the interaction test. */
  play?: (context: never) => void | Promise<void>
  /** The harness class that `play` receives as `harness`. */
  harness?: unknown
  /**
   * The backend of the story, for `harnessedMocks()` from `@jig-ts/harnessed/mock`: route
   * handlers, API harnesses, MSW handlers and HAR recordings, as `api.use()` takes them.
   */
  mocks?: readonly unknown[]
  /** Options for the mock of the story, for example `{ latency: 200 }`. */
  mockOptions?: Record<string, unknown>
  /** Named sets of mocks. `harnessedMocks()` adds a `mockScenario` control to select one. */
  scenarios?: Record<string, readonly unknown[]>
  /** Machines for the Machines panel, by name. */
  machines?: (context: StoryContext) => Record<string, unknown>
  parameters?: StoryParameters
}

/** A `*.story.gts` module. */
export interface StoryModule {
  story: StoryDefinition
  /** The component that renders the story. */
  template: unknown
  /** The file's source, added by the Vite plugin for the Source panel. */
  __jigSource?: string
  /** The file's source as highlighted HTML, from the Vite plugin. An older plugin adds none. */
  __jigSourceHtml?: string
  /** The prose of a `*.story.md` story: a component that the docs page shows with the story. */
  docs?: unknown
}

/** What the shell needs to know about a story. It crosses the channel, so it is plain data. */
export interface StoryInfo {
  name: string
  controls: ControlDefinitions
  hasPlay: boolean
  parameters: StoryParameters
}
