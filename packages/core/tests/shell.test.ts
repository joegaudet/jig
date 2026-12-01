import { describe, expect, it } from 'vitest'
import { shortestPaths, useManualClock } from '@switchyard-ts/test'
import { A11yState, Link, Nav, Panels, Phase, Shell } from '../src/index'
import type { ShellMessage, StoryInfo } from '../src/index'

const stories: StoryInfo[] = [
  { name: 'App/Chat', controls: {}, hasPlay: true, parameters: {} },
  {
    name: 'UI/Button',
    controls: {
      label: { type: 'string', label: 'Label', defaultValue: 'Save' },
      count: { type: 'number', label: 'Count', defaultValue: 1, max: 5 },
    },
    hasPlay: false,
    parameters: {},
  },
  { name: 'UI/Tooltip', controls: {}, hasPlay: false, parameters: { viewport: 'phone' } },
]

function start(options: { a11y?: boolean } = {}) {
  const posted: ShellMessage[] = []
  const shell = new Shell({ stories, post: m => posted.push(m), a11y: options.a11y ?? false })
  shell.start()
  return { shell, posted }
}

function connected(options: { a11y?: boolean } = {}) {
  const result = start(options)
  result.shell.frameLoading()
  result.shell.canvasReady()
  return result
}

describe('Shell machine', () => {
  it('starts idle, empty and disconnected, with the panels open', () => {
    const { shell } = start()
    expect(shell.matches(Nav.Idle)).toBe(true)
    expect(shell.matches(Phase.Empty)).toBe(true)
    expect(shell.matches(Link.Disconnected)).toBe(true)
    expect(shell.matches(Panels.Open)).toBe(true)
    expect(shell.matches(A11yState.Idle)).toBe(true)
  })

  it('has one active state in each region, whatever the events', () => {
    const { shell } = connected()
    shell.select('UI/Button')
    shell.phase('UI/Button', 'ready')
    shell.setFilter('ui')
    shell.setArg('label', 'x')
    shell.togglePanels()
    shell.showPanel('actions')
    shell.canvasReady()
    expect(shell.snapshot().configuration).toEqual([
      'nav.filtering',
      'story.ready',
      'link.connected',
      'panels.open',
      'a11y.idle',
    ])
  })

  it('holds a selection until the canvas answers, then sends it', () => {
    const { shell, posted } = start()
    shell.select('UI/Button')
    expect(shell.selected).toBe('UI/Button')
    expect(shell.args).toEqual({ label: 'Save', count: 1 })
    expect(shell.matches(Phase.Loading)).toBe(true)
    expect(posted).toEqual([])

    shell.frameLoading()
    expect(shell.matches(Link.Handshake)).toBe(true)
    shell.canvasReady()
    expect(shell.matches(Link.Connected)).toBe(true)
    expect(posted).toEqual([
      {
        type: 'select',
        story: 'UI/Button',
        args: { label: 'Save', count: 1 },
        globals: shell.globals,
      },
    ])
  })

  it('applies args from a link, normalized', () => {
    const { shell } = connected()
    shell.select('UI/Button', { label: 'Go', count: 99, nope: true })
    expect(shell.args).toEqual({ label: 'Go', count: 5 })
  })

  it('fails on a story that does not exist', () => {
    const { shell, posted } = connected()
    shell.select('Nope')
    expect(shell.matches(Phase.Failed)).toBe(true)
    expect(shell.error).toMatch(/Nope/)
    expect(posted).toEqual([])
  })

  it('follows the phases that the canvas reports', () => {
    const { shell } = connected()
    shell.select('App/Chat')
    for (const [phase, state] of [
      ['mocking', Phase.Mocking],
      ['rendering', Phase.Rendering],
      ['ready', Phase.Ready],
      ['playing', Phase.Playing],
      ['played', Phase.Played],
    ] as const) {
      shell.phase('App/Chat', phase)
      expect(shell.matches(state), phase).toBe(true)
    }
    shell.failed('App/Chat', 'boom')
    expect(shell.matches(Phase.Failed)).toBe(true)
    expect(shell.error).toBe('boom')
  })

  it('ignores a report about a story that is not the selected one', () => {
    const { shell } = connected()
    shell.select('App/Chat')
    shell.select('UI/Button')
    shell.phase('App/Chat', 'ready')
    shell.failed('App/Chat', 'late')
    expect(shell.matches(Phase.Loading)).toBe(true)
    expect(shell.error).toBeNull()
  })

  it('sends an arg change and can reset', () => {
    const { shell, posted } = connected()
    shell.select('UI/Button')
    posted.length = 0
    shell.setArg('count', '3')
    expect(shell.args).toEqual({ label: 'Save', count: 3 })
    expect(posted).toEqual([{ type: 'args', args: { label: 'Save', count: 3 } }])
    shell.setArg('unknown', 1)
    expect(posted).toHaveLength(1)
    shell.resetArgs()
    expect(shell.args).toEqual({ label: 'Save', count: 1 })
    expect(posted.at(-1)).toEqual({ type: 'args', args: { label: 'Save', count: 1 } })
  })

  it('filters the sidebar and moves through the visible stories', () => {
    const { shell } = connected()
    expect(shell.visible).toEqual(['App/Chat', 'UI/Button', 'UI/Tooltip'])
    shell.setFilter('ui')
    expect(shell.matches(Nav.Filtering)).toBe(true)
    expect(shell.visible).toEqual(['UI/Button', 'UI/Tooltip'])
    shell.move(1)
    expect(shell.selected).toBe('UI/Button')
    shell.move(1)
    expect(shell.selected).toBe('UI/Tooltip')
    shell.move(1)
    expect(shell.selected).toBe('UI/Tooltip')
    shell.move(-1)
    expect(shell.selected).toBe('UI/Button')
    shell.setFilter('')
    expect(shell.matches(Nav.Idle)).toBe(true)
  })

  it('takes the viewport of a story parameter, and sends global changes', () => {
    const { shell, posted } = connected()
    shell.select('UI/Tooltip')
    expect(shell.globals.viewport).toBe('phone')
    posted.length = 0
    shell.setGlobal('theme', 'dark')
    expect(posted).toEqual([{ type: 'globals', globals: { ...shell.globals, theme: 'dark' } }])
  })

  it('collects the actions log and play steps, and clears them on a new story', () => {
    const { shell } = connected()
    shell.select('App/Chat')
    shell.logged({ name: 'onClick', message: 'clicked', time: 1 })
    shell.step({ id: 1, label: 'Chat.send("hi")', status: 'pending' })
    shell.step({ id: 1, label: 'Chat.send("hi")', status: 'passed' })
    expect(shell.log).toHaveLength(1)
    expect(shell.steps).toEqual([{ id: 1, label: 'Chat.send("hi")', status: 'passed' }])
    shell.clearLog()
    expect(shell.log).toEqual([])
    shell.select('UI/Button')
    expect(shell.steps).toEqual([])
  })

  it('runs the play function again on request', () => {
    const { shell, posted } = connected()
    shell.select('App/Chat')
    shell.phase('App/Chat', 'ready')
    shell.phase('App/Chat', 'playing')
    shell.phase('App/Chat', 'played')
    shell.step({ id: 1, label: 'x', status: 'passed' })
    posted.length = 0
    shell.replay()
    expect(posted).toEqual([{ type: 'play' }])
    expect(shell.steps).toEqual([])
  })

  it('opens, collapses and switches panels', () => {
    const { shell } = start()
    shell.togglePanels()
    expect(shell.matches(Panels.Collapsed)).toBe(true)
    shell.showPanel('actions')
    expect(shell.matches(Panels.Open)).toBe(true)
    expect(shell.panel).toBe('actions')
  })

  it('checks accessibility when a story is ready, and again after an arg change', () => {
    const clock = useManualClock(Shell)
    const { shell, posted } = connected({ a11y: true })
    shell.select('UI/Button')
    shell.phase('UI/Button', 'ready')
    expect(shell.matches(A11yState.Running)).toBe(true)
    expect(posted.at(-1)).toEqual({ type: 'a11y' })
    shell.a11yDone([
      { id: 'label', impact: 'serious', help: 'h', helpUrl: 'u', targets: ['button'] },
    ])
    expect(shell.matches(A11yState.Done)).toBe(true)
    expect(shell.violations).toHaveLength(1)

    shell.setArg('label', 'A')
    shell.setArg('label', 'AB')
    expect(shell.matches(A11yState.Scheduled)).toBe(true)
    posted.length = 0
    clock.advance(400)
    expect(shell.matches(A11yState.Running)).toBe(true)
    expect(posted).toEqual([{ type: 'a11y' }])
    shell.a11yFailed('axe broke')
    expect(shell.matches(A11yState.Failed)).toBe(true)
  })

  it('gives up on a canvas that does not answer', () => {
    const clock = useManualClock(Shell)
    const { shell } = start()
    shell.frameLoading()
    clock.advance(15_000)
    expect(shell.matches(Link.Disconnected)).toBe(true)
    expect(shell.linkError).toMatch(/did not answer/)
  })

  it('lists the requests of the story, and a blocked request as a blocked row', () => {
    const { shell } = connected()
    shell.select('UI/Button')
    const request = {
      method: 'GET',
      url: '/api/users/1',
      status: 200,
      handler: 'GET /api/users/:id',
      time: 1,
    }
    shell.requested(request)
    shell.blockedRequest('GET', 'http://localhost/api/other')
    expect(shell.requests).toEqual([
      request,
      { method: 'GET', url: 'http://localhost/api/other', blocked: true, time: expect.any(Number) },
    ])
    expect(shell.blocked).toEqual([{ method: 'GET', url: 'http://localhost/api/other' }])
  })

  it('starts a new run when the canvas loads the story again by itself', () => {
    const { shell } = connected()
    shell.select('App/Chat')
    shell.phase('App/Chat', 'ready')
    shell.phase('App/Chat', 'playing')
    shell.step({ id: 1, label: 'one', status: 'passed' })
    shell.requested({ method: 'GET', url: '/api/a', time: 1 })
    shell.phase('App/Chat', 'played')
    // A scenario control changed: the canvas shows the story again.
    shell.phase('App/Chat', 'loading')
    expect(shell.matches(Phase.Loading)).toBe(true)
    expect(shell.steps).toEqual([])
    expect(shell.requests).toEqual([])
    shell.phase('App/Chat', 'mocking')
    expect(shell.matches(Phase.Mocking)).toBe(true)
  })

  it('can reach every phase of a story from a fresh shell (model paths)', () => {
    const paths = shortestPaths(
      () => {
        const { shell } = start()
        return shell
      },
      {
        events: [
          { type: 'frameLoading' },
          { type: 'canvasReady' },
          { type: 'open', args: ['App/Chat', {}] },
          { type: 'missing', args: ['Nope'] },
          'mocking',
          'rendering',
          'ready',
          'playing',
          'played',
        ],
        maxDepth: 8,
      },
    )
    const reached = new Set(paths.flatMap(path => path.state))
    for (const phase of Phase.values as Phase[]) {
      expect(
        [...reached].some(s => s.endsWith(String(phase.value))),
        String(phase.value),
      ).toBe(true)
    }
  })
})
