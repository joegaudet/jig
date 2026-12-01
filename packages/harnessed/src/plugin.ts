import type { EnvConfig, ScopedHarness, ScopedHarnessConstructor } from '@harnessed-ts/core'
import { dom } from '@harnessed-ts/dom'
import { userEvent } from '@testing-library/user-event'
import { settled } from '@jig-ts/ember'
import type { JigPlugin, PlayContext as BasePlayContext } from '@jig-ts/ember'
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
  return {
    name: 'harnessed',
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
