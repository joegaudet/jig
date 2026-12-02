// The parts of `harnessedMocks()` that need no Ember and no network: its controls, and the
// mocks and options of one story.
import { MOCK_SYSTEM } from '@jig-ts/core'
import type { Args, ControlDefinitions, StoryDefinition } from '@jig-ts/core'

/** The name of the control that selects a scenario. No dot: a form reads a dot as a path. */
export const SCENARIO_CONTROL = 'mockScenario'
/** The name of the control that adds milliseconds before each mocked reply. */
export const LATENCY_CONTROL = 'mockLatency'
/** The name of the control that makes every request in scope fail at the network level. */
export const OFFLINE_CONTROL = 'mockOffline'

type MockedStory = Pick<StoryDefinition, 'mocks' | 'mockOptions' | 'scenarios' | 'setup'>

const hasMocks = (story: MockedStory) =>
  Boolean(story.mocks?.length) || Object.keys(story.scenarios ?? {}).length > 0

const scenarioOf = (story: MockedStory, args: Args): string | undefined => {
  const names = Object.keys(story.scenarios ?? {})
  const wanted = String(args[SCENARIO_CONTROL])
  return names.includes(wanted) ? wanted : names[0]
}

/** The controls for a story with mocks: a scenario select (if it has scenarios), latency and offline. */
export function mockControls(story: MockedStory): ControlDefinitions {
  if (!hasMocks(story)) return {}
  const scenarios = Object.keys(story.scenarios ?? {})
  const latency = story.mockOptions?.['latency']
  return {
    ...(scenarios.length
      ? {
          [SCENARIO_CONTROL]: {
            type: 'select',
            label: 'Mock scenario',
            defaultValue: scenarios[0]!,
            options: scenarios,
            description: 'The set of mocks that answers the requests of the story.',
          },
        }
      : {}),
    [LATENCY_CONTROL]: {
      type: 'number',
      label: 'Mock latency (ms)',
      defaultValue: typeof latency === 'number' ? latency : 0,
      min: 0,
      step: 50,
      description: 'Milliseconds before each mocked reply.',
    },
    [OFFLINE_CONTROL]: {
      type: 'boolean',
      label: 'Offline',
      defaultValue: false,
      description: 'Every request fails at the network level.',
    },
  }
}

/** What the mock installs, in order: the global mocks, the story mocks, then the scenario. */
export function mocksFor(story: MockedStory, args: Args, global: readonly unknown[]): unknown[] {
  const scenario = scenarioOf(story, args)
  return [
    ...global,
    ...(story.mocks ?? []),
    ...(scenario === undefined ? [] : story.scenarios![scenario]!),
  ]
}

/** The options of the mock: `onUnhandled`, the options of the story, then the latency control. */
export function mockOptionsFor(
  story: MockedStory,
  args: Args,
  onUnhandled?: unknown,
  origin?: string,
): Record<string, unknown> {
  const latency = args[LATENCY_CONTROL]
  return {
    ...(onUnhandled === undefined ? {} : { onUnhandled }),
    // The app's own requests only: a font or a CDN script is not the mock's to answer.
    ...(origin === undefined ? {} : { scope: `${origin}/**` }),
    ...story.mockOptions,
    ...(typeof latency === 'number' ? { latency } : {}),
  }
}

/** The name of another mock system (`msw`, `mirage`) in a story that also has mocks. */
export function mixedMockSystem(story: MockedStory): string | undefined {
  if (!hasMocks(story)) return undefined
  const setups = story.setup === undefined ? [] : [story.setup].flat()
  const tagged = setups.find(setup => MOCK_SYSTEM in setup) as Record<string, unknown> | undefined
  return tagged === undefined ? undefined : String(tagged[MOCK_SYSTEM])
}

/** The values that decide the installed mocks. A change of them installs the mocks again. */
export function mockKey(story: MockedStory, args: Args): string {
  return JSON.stringify([
    scenarioOf(story, args),
    mockOptionsFor(story, args)['latency'] ?? 0,
    args[OFFLINE_CONTROL] === true,
  ])
}
