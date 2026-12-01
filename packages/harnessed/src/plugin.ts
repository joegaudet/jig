import type { EnvConfig, ScopedHarness, ScopedHarnessConstructor } from '@harnessed-ts/core'
import { dom } from '@harnessed-ts/dom'
import { userEvent } from '@testing-library/user-event'
import { settled } from '@jig-ts/ember'
import type { ControlDefinitions, JigPlugin, PlayContext as BasePlayContext } from '@jig-ts/ember'
import { withSteps } from './steps.js'

/** What a `play` function receives when the `harnessed()` plugin is on. */
export interface PlayContext<H extends ScopedHarness = ScopedHarness> extends BasePlayContext {
  /** The story's `harness`, on the story's element. Each call is a step. */
  harness: H
  /** The env to construct other harnesses with: `new DialogHarness(env)`. */
  env: EnvConfig
}

/** The env of a harness in a story: real user events, and a settled Ember after each one. */
export function storyEnv(element: HTMLElement): EnvConfig {
  return dom({
    user: userEvent.setup({ document: element.ownerDocument }),
    container: element,
    afterAction: () => settled(),
  })
}

/** The name of the control that the plugin adds for a harness with `states`. */
// No dot in the name: a form reads a dot as a path into an object.
export const STATE_CONTROL = 'harnessState'

/** The option that leaves the component as it rendered. */
export const INITIAL_STATE = '(initial)'

/**
 * The states that a harness can put its component in, by name. Declare them as
 * `static states` on the harness, and Jig offers them as a control for each story that
 * names the harness:
 *
 *     static states: HarnessStates<MenuHarness> = {
 *       open: menu => menu.open(),
 *       closed: menu => menu.close(),
 *     }
 */
export type HarnessStates<H extends ScopedHarness> = Record<string, (harness: H) => Promise<void>>

type WithStates = ScopedHarnessConstructor & { states?: HarnessStates<ScopedHarness> }

const statesOf = (story: { module: { story: { harness?: unknown } } }) =>
  (story.module.story.harness as WithStates | undefined)?.states

/**
 * Gives every `play` function a harness. A story names its harness class in `harness`:
 *
 *     export const story = {
 *       name: 'UI/Counter',
 *       harness: CounterHarness,
 *       play: async ({ harness }: PlayContext<CounterHarness>) => {
 *         await harness.add()
 *       },
 *     }
 */
export function harnessed(): JigPlugin {
  /** The state that each runner's story is in, so that other arg changes do not apply it again. */
  const applied = new WeakMap<object, string>()

  return {
    name: 'harnessed',
    controls(story): ControlDefinitions {
      const states = statesOf(story)
      if (!states) return {}
      return {
        [STATE_CONTROL]: {
          type: 'select',
          label: 'Harness state',
          defaultValue: INITIAL_STATE,
          options: [INITIAL_STATE, ...Object.keys(states)],
          description: 'The harness puts the component in this state.',
        },
      }
    },
    async args(args, story, runner) {
      const states = statesOf(story)
      const wanted = String(args[STATE_CONTROL] ?? INITIAL_STATE)
      // A new render starts in the initial state.
      const key = runner.current ?? runner
      const now = applied.get(key) === `${runner.run}:${wanted}`
      if (!states || now) return
      applied.set(key, `${runner.run}:${wanted}`)
      const reach = states[wanted]
      if (!reach || !runner.element) return
      const Harness = story.module.story.harness as ScopedHarnessConstructor
      await reach(new Harness(storyEnv(runner.element)))
    },
    playContext(context, story) {
      const env = storyEnv(context.element)
      const Harness = story.module.story.harness as ScopedHarnessConstructor | undefined
      return {
        env,
        harness: Harness ? withSteps(new Harness(env), context.step) : undefined,
      }
    },
  }
}
