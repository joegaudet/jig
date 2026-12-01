import { describe, expect, it, vi } from 'vitest'
import { createChannel } from '../src/index'
import type { CanvasMessage, ShellMessage } from '../src/index'

/** Two windows that deliver to each other, as a page and its iframe do. */
function pair() {
  const make = () => {
    const target = new EventTarget() as EventTarget & {
      postMessage(data: unknown, origin: string): void
      peer?: EventTarget
    }
    target.postMessage = (data: unknown) => {
      target.dispatchEvent(Object.assign(new Event('message'), { data, source: target.peer }))
    }
    return target
  }
  const shell = make()
  const canvas = make()
  shell.peer = canvas
  canvas.peer = shell
  return { shell, canvas }
}

describe('channel', () => {
  it('delivers typed messages in both directions', () => {
    const { shell, canvas } = pair()
    const toCanvas = createChannel<CanvasMessage, ShellMessage>({ self: shell, peer: () => canvas })
    const toShell = createChannel<ShellMessage, CanvasMessage>({ self: canvas, peer: () => shell })
    const atShell = vi.fn()
    const atCanvas = vi.fn()
    toCanvas.on(atShell)
    toShell.on(atCanvas)

    toShell.post({ type: 'ready' })
    toCanvas.post({ type: 'select', story: 'UI/Button', args: { label: 'Go' }, globals: {} })

    expect(atShell).toHaveBeenCalledWith({ type: 'ready' })
    expect(atCanvas).toHaveBeenCalledWith({
      type: 'select',
      story: 'UI/Button',
      args: { label: 'Go' },
      globals: {},
    })
  })

  it('ignores messages that are not from Jig, or not from the peer', () => {
    const { shell, canvas } = pair()
    const channel = createChannel<CanvasMessage, ShellMessage>({ self: shell, peer: () => canvas })
    const seen = vi.fn()
    channel.on(seen)
    shell.dispatchEvent(
      Object.assign(new Event('message'), { data: { type: 'ready' }, source: canvas }),
    )
    shell.dispatchEvent(
      Object.assign(new Event('message'), {
        data: { jig: 1, message: { type: 'ready' } },
        source: {},
      }),
    )
    expect(seen).not.toHaveBeenCalled()
  })

  it('drops a post when the peer is gone, and stops on destroy', () => {
    const { shell, canvas } = pair()
    const gone = createChannel<CanvasMessage, ShellMessage>({ self: shell, peer: () => null })
    expect(() => gone.post({ type: 'play' })).not.toThrow()

    const channel = createChannel<CanvasMessage, ShellMessage>({ self: shell, peer: () => canvas })
    const toShell = createChannel<ShellMessage, CanvasMessage>({ self: canvas, peer: () => shell })
    const seen = vi.fn()
    channel.on(seen)
    channel.destroy()
    toShell.post({ type: 'ready' })
    expect(seen).not.toHaveBeenCalled()
  })
})
