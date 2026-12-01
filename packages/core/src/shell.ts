// The state of the Jig shell, as one Switchyard machine with parallel regions. It has no
// Ember and no DOM: it receives events, and sends messages to the canvas through `post`.
import { after, always, Machine, region, State, transition } from '@switchyard-ts/core'
import type {
  A11yViolation,
  Globals,
  MachineView,
  NetworkRequest,
  ShellMessage,
  StoryPhase,
} from './channel.js'
import { defaultArgs, normalizeArg, type Args } from './controls.js'
import { leaves, storyTree } from './registry.js'
import type { LogEntry, PlayStep, StoryInfo } from './story.js'

/** The sidebar. */
export class Nav extends State {
  declare private readonly brand: never
  static Idle = Nav.of('idle')
  static Filtering = Nav.of('filtering')
}

/** The selected story, as the canvas reports it. */
export class Phase extends State {
  declare private readonly brand: never
  static Empty = Phase.of('empty')
  static Loading = Phase.of('loading')
  static Mocking = Phase.of('mocking')
  static Rendering = Phase.of('rendering')
  static Ready = Phase.of('ready')
  static Playing = Phase.of('playing')
  static Played = Phase.of('played')
  static Failed = Phase.of('failed')
}

/** The link to the canvas iframe. */
export class Link extends State {
  declare private readonly brand: never
  static Disconnected = Link.of('disconnected')
  static Handshake = Link.of('handshake')
  static Connected = Link.of('connected')
}

/** The panels below the canvas. */
export class Panels extends State {
  declare private readonly brand: never
  static Open = Panels.of('open')
  static Collapsed = Panels.of('collapsed')
}

/** The accessibility check of the current story. */
export class A11yState extends State {
  declare private readonly brand: never
  static Idle = A11yState.of('idle')
  static Scheduled = A11yState.of('scheduled')
  static Running = A11yState.of('running')
  static Done = A11yState.of('done')
  static Failed = A11yState.of('a11yFailed')
}

export interface ShellOptions {
  stories: StoryInfo[]
  /** Sends a message to the canvas. The machine calls it only while the link is connected. */
  post: (message: ShellMessage) => void
  /** Check accessibility when a story is ready. */
  a11y?: boolean
  /** Toolbar values at the start, for example from the last visit. */
  globals?: Globals
  /** The panel that is open at the start. */
  panel?: string
}

const ACTIVE = [
  Phase.Loading,
  Phase.Mocking,
  Phase.Rendering,
  Phase.Ready,
  Phase.Playing,
  Phase.Played,
]

/**
 * An event that only changes context. It names a region and its states: a transition with no
 * source at all makes Switchyard 0.5 enter the first state of other regions a second time.
 */
const CONTEXT = { in: 'nav', from: Nav.values as Nav[] }

type Regions = { nav: Nav; story: Phase; link: Link; panels: Panels; a11y: A11yState }

export class Shell extends Machine<Regions> {
  @region(Nav) accessor nav!: Nav
  @region(Phase) accessor story!: Phase
  @region(Link) accessor link!: Link
  @region(Panels) accessor panels!: Panels
  @region(A11yState) accessor a11y!: A11yState

  readonly stories: StoryInfo[]
  filter = ''
  /** The name of the selected story. */
  selected: string | null = null
  args: Args = {}
  globals: Globals
  /** The id of the open panel. */
  panel: string
  log: LogEntry[] = []
  steps: PlayStep[] = []
  /** Why the story failed. */
  error: string | null = null
  /** Why there is no canvas. */
  linkError: string | null = null
  violations: A11yViolation[] = []
  a11yError: string | null = null
  machines: MachineView[] = []
  /** Requests that the network guard stopped in the current story. */
  blocked: { method: string; url: string }[] = []
  /** The requests of the current story, for the Network panel. */
  requests: NetworkRequest[] = []

  readonly #post: (message: ShellMessage) => void
  readonly #a11y: boolean
  readonly #baseGlobals: Globals

  constructor({ stories, post, a11y = true, globals = {}, panel = 'controls' }: ShellOptions) {
    super()
    this.stories = stories
    this.#post = post
    this.#a11y = a11y
    this.#baseGlobals = globals
    this.globals = { ...globals }
    this.panel = panel
  }

  // ---- Reads -------------------------------------------------------------------------------

  /** The selected story's data. */
  get current(): StoryInfo | undefined {
    return this.stories.find(story => story.name === this.selected)
  }

  /** Story names in sidebar order, as the filter leaves them. */
  get visible(): string[] {
    return leaves(
      storyTree(
        this.stories.map(story => story.name),
        this.filter,
      ),
    )
  }

  get hasFilter(): boolean {
    return this.filter.trim() !== ''
  }

  get a11yEnabled(): boolean {
    return this.#a11y && this.current?.parameters.a11y?.disable !== true
  }

  // ---- Plain entry points: they select the event to send -------------------------------------

  /** Selects a story, with args from a link if there are any. */
  select(name: string, args: Args = {}): void {
    if (this.stories.some(story => story.name === name)) this.open(name, args)
    else this.missing(name)
  }

  /** Selects the story `step` places after the selected one in the sidebar. */
  move(step: 1 | -1): void {
    const names = this.visible
    const at = this.selected === null ? -1 : names.indexOf(this.selected)
    const next =
      at === -1
        ? names[step > 0 ? 0 : names.length - 1]
        : names[Math.min(Math.max(at + step, 0), names.length - 1)]
    if (next !== undefined && next !== this.selected) this.open(next, {})
  }

  /** A phase report from the canvas. A report about another story is too late, and is dropped. */
  phase(story: string, phase: StoryPhase): void {
    if (story === this.selected) this[phase]()
  }

  /** A failure report from the canvas. */
  failed(story: string, message: string): void {
    if (story === this.selected) this.fail(message)
  }

  // ---- nav ---------------------------------------------------------------------------------

  @transition(CONTEXT)
  setFilter(text: string) {
    this.filter = text
  }

  @always({ in: 'nav', from: Nav.Idle, to: Nav.Filtering, guard: (m: Shell) => m.hasFilter })
  startedFilter() {}

  @always({ in: 'nav', from: Nav.Filtering, to: Nav.Idle, guard: (m: Shell) => !m.hasFilter })
  clearedFilter() {}

  // ---- story -------------------------------------------------------------------------------

  @transition({ in: 'story', from: Phase.values as Phase[], to: Phase.Loading })
  open(name: string, given: Args) {
    const story = this.stories.find(s => s.name === name)!
    this.selected = name
    this.args = Object.fromEntries(
      Object.entries(story.controls).map(([key, control]) => [
        key,
        key in given ? normalizeArg(control, given[key]) : control.defaultValue,
      ]),
    )
    this.globals = { ...this.globals, ...this.#storyGlobals(story) }
    this.#clearRun()
    this.log = []
    this.resetA11y()
    this.#sync()
  }

  @transition({ in: 'story', from: Phase.values as Phase[], to: Phase.Failed })
  missing(name: string) {
    this.selected = name
    this.args = {}
    this.#clearRun()
    this.error = `There is no story named "${name}".`
  }

  /** The canvas loads the story: after a selection, or again by itself (a scenario change). */
  @transition({ in: 'story', from: Phase.values as Phase[], to: Phase.Loading })
  loading() {
    this.#clearRun()
  }

  @transition({ in: 'story', from: [Phase.Loading], to: Phase.Mocking })
  mocking() {}

  @transition({ in: 'story', from: [Phase.Loading, Phase.Mocking], to: Phase.Rendering })
  rendering() {}

  @transition({
    in: 'story',
    from: [Phase.Loading, Phase.Mocking, Phase.Rendering],
    to: Phase.Ready,
  })
  ready() {
    if (this.a11yEnabled) this.runA11y()
  }

  @transition({ in: 'story', from: [Phase.Ready, Phase.Played, Phase.Failed], to: Phase.Playing })
  playing() {}

  @transition({ in: 'story', from: Phase.Playing, to: Phase.Played })
  played() {
    // The play function changed the story: check it again.
    this.#recheck()
  }

  @transition({ in: 'story', from: ACTIVE, to: Phase.Failed })
  fail(message: string) {
    this.error = message
  }

  /** Runs the play function again. */
  @transition({ in: 'story', from: [Phase.Played, Phase.Failed, Phase.Ready] })
  replay() {
    this.steps = []
    this.error = null
    this.#send({ type: 'play' })
  }

  // ---- args, globals, log ------------------------------------------------------------------

  @transition(CONTEXT)
  setArg(name: string, raw: unknown) {
    const control = this.current?.controls[name]
    if (!control) return
    this.args = { ...this.args, [name]: normalizeArg(control, raw) }
    this.#send({ type: 'args', args: this.args })
    this.#recheck()
  }

  @transition(CONTEXT)
  resetArgs() {
    this.args = defaultArgs(this.current?.controls ?? {})
    this.#send({ type: 'args', args: this.args })
    this.#recheck()
  }

  @transition(CONTEXT)
  setGlobal(key: string, value: unknown) {
    this.globals = { ...this.globals, [key]: value }
    this.#send({ type: 'globals', globals: this.globals })
    this.#recheck()
  }

  @transition(CONTEXT)
  logged(entry: LogEntry) {
    this.log = [...this.log, entry]
  }

  @transition(CONTEXT)
  clearLog() {
    this.log = []
  }

  /** A new step, or a new status of a step that is in the list. */
  @transition(CONTEXT)
  step(step: PlayStep) {
    const at = this.steps.findIndex(s => s.id === step.id)
    this.steps =
      at === -1 ? [...this.steps, step] : this.steps.map(s => (s.id === step.id ? step : s))
  }

  @transition(CONTEXT)
  blockedRequest(method: string, url: string) {
    this.blocked = [...this.blocked, { method, url }]
    this.requests = [...this.requests, { method, url, blocked: true, time: Date.now() }]
  }

  @transition(CONTEXT)
  requested(request: NetworkRequest) {
    this.requests = [...this.requests, request]
  }

  @transition(CONTEXT)
  machinesChanged(machines: MachineView[]) {
    this.machines = machines
  }

  /** Sends an event to a machine that the story registered. */
  @transition(CONTEXT)
  sendToMachine(machine: string, event: string) {
    this.#send({ type: 'machine:send', machine, event })
  }

  /** Shows where an accessibility problem is, or removes the mark with null. */
  @transition(CONTEXT)
  highlight(selector: string | null) {
    this.#send({ type: 'highlight', selector })
  }

  // ---- link --------------------------------------------------------------------------------

  /** The iframe starts to load. */
  @transition({ in: 'link', from: Link.values as Link[], to: Link.Handshake })
  frameLoading() {
    this.linkError = null
  }

  /** The canvas says that it listens. It gets the full selection. */
  @transition({ in: 'link', from: Link.values as Link[], to: Link.Connected })
  canvasReady() {
    this.linkError = null
    this.resync()
  }

  @transition(CONTEXT)
  resync() {
    this.#sync()
  }

  @after(10_000, { in: 'link', from: Link.Handshake, to: Link.Disconnected })
  handshakeTimeout() {
    this.linkError = 'The canvas did not answer in 10 seconds. Look at the browser console.'
  }

  // ---- panels ------------------------------------------------------------------------------

  @transition({ in: 'panels', from: Panels.Open, to: Panels.Collapsed })
  @transition({ in: 'panels', from: Panels.Collapsed, to: Panels.Open })
  togglePanels() {}

  @transition({ in: 'panels', from: Panels.values as Panels[], to: Panels.Open })
  showPanel(id: string) {
    this.panel = id
  }

  // ---- a11y --------------------------------------------------------------------------------

  @transition({
    in: 'a11y',
    from: [A11yState.Idle, A11yState.Done, A11yState.Failed, A11yState.Scheduled],
    to: A11yState.Running,
    guard: (m: Shell) => m.a11yEnabled,
  })
  runA11y() {
    this.#send({ type: 'a11y' })
  }

  /** A change that can alter the result: check again after a pause. */
  @transition({
    in: 'a11y',
    from: [A11yState.Done, A11yState.Failed, A11yState.Scheduled, A11yState.Running],
    to: A11yState.Scheduled,
    guard: (m: Shell) => m.a11yEnabled,
  })
  scheduleA11y() {}

  @after(300, { in: 'a11y', from: A11yState.Scheduled, to: A11yState.Running })
  a11yPauseOver() {
    this.#send({ type: 'a11y' })
  }

  @transition({ in: 'a11y', from: A11yState.Running, to: A11yState.Done })
  a11yDone(violations: A11yViolation[]) {
    this.violations = violations
    this.a11yError = null
  }

  @transition({ in: 'a11y', from: A11yState.Running, to: A11yState.Failed })
  a11yFailed(message: string) {
    this.a11yError = message
  }

  @transition({ in: 'a11y', from: A11yState.values as A11yState[], to: A11yState.Idle })
  resetA11y() {
    this.violations = []
    this.a11yError = null
  }

  // ---- private -----------------------------------------------------------------------------

  /** After a change that can alter the accessibility result. */
  #recheck(): void {
    if (this.a11yEnabled && !this.matches(A11yState.Idle)) this.scheduleA11y()
  }

  #storyGlobals(story: StoryInfo): Globals {
    const { viewport, background } = story.parameters
    return {
      viewport: viewport ?? this.#baseGlobals.viewport ?? '',
      ...(background === undefined ? {} : { background }),
    }
  }

  #clearRun(): void {
    this.steps = []
    this.error = null
    this.machines = []
    this.blocked = []
    this.requests = []
  }

  /** The canvas gets the whole selection: it can be a fresh page. */
  #sync(): void {
    if (this.selected === null || !this.current) return
    this.#send({ type: 'select', story: this.selected, args: this.args, globals: this.globals })
  }

  #send(message: ShellMessage): void {
    if (this.matches(Link.Connected)) this.#post(message)
  }
}
