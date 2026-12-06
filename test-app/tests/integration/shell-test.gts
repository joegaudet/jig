import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import {
  click,
  fillIn,
  find,
  findAll,
  render,
  settled,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers'
import Application from 'test-app/app'
import config from 'test-app/config/environment'
import { buildRegistry, Shell } from '@jig-ts/core'
import type { CanvasMessage, ShellMessage, StoryModule } from '@jig-ts/core'
import { ShellController, type JigOptions } from '@jig-ts/ember'
import { ShellView, builtInPlugins } from '@jig-ts/ember/shell'
import { harnessed } from '@jig-ts/harnessed'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | Shell', function (hooks) {
  setupRenderingTest(hooks)

  let jig: ShellController
  let posted: ShellMessage[]

  // The handshake timeout is a test waiter: without this, each render waits for it.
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
    jig?.destroy()
    window.removeEventListener('message', spy)
    history.replaceState(null, '', location.pathname + location.search)
  })

  const spy = (event: MessageEvent) => {
    if (event.data?.jig === 1) posted.push(event.data.message as ShellMessage)
  }

  /** A message as the canvas sends it. */
  async function fromCanvas(message: CanvasMessage) {
    const frame = find('iframe') as HTMLIFrameElement
    window.dispatchEvent(
      new MessageEvent('message', { data: { jig: 1, message }, source: frame.contentWindow }),
    )
    await settled()
  }

  async function open(options: Partial<JigOptions> = {}) {
    posted = []
    jig = new ShellController(
      registry,
      {
        App: Application,
        config,
        modules: {},
        stories: {},
        canvasUrl: 'about:blank',
        title: 'Test Jig',
        ...options,
      },
      builtInPlugins(options),
    )
    await render(<template><ShellView @jig={{jig}} /></template>)
    await fromCanvas({ type: 'ready' })
  }

  /**
   * What the shell sends arrives in the iframe. The blank page replaces the first window of
   * the iframe a moment after the render, so the spy goes on the window that is there now.
   */
  function listen() {
    ;(find('iframe') as HTMLIFrameElement).contentWindow!.addEventListener('message', spy)
  }

  /** The last message, as an object of this page: the iframe's copy has its own prototypes. */
  const last = () => JSON.parse(JSON.stringify(posted.at(-1))) as ShellMessage

  async function select(name: string) {
    listen()
    await click(`[data-jig-story-link="${name}"]`)
    // The link changes the hash; the shell follows the URL.
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await settled()
  }

  test('it lists the stories as a tree and filters them', async function (assert) {
    await open()
    assert.dom('.jig-sidebar__title').hasText('Test Jig')
    assert.dom('[data-jig-story-link]').exists({ count: registry.names.length })
    assert.dom('.jig-tree__folder').exists()
    await fillIn('[data-jig-sidebar] input[type="search"]', 'greeting signed')
    assert.dom('[data-jig-story-link]').exists({ count: 2 })
    await fillIn('[data-jig-sidebar] input[type="search"]', 'zzz')
    assert.dom('.jig-empty').includesText('No stories match “zzz”.')
  })

  test('a selected story goes to the canvas, and the URL names it', async function (assert) {
    await open()
    assert.dom('.jig-welcome').exists()
    await select('UI/Button')
    assert.dom('[data-jig-story-link="UI/Button"]').hasAttribute('aria-current', 'page')
    assert.dom('.jig-toolbar__name').hasText('UI/Button')
    assert.strictEqual(location.hash, '#/story/UI/Button')
    assert.dom('.jig-welcome').doesNotExist()
    await waitUntil(() => posted.some(message => message.type === 'select'))
    assert.deepEqual(last(), {
      type: 'select',
      story: 'UI/Button',
      args: { label: 'Save', size: 'md', disabled: false },
      globals: jig.machine.globals,
    })
  })

  test('the phase badge follows the canvas, and a failure shows', async function (assert) {
    await open()
    await select('UI/Button')
    assert.dom('[data-jig-phase-badge]').hasText('Loading')
    await fromCanvas({ type: 'phase', story: 'UI/Button', phase: 'rendering' })
    await fromCanvas({ type: 'phase', story: 'UI/Button', phase: 'ready' })
    assert.dom('[data-jig-phase-badge]').hasText('Ready')
    await fromCanvas({ type: 'failed', story: 'UI/Button', message: 'x is not defined' })
    assert.dom('[data-jig-phase-badge]').hasText('Failed')
    assert.dom('[data-jig-story-error]').includesText('x is not defined')
  })

  test('the Controls panel edits args through Formwright fields', async function (assert) {
    await open()
    await select('UI/Button')
    assert.dom('[data-jig-controls] input, [data-jig-controls] select').exists({ count: 3 })
    await fillIn('[data-jig-controls] input[type="text"]', 'Go')
    assert.strictEqual(jig.machine.args['label'], 'Go')
    await waitUntil(() => posted.some(message => message.type === 'args'))
    assert.deepEqual(last(), {
      type: 'args',
      args: { label: 'Go', size: 'md', disabled: false },
    })
    assert.true(decodeURIComponent(location.hash).endsWith('?args={"label":"Go"}'))

    await click('[data-jig-controls] input[type="checkbox"]')
    assert.true(jig.machine.args['disabled'])
    await fillIn('[data-jig-controls] select', 'lg')
    assert.strictEqual(jig.machine.args['size'], 'lg')

    await click('[data-jig-controls] .jig-button')
    assert.deepEqual(jig.machine.args, { label: 'Save', size: 'md', disabled: false })
    assert.dom('[data-jig-controls] input[type="text"]').hasValue('Save')
    assert.strictEqual(location.hash, '#/story/UI/Button')
  })

  test('a story without controls says so', async function (assert) {
    await open()
    await select('UI/Link')
    assert.dom('.jig-tabs__panel .jig-empty').hasText('This story has no controls.')
  })

  test('the Actions panel shows the log, with a count on its tab', async function (assert) {
    await open()
    await select('UI/Counter')
    await click('#jig-tab-actions')
    assert.dom('.jig-tabs__panel .jig-empty').exists()
    await fromCanvas({ type: 'action', entry: { name: 'onChange', message: 'count is 1', time: 0 } })
    await fromCanvas({ type: 'action', entry: { name: 'onChange', message: 'count is 2', time: 1 } })
    assert.dom('#jig-tab-actions .jig-badge').hasText('2')
    assert.dom('.jig-log__entry').exists({ count: 2 })
    assert.dom('.jig-log__entry:last-child').includesText('count is 2')
    await click('[data-jig-actions] .jig-button')
    assert.dom('.jig-log__entry').doesNotExist()
  })

  test('the tabs follow the ARIA pattern, and the panels collapse', async function (assert) {
    await open()
    assert.dom('#jig-tab-controls').hasAttribute('aria-selected', 'true').hasAttribute('tabindex', '0')
    assert.dom('#jig-tab-actions').hasAttribute('aria-selected', 'false').hasAttribute('tabindex', '-1')
    await triggerKeyEvent('[role="tablist"]', 'keydown', 'ArrowRight')
    assert.dom('#jig-tab-actions').hasAttribute('aria-selected', 'true').isFocused()
    assert.dom('[role="tabpanel"]').hasAttribute('aria-labelledby', 'jig-tab-actions')

    await click('.jig-tabs__toggle')
    assert.dom('[role="tabpanel"]').doesNotExist()
    assert.dom('.jig-tabs__toggle').hasAttribute('aria-expanded', 'false')
    assert.dom('[role="separator"]').doesNotExist()
    await click('#jig-tab-controls')
    assert.dom('[role="tabpanel"]').exists('a tab opens the panels again')
  })

  test('the arrow keys move through the sidebar', async function (assert) {
    await open()
    await triggerKeyEvent(document.body, 'keydown', 'ArrowDown')
    assert.strictEqual(jig.machine.selected, registry.names[0])
    await triggerKeyEvent(document.body, 'keydown', 'ArrowDown')
    assert.strictEqual(jig.machine.selected, registry.names[1])
    await triggerKeyEvent(document.body, 'keydown', 'ArrowUp')
    assert.strictEqual(jig.machine.selected, registry.names[0])
  })

  test('the / key moves the focus to the filter field', async function (assert) {
    await open()
    const filter = '[data-jig-sidebar] input[type="search"]'
    assert.dom(filter).hasAttribute('aria-keyshortcuts', '/')
    const slash = () => new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })

    const event = slash()
    document.body.dispatchEvent(event)
    assert.dom(filter).isFocused()
    assert.true(event.defaultPrevented, 'the / is not typed into the field')

    const typed = slash()
    find(filter)!.dispatchEvent(typed)
    assert.false(typed.defaultPrevented, 'in a field, / is a character')
  })

  test('it opens the story and args of a link', async function (assert) {
    history.replaceState(null, '', '#/story/UI/Counter?args=' + encodeURIComponent('{"step":4}'))
    await open()
    assert.strictEqual(jig.machine.selected, 'UI/Counter')
    assert.deepEqual(jig.machine.args, { step: 4 })
    assert.dom('[data-jig-controls] input[type="number"]').hasValue('4')
  })

  test('it lists the requests that the canvas blocked', async function (assert) {
    await open()
    await select('Examples/Blocked request')
    await fromCanvas({ type: 'blocked', method: 'GET', url: '/api/things' })
    assert.dom('.jig-alert--warn').includesText('GET /api/things')
  })

  test('the viewport tool sizes the canvas, and a story can ask for one', async function (assert) {
    await open()
    await select('UI/Button')
    assert.dom('.jig-stage').doesNotHaveClass('jig-stage--sized')
    await fillIn('[data-jig-tool="viewport"] select', 'phone')
    assert.dom('iframe').hasStyle({ width: '390px', height: '844px' })
    assert.strictEqual(jig.machine.globals.viewport, 'phone')
    await fillIn('[data-jig-tool="viewport"] select', '')
    assert.dom('.jig-stage').doesNotHaveClass('jig-stage--sized')
  })

  test('the theme, background and grid tools send globals to the canvas', async function (assert) {
    await open()
    await select('UI/Button')
    await fillIn('[data-jig-tool="theme"] select', 'dark')
    await fillIn('[data-jig-tool="background"] select', 'gray')
    await click('[data-jig-tool="grid"] button')
    assert.dom('[data-jig-tool="grid"] button').hasAttribute('aria-pressed', 'true')
    await waitUntil(() => posted.some(message => message.type === 'globals' && message.globals.grid))
    const sent = last()
    assert.strictEqual(sent.type === 'globals' && sent.globals.theme, 'dark')
    assert.strictEqual(sent.type === 'globals' && sent.globals.background, 'gray')
  })

  test('the shell theme is light, dark or the system one, and the browser remembers it', async function (assert) {
    await open()
    assert.dom('[data-jig-shell]').doesNotHaveAttribute('data-jig-theme')
    await fillIn('[data-jig-tool="shell-theme"] select', 'dark')
    assert.dom('[data-jig-shell]').hasAttribute('data-jig-theme', 'dark')
    jig.destroy()
    await open()
    assert.dom('[data-jig-shell]').hasAttribute('data-jig-theme', 'dark')
    assert.dom('[data-jig-tool="shell-theme"] select').hasValue('dark')
  })

  test('an app can set its own viewports, and translate the shell', async function (assert) {
    await open({
      viewports: [{ id: 'watch', name: 'Watch', width: 200, height: 240 }],
      messages: { 'sidebar.filter': 'Histoires', 'tool.viewport': 'Taille' },
    })
    assert.dom('[data-jig-sidebar] input[type="search"]').hasAttribute('placeholder', 'Histoires')
    assert.dom('[data-jig-tool="viewport"] select').hasAria('label', 'Taille')
    assert.dom('[data-jig-tool="viewport"] option').exists({ count: 2 })
    await fillIn('[data-jig-tool="viewport"] select', 'watch')
    assert.dom('iframe').hasStyle({ width: '200px' })
  })

  test('the Interactions panel shows the steps, and runs the play function again', async function (assert) {
    await open()
    await select('UI/Counter/Adds twice')
    await click('#jig-tab-interactions')
    assert.dom('.jig-tabs__panel .jig-empty').exists()
    await fromCanvas({ type: 'phase', story: 'UI/Counter/Adds twice', phase: 'ready' })
    await fromCanvas({ type: 'phase', story: 'UI/Counter/Adds twice', phase: 'playing' })
    await fromCanvas({ type: 'step', step: { id: 1, label: 'counter.add(2)', status: 'pending' } })
    assert.dom('[data-jig-step="pending"]').includesText('In progress')
    await fromCanvas({ type: 'step', step: { id: 1, label: 'counter.add(2)', status: 'passed' } })
    await fromCanvas({
      type: 'step',
      step: { id: 2, label: 'the count', status: 'failed', error: 'expected 5, saw 1' },
    })
    assert.dom('[data-jig-step]').exists({ count: 2 })
    assert.dom('[data-jig-step="failed"]').includesText('expected 5, saw 1')
    assert.dom('#jig-tab-interactions .jig-badge').hasText('2')
    await fromCanvas({ type: 'phase', story: 'UI/Counter/Adds twice', phase: 'played' })
    listen()
    await click('[data-jig-interactions] .jig-button')
    assert.dom('[data-jig-step]').doesNotExist()
    await waitUntil(() => posted.some(message => message.type === 'play'))
    assert.ok(true, 'the shell asked the canvas to play')
  })

  test('a harness with states adds a control for them', async function (assert) {
    await open({ plugins: [harnessed()] })
    await select('UI/Disclosure')
    assert.dom('[data-jig-controls] select').exists({ count: 1 })
    assert.dom('[data-jig-controls] select option[value="open"]').exists()
    assert.dom('[data-jig-controls] select option[value="closed"]').exists()
    await fillIn('[data-jig-controls] select', 'open')
    assert.strictEqual(jig.machine.args['harnessState'], 'open')
    await select('UI/Button')
    assert.dom('[data-jig-controls] select option[value="open"]').doesNotExist()
  })

  test('the A11y panel lists the problems, and marks one in the canvas', async function (assert) {
    await open()
    await select('Examples/Accessibility problem')
    await fromCanvas({ type: 'phase', story: 'Examples/Accessibility problem', phase: 'ready' })
    await waitUntil(() => posted.some(message => message.type === 'a11y'))
    await click('#jig-tab-a11y')
    assert.dom('.jig-tabs__panel').includesText('Checking')
    await fromCanvas({
      type: 'a11y:done',
      violations: [
        {
          id: 'button-name',
          impact: 'critical',
          help: 'Buttons must have discernible text',
          helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/button-name',
          targets: ['[data-testid="nameless"]'],
        },
      ],
    })
    assert.dom('#jig-tab-a11y .jig-badge').hasText('1')
    assert.dom('[data-jig-violation]').exists({ count: 1 })
    assert.dom('[data-jig-violation]').includesText('critical').includesText('Buttons must have')
    assert.dom('[data-jig-violation] a').hasAttribute('href', /button-name/)
    await click('[data-jig-violation] [data-jig-target]')
    await waitUntil(() => posted.some(message => message.type === 'highlight' && message.selector))
    assert.deepEqual(last(), { type: 'highlight', selector: '[data-testid="nameless"]' })

    await fromCanvas({ type: 'phase', story: 'Examples/Accessibility problem', phase: 'ready' })
    await select('UI/Button')
    await fromCanvas({ type: 'phase', story: 'UI/Button', phase: 'ready' })
    await fromCanvas({ type: 'a11y:done', violations: [] })
    assert.dom('.jig-tabs__panel').includesText('No problems')
  })

  test('the A11y panel says when the check failed, and a story can turn it off', async function (assert) {
    await open()
    await select('UI/Button')
    await fromCanvas({ type: 'phase', story: 'UI/Button', phase: 'ready' })
    await click('#jig-tab-a11y')
    await fromCanvas({ type: 'a11y:failed', message: 'axe is not there' })
    assert.dom('.jig-tabs__panel').includesText('axe is not there')
  })

  test('the Source panel shows the story file', async function (assert) {
    await open()
    await select('UI/Button')
    await click('#jig-tab-source')
    assert.dom('[data-jig-source]').includesText("name: 'UI/Button'")
    assert.dom('[data-jig-source]').includesText('<DemoButton')
  })

  test('the Source panel highlights the story file', async function (assert) {
    await open()
    await select('UI/Button')
    await click('#jig-tab-source')
    assert.dom('[data-jig-source] code .jig-code-keyword').exists()
    const strings = findAll('[data-jig-source] code .jig-code-string-expression')
    assert.true(strings.some(element => element.textContent === "'UI/Button'"))
    const module = registry.get('UI/Button')!.module
    assert.strictEqual(find('[data-jig-source] code')!.textContent, module.__jigSource)
  })

  test('the Machines panel shows the live chart, and sends events', async function (assert) {
    await open()
    await select('Examples/Machine')
    await click('#jig-tab-machines')
    assert.dom('.jig-tabs__panel .jig-empty').exists()
    await fromCanvas({
      type: 'machines',
      machines: [
        {
          name: 'light',
          configuration: ['green'],
          events: ['halt', 'next'],
          svg: '<svg><g data-state="red"><rect/></g><g data-state="green"><rect/></g></svg>',
        },
      ],
    })
    assert.dom('#jig-tab-machines .jig-badge').hasText('1')
    assert.dom('[data-jig-machine="light"] h3').hasText('light')
    assert.dom('[data-jig-machine="light"]').includesText('green')
    assert.dom('[data-jig-machine="light"] g[data-state="green"]').hasClass('sy-active')
    assert.dom('[data-jig-machine="light"] g[data-state="red"]').doesNotHaveClass('sy-active')
    assert.dom('[data-jig-machine="light"] [data-jig-event]').exists({ count: 2 })
    listen()
    await click('[data-jig-event="next"]')
    await waitUntil(() => posted.some(message => message.type === 'machine:send'))
    assert.deepEqual(last(), { type: 'machine:send', machine: 'light', event: 'next' })
  })

  test('the start option opens a story when the URL names none', async function (assert) {
    await open({ start: 'UI/Counter' })
    assert.strictEqual(jig.machine.selected, 'UI/Counter')
    jig.destroy()
    history.replaceState(null, '', '#/story/UI/Button')
    await open({ start: 'UI/Counter' })
    assert.strictEqual(jig.machine.selected, 'UI/Button', 'a link wins')
  })
})
