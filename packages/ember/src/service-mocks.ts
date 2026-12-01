import type Owner from '@ember/owner'
import type { StorySetup } from '@jig-ts/core'

type Registry = Owner & {
  register(name: string, value: unknown, options?: { instantiate?: boolean }): void
  unregister(name: string): void
  resolveRegistration(name: string): unknown
}

/**
 * A story setup that replaces services while the story is on the stage. A value that is a
 * class is instantiated by Ember; other values are used as they are.
 *
 *     setup: mockServices(() => ({ session: { user: { name: 'Ada' } } }))
 */
export function mockServices(factory: (owner: Owner) => Record<string, unknown>): StorySetup {
  return ({ owner }) => {
    const registry = owner as Registry
    const names = Object.entries(factory(registry)).map(([name, mock]) => {
      const key = `service:${name}` as const
      const original = registry.resolveRegistration(key)
      // unregister also drops the instance that the container holds.
      registry.unregister(key)
      registry.register(key, mock, { instantiate: typeof mock === 'function' })
      return { key, original }
    })
    return () => {
      for (const { key, original } of names) {
        registry.unregister(key)
        // A service that the resolver supplies comes back by itself.
        if (original !== undefined && registry.resolveRegistration(key) === undefined) {
          registry.register(key, original)
        }
      }
    }
  }
}
