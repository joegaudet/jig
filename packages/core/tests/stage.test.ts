import { describe, expect, it } from 'vitest'
import { waitFor } from '@switchyard-ts/core'
import { Canvas, Stage } from '../src/index'
import type { CanvasMessage, StageHooks } from '../src/index'

function start(overrides: Partial<StageHooks> = {}) {
  const calls: string[] = []
  const reports: CanvasMessage[] = []
  const hooks: StageHooks = {
    load: async name => void calls.push(`load ${name}`),
    mock: async () => void calls.push('mock'),
    render: async () => void calls.push('render'),
    play: async () => void calls.push('play'),
    hasPlay: () => false,
    report: message => reports.push(message),
    ...overrides,
  }
  const canvas = new Canvas(hooks)
  canvas.start()
  return { canvas, calls, reports }
}

const phases = (reports: CanvasMessage[]) =>
  reports.map(r =>
    r.type === 'phase' ? r.phase : r.type === 'failed' ? `failed: ${r.message}` : r.type,
  )

describe('Canvas machine', () => {
  it('waits for a story', () => {
    const { canvas, reports } = start()
    expect(canvas.matches(Stage.Waiting)).toBe(true)
    expect(reports).toEqual([])
  })

  it('loads, mocks and renders a story, and reports each phase', async () => {
    const { canvas, calls, reports } = start()
    canvas.show('UI/Button')
    await waitFor(canvas, m => m.matches(Stage.Ready))
    expect(calls).toEqual(['load UI/Button', 'mock', 'render'])
    expect(phases(reports)).toEqual(['loading', 'mocking', 'rendering', 'ready'])
    expect(reports.every(r => r.type !== 'phase' || r.story === 'UI/Button')).toBe(true)
  })

  it('runs the play function after the render, and again on replay', async () => {
    const { canvas, calls, reports } = start({ hasPlay: () => true })
    canvas.show('A')
    await waitFor(canvas, m => m.matches(Stage.Played))
    expect(calls).toEqual(['load A', 'mock', 'render', 'play'])
    expect(phases(reports).slice(-3)).toEqual(['ready', 'playing', 'played'])
    canvas.replay()
    await waitFor(canvas, m => m.matches(Stage.Playing))
    await waitFor(canvas, m => m.matches(Stage.Played))
    expect(calls.filter(c => c === 'play')).toHaveLength(2)
  })

  it('reports why a phase failed', async () => {
    const { canvas, reports } = start({
      render: async () => {
        throw new Error('no such component')
      },
    })
    canvas.show('A')
    await waitFor(canvas, m => m.matches(Stage.Failed))
    expect(phases(reports).at(-1)).toBe('failed: no such component')
  })

  it('reports a failed play function, and an error after the render', async () => {
    const { canvas, reports } = start({
      hasPlay: () => true,
      play: async () => {
        throw new Error('expected 2, saw 1')
      },
    })
    canvas.show('A')
    await waitFor(canvas, m => m.matches(Stage.Failed))
    expect(phases(reports).at(-1)).toBe('failed: expected 2, saw 1')

    const other = start()
    other.canvas.show('B')
    await waitFor(other.canvas, m => m.matches(Stage.Ready))
    other.canvas.crash('ReferenceError: x')
    expect(other.canvas.matches(Stage.Failed)).toBe(true)
    expect(phases(other.reports).at(-1)).toBe('failed: ReferenceError: x')
  })

  it('drops a story that is replaced while it loads', async () => {
    let release!: () => void
    const gate = new Promise<void>(resolve => (release = resolve))
    const { canvas, calls } = start({
      load: async name => {
        calls.push(`load ${name}`)
        if (name === 'Slow') await gate
      },
    })
    canvas.show('Slow')
    canvas.show('Fast')
    await waitFor(canvas, m => m.matches(Stage.Ready))
    release()
    await new Promise(resolve => setTimeout(resolve, 5))
    expect(canvas.story).toBe('Fast')
    expect(calls.filter(c => c === 'render')).toHaveLength(1)
    expect(canvas.matches(Stage.Ready)).toBe(true)
  })
})
