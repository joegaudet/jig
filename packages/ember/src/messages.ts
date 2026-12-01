/** Every string of the shell. Pass `messages` to `startJig` to translate or change them. */
export const defaultMessages = {
  'app.title': 'Jig',
  'sidebar.label': 'Stories',
  'sidebar.filter': 'Filter stories',
  'sidebar.empty': 'No stories match “{filter}”.',
  'sidebar.none': 'There are no stories. Add a *.story.gts file.',
  'canvas.title': 'Story canvas',
  'canvas.welcome.title': 'Select a story',
  'canvas.welcome.text': 'Use the sidebar, or the up and down arrow keys.',
  'canvas.error': 'The story failed',
  'canvas.blocked': 'Requests that Jig blocked',
  'phase.empty': 'No story',
  'phase.loading': 'Loading',
  'phase.mocking': 'Setup',
  'phase.rendering': 'Rendering',
  'phase.ready': 'Ready',
  'phase.playing': 'Playing',
  'phase.played': 'Played',
  'phase.failed': 'Failed',
  'panels.label': 'Panels',
  'panels.collapse': 'Hide the panels',
  'panels.expand': 'Show the panels',
  'panels.resize': 'Resize the panels',
  'toolbar.label': 'Canvas tools',
  'controls.title': 'Controls',
  'controls.none': 'This story has no controls.',
  'controls.reset': 'Reset',
  'controls.name': 'Name',
  'controls.control': 'Control',
  'actions.title': 'Actions',
  'actions.none': 'No actions yet. Use the component.',
  'actions.clear': 'Clear',
  'interactions.title': 'Interactions',
  'interactions.none': 'This story has no play function, or it has no steps yet.',
  'interactions.replay': 'Run again',
  'interactions.pending': 'In progress',
  'interactions.passed': 'Passed',
  'interactions.failed': 'Failed',
  'a11y.title': 'Accessibility',
  'a11y.off': 'This story turns the check off.',
  'a11y.idle': 'The check runs when the story is ready.',
  'a11y.running': 'Checking…',
  'a11y.failed': 'The check failed:',
  'a11y.none':
    'No problems found. A check finds some problems only: test with a screen reader too.',
  'a11y.known': 'Known exceptions: the story accepts these, for the reason shown.',
  'machines.title': 'Machines',
  'machines.none': 'This story names no machines. Add `machines: () => ({ name: machine })` to it.',
  'machines.active': 'Active:',
  'machines.events': 'Events that the machine handles now',
  'machines.noEvents': 'No event applies now.',
  'network.title': 'Network',
  'network.none': 'No requests yet.',
  'network.method': 'Method',
  'network.path': 'Path',
  'network.status': 'Status',
  'network.handler': 'Handler',
  'network.time': 'Time',
  'network.blocked': 'Blocked',
  'network.failed': 'Failed',
  'source.title': 'Source',
  'source.none': 'There is no source for this story.',
} as const

export type MessageKey = keyof typeof defaultMessages
export type Messages = Partial<Record<MessageKey, string>> & Record<string, string>

/** A lookup with `{name}` values. An unknown key shows as the key. */
export function translator(overrides: Messages = {}) {
  const all: Record<string, string> = { ...defaultMessages, ...overrides }
  return (key: string, values: Record<string, unknown> = {}): string =>
    (all[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''))
}
