import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { find, render, settled, waitUntil } from '@ember/test-helpers'
import { dom } from '@harnessed-ts/dom'
import { userEvent } from '@testing-library/user-event'
import Application from 'test-app/app'
import config from 'test-app/config/environment'
import { CounterHarness } from 'test-app/components/counter.harness'
import { buildRegistry, Shell } from '@jig-ts/core'
import type { CanvasMessage, StoryModule } from '@jig-ts/core'
import { ShellController } from '@jig-ts/ember'
import { ShellView, builtInPlugins } from '@jig-ts/ember/shell'
import { JigHarness } from '@jig-ts/harnessed'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | JigHarness', function (hooks) {
  setupRenderingTest(hooks)

  let controller: ShellController

  hooks.before(() => {
    Shell.clock = { setTimeout: () => 0, clearTimeout: () => {} }
  })
  hooks.after(() => {
    delete Shell.clock
  })
  hooks.beforeEach(function () {
    localStorage.clear()
    history.replaceState(null, '', location.pathname + location.search)
  })
  hooks.afterEach(function () {
    controller?.destroy()
    history.replaceState(null, '', location.pathname + location.search)
  })

  async function fromCanvas(message: CanvasMessage) {
    const frame = find('iframe') as HTMLIFrameElement
    window.dispatchEvent(
      new MessageEvent('message', { data: { jig: 1, message }, source: frame.contentWindow }),
    )
    await settled()
  }

  /** The shell, with a harness on it: the test below never touches the DOM itself. */
  async function open() {
    controller = new ShellController(
      registry,
      {
        App: Application,
        config,
        modules: {},
        stories: {},
        canvasUrl: '/canvas-fixture.html',
      },
      builtInPlugins(),
    )
    await render(<template><ShellView @jig={{controller}} /></template>)
    await fromCanvas({ type: 'ready' })
    const env = dom({ user: userEvent.setup(), afterAction: () => settled() })
    return new JigHarness(env)
  }

  test('it selects a story by its full name, and filters the sidebar', async function (assert) {
    const jig = await open()
    await jig.selectStory('App/Greeting/Signed in')
    assert.strictEqual(await jig.selectedStory(), 'App/Greeting/Signed in')
    assert.strictEqual(await jig.phase(), 'Loading')
    await jig.filterStories('greeting')
    assert.deepEqual(await jig.listedStories(), ['Signed in', 'Signed out'])
    await jig.filterStories('')
    assert.strictEqual((await jig.listedStories()).length, registry.names.length)
  })

  test('it sets controls by their label, and reads them back', async function (assert) {
    const jig = await open()
    await jig.selectStory('UI/Button')
    await jig.controls.set('Label', 'Publish')
    await jig.controls.set('Disabled', true)
    await jig.controls.choose('Size', 'lg')
    assert.deepEqual(controller.machine.args, { label: 'Publish', size: 'lg', disabled: true })
    assert.strictEqual(await jig.controls.shownValue('Label'), 'Publish')
    assert.strictEqual(await jig.controls.shownValue('Disabled'), 'true')
    await jig.controls.reset()
    assert.strictEqual(await jig.controls.shownValue('Label'), 'Save')
  })

  test('it reads the actions log and the play steps', async function (assert) {
    const jig = await open()
    await jig.selectStory('UI/Counter/Adds twice')
    assert.deepEqual(await jig.actions.entries(), [])
    await fromCanvas({ type: 'action', entry: { name: 'onChange', message: 'count is 2', time: 0 } })
    await fromCanvas({ type: 'step', step: { id: 1, label: 'counter.add(2)', status: 'pending' } })
    await fromCanvas({ type: 'step', step: { id: 1, label: 'counter.add(2)', status: 'passed' } })
    await jig.openPanel('Actions')
    assert.deepEqual(await jig.actions.entries(), ['onChange: count is 2'])
    await jig.actions.clear()
    assert.deepEqual(await jig.actions.entries(), [])
    await jig.openPanel('Interactions')
    assert.deepEqual(await jig.interactions.steps(), ['passed: counter.add(2)'])
  })

  test('it reports the phase and the error of a story', async function (assert) {
    const jig = await open()
    await jig.selectStory('UI/Button')
    assert.strictEqual(await jig.storyError(), null)
    await fromCanvas({ type: 'failed', story: 'UI/Button', message: 'boom' })
    assert.strictEqual(await jig.phase(), 'Failed')
    assert.true((await jig.storyError())?.includes('boom'))
  })

  test('it reaches the story in the canvas iframe with the story harness', async function (assert) {
    const jig = await open()
    // The fixture page loads after the render: the harness must see its document.
    await waitUntil(
      () => (find('iframe') as HTMLIFrameElement).contentDocument?.querySelector('[data-testid]'),
      { timeout: 5000 },
    )
    const counter = jig.canvas(CounterHarness)
    assert.strictEqual(await counter.count(), 7)
  })
})
