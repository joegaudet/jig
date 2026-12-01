// The life of one story in the canvas, as a Switchyard machine. The Ember side supplies the
// hooks that do the work; the machine keeps the order and reports each phase to the shell.
import { always, invoke, Machine, onEntry, State, transition } from '@switchyard-ts/core'
import type { CanvasMessage, StoryPhase } from './channel.js'

export class Stage extends State {
  declare private readonly brand: never
  static Waiting = Stage.of('waiting')
  static Loading = Stage.of('loading')
  static Mocking = Stage.of('mocking')
  static Rendering = Stage.of('rendering')
  static Ready = Stage.of('ready')
  static Playing = Stage.of('playing')
  static Played = Stage.of('played')
  static Failed = Stage.of('failed')
}

/** The work of each phase. A hook that throws puts the story in `Failed`. */
export interface StageHooks {
  /** Removes the story before, and finds the new one. Throws if there is none. */
  load(name: string): void | Promise<void>
  /** Runs the story's setup functions. */
  mock(): void | Promise<void>
  /** Shows the story and waits until the render is complete. */
  render(): void | Promise<void>
  /** Runs the story's play function. */
  play(): void | Promise<void>
  hasPlay(): boolean
  report(message: CanvasMessage): void
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error))

export class Canvas extends Machine<Stage> {
  /** The name of the story on the stage. */
  story: string | null = null
  error: string | null = null

  readonly #hooks: StageHooks

  constructor(hooks: StageHooks) {
    super()
    this.#hooks = hooks
  }

  get shouldPlay(): boolean {
    return this.#hooks.hasPlay()
  }

  /** Puts a story on the stage. A story that is in progress stops. */
  @transition({ from: Stage.values as Stage[], to: Stage.Loading })
  show(name: string) {
    this.story = name
    this.error = null
  }

  @transition({ from: [Stage.Ready, Stage.Played, Stage.Failed], to: Stage.Playing })
  replay() {
    this.error = null
  }

  /** An error outside the phases: an uncaught error in the story after it rendered. */
  @transition({
    from: [Stage.Loading, Stage.Mocking, Stage.Rendering, Stage.Ready, Stage.Playing, Stage.Played],
    to: Stage.Failed,
  })
  crash(reason: string) {
    this.error = reason
  }

  @invoke(Stage.Loading, { onDone: Stage.Mocking, onError: Stage.Failed })
  async load() {
    await this.#run(() => this.#hooks.load(this.story!))
  }

  @invoke(Stage.Mocking, { onDone: Stage.Rendering, onError: Stage.Failed })
  async mock() {
    await this.#run(() => this.#hooks.mock())
  }

  @invoke(Stage.Rendering, { onDone: Stage.Ready, onError: Stage.Failed })
  async render() {
    await this.#run(() => this.#hooks.render())
  }

  @always({ from: Stage.Ready, to: Stage.Playing, guard: (m: Canvas) => m.shouldPlay })
  autoplay() {}

  @invoke(Stage.Playing, { onDone: Stage.Played, onError: Stage.Failed })
  async play() {
    await this.#run(() => this.#hooks.play())
  }

  @onEntry(Stage.Loading) enteredLoading() {
    this.#phase('loading')
  }
  @onEntry(Stage.Mocking) enteredMocking() {
    this.#phase('mocking')
  }
  @onEntry(Stage.Rendering) enteredRendering() {
    this.#phase('rendering')
  }
  @onEntry(Stage.Ready) enteredReady() {
    this.#phase('ready')
  }
  @onEntry(Stage.Playing) enteredPlaying() {
    this.#phase('playing')
  }
  @onEntry(Stage.Played) enteredPlayed() {
    this.#phase('played')
  }
  @onEntry(Stage.Failed) enteredFailed() {
    this.#hooks.report({
      type: 'failed',
      story: this.story ?? '',
      message: this.error ?? 'The story failed.',
    })
  }

  #phase(phase: StoryPhase): void {
    this.#hooks.report({ type: 'phase', story: this.story!, phase })
  }

  /** Keeps the reason of a failure for the report. */
  async #run(work: () => void | Promise<void>): Promise<void> {
    const story = this.story
    try {
      await work()
    } catch (error) {
      // A story that was replaced while it worked has nothing to report.
      if (this.story === story) this.error = message(error)
      throw error
    }
  }
}
