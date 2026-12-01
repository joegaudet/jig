import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled, waitUntil, find } from '@ember/test-helpers'
import { buildRegistry, installNetworkGuard } from '@jig-ts/core'
import type { StoryModule } from '@jig-ts/core'
import { StoryRunner, storyViewFor } from '@jig-ts/ember'
import { runStory } from '@jig-ts/test'
import { storeRecords } from '@jig-ts/warp-drive'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | data adapters', function (hooks) {
  setupRenderingTest(hooks)

  async function show(owner: object, name: string) {
    const runner = new StoryRunner({ owner, registry })
    await render(storyViewFor(runner))
    const result = await runStory(runner, name)
    await waitUntil(() => find('[data-testid="list-status"]')?.textContent !== 'loading')
    return { runner, result }
  }

  test('msw answers the requests of one story, and stops after it', async function (assert) {
    const restore = installNetworkGuard({ block: [/^\/api\//] })
    try {
      const { runner } = await show(this.owner, 'Examples/Data/MSW')
      assert.dom('[data-testid="list-status"]').hasText('loaded')
      assert.dom('[data-testid="names"] li').exists({ count: 2 })
      await runner.clear()
      assert.strictEqual((await fetch('/api/things')).status, 404, 'the guard blocks it again')
    } finally {
      restore()
    }
  })

  test('mirage answers the requests of one story, and shuts down after it', async function (assert) {
    const { runner } = await show(this.owner, 'Examples/Data/Mirage')
    assert.dom('[data-testid="list-status"]').hasText('loaded')
    assert.dom('[data-testid="names"]').hasText('AdaGrace')
    await runner.clear()
    assert.notOk((window as { server?: unknown }).server, 'no Mirage server is left')
  })

  test('storeRecords pushes records into the store, and unloads them after the story', async function (assert) {
    const unloaded: string[] = []
    const pushed: unknown[] = []
    this.owner.register('service:store', {
      create: () => ({
        push(document: { data: { id: string } }) {
          pushed.push(document)
          return { id: document.data.id, unloadRecord: () => unloaded.push(document.data.id) }
        },
      }),
    })
    const setup = storeRecords(
      { data: { type: 'user', id: '1' } },
      ({ name }) => ({ data: { type: 'note', id: name } }),
    )
    const cleanup = await setup({ name: 'n1', args: {}, owner: this.owner, element: document.body })
    assert.strictEqual(pushed.length, 2)
    ;(cleanup as () => void)()
    assert.deepEqual(unloaded, ['1', 'n1'])
    await settled()
  })
})
