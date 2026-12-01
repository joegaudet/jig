import type { LogEntry } from '@jig-ts/core'

/** An action: it receives what the component passed, and returns the line for the log. */
export type StoryAction = (...args: never[]) => string | void

/** The callbacks of a story, and the log of their calls. */
export type StoryActionsOf<T extends Record<string, StoryAction>> = {
  [K in keyof T]: (...args: Parameters<T[K]>) => void
} & { readonly __log: LogEntry[]; readonly __descriptions: Partial<Record<keyof T, string>> }

export interface StoryActionsOptions<T> {
  /** What each action means. The docs page shows it next to the action's name. */
  descriptions?: Partial<Record<keyof T, string>>
}

let sink: ((entry: LogEntry) => void) | undefined

/** The canvas sets where log entries go: to the shell's Actions panel. */
export function setActionSink(next: ((entry: LogEntry) => void) | undefined): void {
  sink = next
}

/**
 * Callbacks to pass to the component. Each call adds a line to the Actions panel.
 *
 *     actions: createStoryActions({
 *       onSave: (name: string) => `saved ${name}`,
 *     }, { descriptions: { onSave: 'Called when the form saves.' } })
 */
export function createStoryActions<T extends Record<string, StoryAction>>(
  definitions: T,
  { descriptions = {} }: StoryActionsOptions<T> = {},
): StoryActionsOf<T> {
  const log: LogEntry[] = []
  const actions: Record<string, unknown> = {}
  for (const [name, describe] of Object.entries(definitions)) {
    actions[name] = (...args: unknown[]) => {
      const entry = {
        name,
        message: (describe as (...args: unknown[]) => string | void)(...args) || name,
        time: Date.now(),
      }
      log.push(entry)
      sink?.(entry)
    }
  }
  Object.defineProperty(actions, '__log', { value: log })
  Object.defineProperty(actions, '__descriptions', { value: descriptions })
  return actions as StoryActionsOf<T>
}
