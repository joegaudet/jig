import type { ComponentLike } from '@glint/template'
import type {
  Args,
  CanvasMessage,
  ControlDefinitions,
  RegisteredStory,
  ShellMessage,
  StoryContext,
  StorySetup,
} from '@jig-ts/core'

/** What every `play` function receives. A plugin can add to it. */
export interface PlayContext extends StoryContext {
  /** Runs one named part of the play function, and shows it in the Interactions panel. */
  step<T>(label: string, work: () => T | Promise<T>): Promise<T>
}
import type { ShellController } from './shell/controller.ts'
import type { StoryRunner } from './canvas/runner.ts'

/** A tab below the canvas. */
export interface Panel {
  id: string
  /** A message key, or the title itself. */
  title: string
  component: ComponentLike<{ Args: { jig: ShellController } }>
  /** A count next to the title. */
  badge?: (jig: ShellController) => number | undefined
}

/** A tool in the bar above the canvas. */
export interface Tool {
  id: string
  component: ComponentLike<{ Args: { jig: ShellController } }>
}

/**
 * A part of Jig that adds panels, tools or canvas behavior. This is the internal registry:
 * the built-in panels use it, and it is not a stable public API yet.
 */
export interface JigPlugin {
  name: string
  panels?: Panel[]
  tools?: Tool[]
  /** Strings for the panels and tools. */
  messages?: Record<string, string>
  /** Runs once in the canvas. Returns a handler for the shell messages it knows. */
  canvas?: (runner: StoryRunner) => void | ((message: ShellMessage) => void)
  /**
   * Runs in the mocking phase of each story, before the setup functions of the app and the
   * story. It can return a function that runs when the story goes.
   */
  setup?: (story: RegisteredStory, runner: StoryRunner) => ReturnType<StorySetup>
  /** Adds to what a `play` function receives. */
  playContext?: (
    context: PlayContext,
    story: RegisteredStory,
    runner: StoryRunner,
  ) => object | Promise<object>
  /** Controls of a story that are not in its props. The plugin applies their values in `args`. */
  controls?: (story: RegisteredStory) => ControlDefinitions
  /** Runs in the canvas after a story renders, and after each change of its args. */
  args?: (args: Args, story: RegisteredStory, runner: StoryRunner) => void | Promise<void>
  /** Runs once in the shell. Returns a handler for the canvas messages it knows. */
  shell?: (jig: ShellController) => void | ((message: CanvasMessage) => void)
}
