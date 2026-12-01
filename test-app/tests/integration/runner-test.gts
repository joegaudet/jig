import type { TOC } from '@ember/component/template-only'
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { click, find, render, settled, waitUntil } from '@ember/test-helpers'
import { waitFor } from '@switchyard-ts/core'
import { buildRegistry, Stage } from '@jig-ts/core'
import type { CanvasMessage, StoryModule } from '@jig-ts/core'
import { StoryRunner, StoryView } from '@jig-ts/ember'
import { harnessed } from '@jig-ts/harnessed'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | StoryRunner', function (hooks) {
  setupRenderingTest(hooks)

  async function stage(owner: object) {
    const reports: CanvasMessage[] = []
    const runner = new StoryRunner({
      owner,
      registry,
      report: m => reports.push(m),
      plugins: [harnessed()],
    })
    await render(<template><StoryView @runner={{runner}} /></template>)
    const show = async (name: string, args = {}) => {
      runner.show(name, args)
      await waitFor(
        runner.machine,
        m =>
          (m.matches(Stage.Ready) && !m.shouldPlay) || m.matches(Stage.Played) || m.matches(Stage.Failed),
      )
      await settled()
    }
    return { runner, reports, show }
  }

  test('it renders a story with its default args', async function (assert) {
    const { show, reports } = await stage(this.owner)
    await show('UI/Button')
    assert
      .dom('button.demo-button.jn-button.jn-button-variant-default.jn-button-size-default')
      .hasText('Save')
      .isNotDisabled()
      .hasAttribute('data-slot', 'button')
      .hasAttribute('data-variant', 'default')
    assert.deepEqual(
      reports.map(r => (r.type === 'phase' ? r.phase : r.type)),
      ['loading', 'mocking', 'rendering', 'ready'],
    )
  })

  test('it applies the args it is given, normalized', async function (assert) {
    const { show } = await stage(this.owner)
    await show('UI/Button', { label: 'Go', size: 'huge', disabled: 'true' })
    assert.dom('button.demo-button').hasText('Go').isDisabled().hasAttribute('data-size', 'default')
  })

  test('an arg change updates the story and keeps its state', async function (assert) {
    const { show, runner } = await stage(this.owner)
    await show('UI/Counter')
    await click('[data-testid="counter"] button')
    assert.dom('output').hasText('1')
    runner.setArgs({ step: 5 })
    await settled()
    assert.dom('output').hasText('1', 'the component is the same one')
    await click('[data-testid="counter"] button')
    assert.dom('output').hasText('6')
  })

  test('a story that is shown again starts new, with default args', async function (assert) {
    const { show } = await stage(this.owner)
    await show('UI/Counter', { step: 4 })
    await click('[data-testid="counter"] button')
    await show('UI/Counter')
    assert.dom('output').hasText('0')
    assert.dom('[data-testid="counter"] button').hasText('Add 1')
  })

  test('it reports action calls', async function (assert) {
    const { show, reports } = await stage(this.owner)
    await show('UI/Counter')
    await click('[data-testid="counter"] button')
    const action = reports.find(r => r.type === 'action')
    assert.strictEqual(action?.type === 'action' && action.entry.name, 'onChange')
    assert.strictEqual(action?.type === 'action' && action.entry.message, 'count is 1')
  })

  test('it mocks services for one story only', async function (assert) {
    const { show } = await stage(this.owner)
    await show('App/Greeting/Signed in')
    assert.dom('[data-testid="greeting"]').hasText('Hello, Ada.')
    await show('App/Greeting/Signed out')
    assert.dom('[data-testid="greeting"]').hasText('You are signed out.')
  })

  test('it wraps a story in its decorators and the global ones', async function (assert) {
    const Frame: TOC<{ Blocks: { default: [] } }> = <template>
      <section data-testid="global">{{yield}}</section>
    </template>
    const runner = new StoryRunner({ owner: this.owner, registry, decorators: [Frame] })
    await render(<template><StoryView @runner={{runner}} /></template>)
    runner.show('Examples/Decorated')
    await waitFor(runner.machine, m => m.matches(Stage.Ready))
    await settled()
    assert.dom('[data-testid="global"] [data-testid="card"] button').exists()
  })

  test('it shows why a story failed', async function (assert) {
    const { show, reports, runner } = await stage(this.owner)
    await show('Examples/Broken')
    assert.true(runner.machine.matches(Stage.Failed))
    assert.dom('[data-jig-error]').includesText('fails in its setup')
    assert.strictEqual(reports.at(-1)?.type, 'failed')

    await show('No/Such story')
    assert.dom('[data-jig-error]').includesText('There is no story named "No/Such story"')

    await show('UI/Button')
    assert.dom('[data-jig-error]').doesNotExist()
  })

  test('it sets the layout of the story', async function (assert) {
    const { show } = await stage(this.owner)
    await show('Examples/Layout/Centered')
    assert.dom('[data-jig-story]').hasAttribute('style', /place-items: center/)
  })

  test('a play function drives the story through its harness, one step for each call', async function (assert) {
    const { show, reports, runner } = await stage(this.owner)
    await show('UI/Counter/Adds twice')
    assert.true(runner.machine.matches(Stage.Played))
    assert.dom('output').hasText('4')
    const steps = reports.flatMap(r => (r.type === 'step' ? [`${r.step.status}: ${r.step.label}`] : []))
    assert.strictEqual(steps[0], 'pending: counter.add(2)')
    assert.true(steps.includes('passed: counter.add(2)'))
    assert.true(steps.includes('passed: the count is two steps'))
    const end = reports.at(-1)
    assert.strictEqual(end?.type === 'phase' && end.phase, 'played')
  })

  test('a play function runs again on replay, on the same story', async function (assert) {
    const { show, runner } = await stage(this.owner)
    await show('UI/Counter/Adds twice')
    runner.machine.replay()
    await waitFor(runner.machine, m => m.matches(Stage.Playing))
    await waitFor(runner.machine, m => m.matches(Stage.Played) || m.matches(Stage.Failed))
    await settled()
    assert.dom('output').hasText('8', 'the component kept its state')
    assert.true(runner.machine.matches(Stage.Failed), 'and the check of the story now fails')
  })

  test('a failed step fails the story with its reason', async function (assert) {
    const { show, reports, runner } = await stage(this.owner)
    await show('Examples/Failing play')
    assert.true(runner.machine.matches(Stage.Failed))
    const failed = reports.find(r => r.type === 'step' && r.step.status === 'failed')
    assert.strictEqual(failed?.type === 'step' && failed.step.error, 'expected 5, saw 1')
    assert.dom('[data-jig-error]').hasText('expected 5, saw 1')
  })

  test('a harness state from a control puts the component in that state', async function (assert) {
    const { show, runner } = await stage(this.owner)
    await show('UI/Disclosure')
    assert.dom('[role="region"]').doesNotExist()
    runner.setArgs({ harnessState: 'open' })
    await settled()
    await waitUntil(() => find('[role="region"]'))
    assert.dom('[role="region"]').hasText('Arrives in two days.')

    runner.setArgs({ harnessState: 'open', title: 'Delivery' })
    await settled()
    assert.dom('[role="region"]').exists('another arg does not apply the state again')
    assert.dom('button').hasText('Delivery')

    runner.setArgs({ harnessState: 'closed', title: 'Delivery' })
    await waitUntil(() => !find('[role="region"]'))
    assert.dom('[role="region"]').doesNotExist()
  })

  test('a link with a harness state opens the story in that state', async function (assert) {
    const { show } = await stage(this.owner)
    await show('UI/Disclosure', { harnessState: 'open' })
    assert.dom('[role="region"]').exists()
  })
})
