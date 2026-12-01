// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { installNetworkGuard } from '../src/index'

let restore: (() => void) | undefined
afterEach(() => restore?.())

describe('network guard', () => {
  it('answers a blocked fetch with a 404 that names the request, and reports it', async () => {
    const native = vi.fn(async () => new Response('real'))
    globalThis.fetch = native as never
    const onBlocked = vi.fn()
    restore = installNetworkGuard({ block: ['https://api.example.com', /^\/api\//], onBlocked })

    const response = await fetch('https://api.example.com/users', { method: 'post' })
    expect(response.status).toBe(404)
    expect((await response.json()).detail).toMatch(/POST https:\/\/api\.example\.com\/users/)
    expect(onBlocked).toHaveBeenCalledWith('POST', 'https://api.example.com/users')
    expect((await fetch('/api/things')).status).toBe(404)
    expect(native).not.toHaveBeenCalled()
  })

  it('lets other requests through, and restores the natives', async () => {
    const native = vi.fn(async () => new Response('real'))
    globalThis.fetch = native as never
    const NativeXHR = window.XMLHttpRequest
    restore = installNetworkGuard({ block: ['https://api.example.com'] })
    expect(await (await fetch('/assets/app.css')).text()).toBe('real')
    expect(window.XMLHttpRequest).not.toBe(NativeXHR)
    restore()
    restore = undefined
    expect(globalThis.fetch).toBe(native)
    expect(window.XMLHttpRequest).toBe(NativeXHR)
  })

  it('fails a blocked XMLHttpRequest as a network error', async () => {
    const onBlocked = vi.fn()
    restore = installNetworkGuard({ block: [/\/api\//], onBlocked })
    const xhr = new XMLHttpRequest()
    const failed = new Promise(resolve => xhr.addEventListener('error', resolve))
    xhr.open('GET', '/api/things')
    xhr.send()
    await failed
    expect(xhr.status).toBe(0)
    expect(onBlocked).toHaveBeenCalledWith('GET', expect.stringMatching(/\/api\/things$/))
  })
})
