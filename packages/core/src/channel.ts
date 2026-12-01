import type { Args } from './controls.js'
import type { LogEntry, PlayStep } from './story.js'

/** Toolbar values that apply to every story. */
export interface Globals {
  /** A viewport id, or '' for the full canvas. */
  viewport?: string
  theme?: string
  background?: string
  grid?: boolean
  [key: string]: unknown
}

/** One accessibility problem, from axe-core. */
export interface A11yViolation {
  id: string
  impact: string
  help: string
  helpUrl: string
  /** CSS selectors of the elements with the problem. */
  targets: string[]
  /** The reason, when the story lists these targets as a known exception (`a11y.known`). */
  known?: string
}

/** A problem that a story accepts: axe's `rule` on the elements of `selector`, and why. */
export interface KnownA11yIssue {
  rule: string
  selector: string
  reason: string
}

/** A machine that a story registered, as the Machines panel shows it. */
export interface MachineView {
  name: string
  /** The active states, as `Machine#snapshot().configuration`. */
  configuration: string[]
  /** The events that the machine handles now. */
  events: string[]
  /** The statechart as SVG: each state is a `<g data-state="<id>">`. */
  svg: string
}

/** One request of a story, as the Network panel shows it. */
export interface NetworkRequest {
  method: string
  url: string
  /** The status of the reply. There is none for a blocked or failed request. */
  status?: number
  /** The name of the mock handler that answered. */
  handler?: string
  /** True when the network guard stopped the request: no mock answered it. */
  blocked?: boolean
  /** Milliseconds since the epoch. */
  time: number
}

/** The phases of a story in the canvas, in order. */
export type StoryPhase = 'loading' | 'mocking' | 'rendering' | 'ready' | 'playing' | 'played'

/** Shell to canvas. */
export type ShellMessage =
  | { type: 'select'; story: string; args: Args; globals: Globals }
  | { type: 'args'; args: Args }
  | { type: 'globals'; globals: Globals }
  | { type: 'play' }
  | { type: 'a11y' }
  | { type: 'highlight'; selector: string | null }
  | { type: 'machine:send'; machine: string; event: string }

/** Canvas to shell. */
export type CanvasMessage =
  | { type: 'ready' }
  | { type: 'phase'; story: string; phase: StoryPhase }
  | { type: 'failed'; story: string; message: string }
  | { type: 'action'; entry: LogEntry }
  | { type: 'step'; step: PlayStep }
  | { type: 'a11y:done'; violations: A11yViolation[] }
  | { type: 'a11y:failed'; message: string }
  | { type: 'machines'; machines: MachineView[] }
  | { type: 'blocked'; method: string; url: string }
  | { type: 'request'; request: NetworkRequest }

/** The part of `Window` that a channel uses. */
export interface ChannelWindow {
  postMessage(data: unknown, targetOrigin: string): void
  addEventListener(type: 'message', listener: (event: Event) => void): void
  removeEventListener(type: 'message', listener: (event: Event) => void): void
}

export interface Channel<In, Out> {
  post(message: Out): void
  /** Returns a function that removes the listener. */
  on(listener: (message: In) => void): () => void
  destroy(): void
}

interface Envelope {
  jig: 1
  message: unknown
}

const isEnvelope = (data: unknown): data is Envelope =>
  typeof data === 'object' && data !== null && (data as Envelope).jig === 1

/**
 * A typed link between the shell page and the canvas iframe. `self` receives; `peer` returns
 * the other window, or null when there is none (the iframe is not in the page yet).
 */
export function createChannel<In, Out>({
  self,
  peer,
  origin = '*',
}: {
  self: ChannelWindow
  peer: () => unknown
  /** The target origin of posts. Both sides are one page, so the default is safe. */
  origin?: string
}): Channel<In, Out> {
  const listeners = new Set<(message: In) => void>()
  const receive = (event: Event) => {
    const { data, source } = event as MessageEvent
    if (!isEnvelope(data) || source !== peer()) return
    for (const listener of listeners) listener(data.message as In)
  }
  self.addEventListener('message', receive)
  return {
    post(message) {
      const target = peer() as ChannelWindow | null
      target?.postMessage({ jig: 1, message } satisfies Envelope, origin)
    },
    on(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    destroy() {
      listeners.clear()
      self.removeEventListener('message', receive)
    },
  }
}
