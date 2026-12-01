import { describe, expect, it } from 'vitest'
import { Harness, ScopedHarness, testId } from '@harnessed-ts/core'
import { stepLabel, withSteps } from '../src/steps'

@Harness({ host: testId('login') })
class Login extends ScopedHarness {
  calls: string[] = []
  async signIn(email: string, password: string) {
    this.calls.push(`signIn ${email} ${password}`)
    await this.open()
    return 'done'
  }
  async open() {
    this.calls.push('open')
  }
  label() {
    return 'sync'
  }
  child() {
    return new Login({ driver: 'test' })
  }
}

function harness() {
  const labels: string[] = []
  const step = async <T>(label: string, work: () => T | Promise<T>) => {
    labels.push(label)
    return work()
  }
  return { login: withSteps(new Login({ driver: 'test' }), step), labels }
}

describe('withSteps', () => {
  it('runs each public async method as one step, and returns its result', async () => {
    const { login, labels } = harness()
    expect(await login.signIn('ada@example.com', 'hunter2')).toBe('done')
    expect(labels).toEqual(['login.signIn("ada@example.com", "•••")'])
    expect(login.calls).toEqual(['signIn ada@example.com hunter2', 'open'])
  })

  it('leaves sync methods alone, and wraps a harness that a method returns', async () => {
    const { login, labels } = harness()
    expect(login.label()).toBe('sync')
    await login.child().open()
    expect(labels).toEqual(['login.open()'])
  })

  it('uses a static displayName in place of the host id', async () => {
    const labels: string[] = []
    class Named extends Login {
      static displayName = 'LoginForm'
    }
    const login = withSteps(new Named({ driver: 'test' }), async (label, work) => {
      labels.push(label)
      return work()
    })
    await login.open()
    expect(labels).toEqual(['LoginForm.open()'])
  })

  it('gives the same proxy for the same harness', () => {
    const real = new Login({ driver: 'test' })
    const step = async <T>(_: string, work: () => T | Promise<T>) => work()
    expect(withSteps(real, step)).toBe(withSteps(real, step))
  })
})

describe('stepLabel', () => {
  it('shortens long values and hides secrets by parameter name and by key', () => {
    const method = (name: string, apiToken: string, options: object) => [name, apiToken, options]
    expect(
      stepLabel('Api', method as never, ['x'.repeat(60), 'abc', { password: 'p', n: 1 }], 'call'),
    ).toBe(`Api.call("${'x'.repeat(40)}…", "•••", {"password":"•••","n":1})`)
  })
})
