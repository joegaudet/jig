import { describe, expect, it } from 'vitest'
import {
  buildRegistry,
  leaves,
  matchesFilter,
  docsGroups,
  storyInfos,
  storySlug,
  storyTree,
} from '../src/index'
import type { ControlDefinitions } from '../src/index'

const modules = {
  './ui/button.story.gts': { story: { name: 'UI/Button' }, template: {} },
  './ui/overlays/tooltip.story.gts': { story: { name: 'UI/Overlays/Tooltip' }, template: {} },
  './app/chat.story.gts': { story: { name: 'App/Chat' }, template: {} },
}

describe('registry', () => {
  it('indexes story modules by story name and keeps the file', () => {
    const registry = buildRegistry(modules)
    expect(registry.names).toEqual(['App/Chat', 'UI/Button', 'UI/Overlays/Tooltip'])
    expect(registry.get('UI/Button')?.file).toBe('./ui/button.story.gts')
    expect(registry.get('Nope')).toBeUndefined()
  })

  it('refuses two stories with one name', () => {
    expect(() =>
      buildRegistry({
        a: { story: { name: 'X' }, template: {} },
        b: { story: { name: 'X' }, template: {} },
      }),
    ).toThrow(/"X".*a.*b/s)
  })

  it('names the file of a module that is not a story', () => {
    expect(() => buildRegistry({ './bad.story.gts': {} as never })).toThrow(/bad\.story\.gts/)
  })

  it('makes a tree from the name segments', () => {
    const tree = storyTree(buildRegistry(modules).names)
    expect(tree.map(n => n.name)).toEqual(['App', 'UI'])
    const ui = tree[1]!
    expect(ui.isLeaf).toBe(false)
    expect(ui.children.map(n => [n.name, n.path, n.isLeaf])).toEqual([
      ['Button', 'UI/Button', true],
      ['Overlays', 'UI/Overlays', false],
    ])
  })

  it('filters by every word, without case', () => {
    expect(matchesFilter('UI/Overlays/Tooltip', 'tool ui')).toBe(true)
    expect(matchesFilter('UI/Overlays/Tooltip', 'tool chat')).toBe(false)
    expect(matchesFilter('UI/Button', '  ')).toBe(true)
    const tree = storyTree(buildRegistry(modules).names, 'tooltip')
    expect(leaves(tree)).toEqual(['UI/Overlays/Tooltip'])
  })

  it('lists the leaves in sidebar order', () => {
    expect(leaves(storyTree(buildRegistry(modules).names))).toEqual([
      'App/Chat',
      'UI/Button',
      'UI/Overlays/Tooltip',
    ])
  })

  it('makes an attribute-safe id from a story name', () => {
    expect(storySlug('UI/Date picker (new)')).toBe('ui-date-picker-new')
  })

  it('gives the shell the controls of the props, and the ones a plugin adds', () => {
    const label = { type: 'string', label: 'Label', defaultValue: 'Save' } as const
    const state = {
      type: 'select',
      label: 'State',
      defaultValue: 'a',
      options: ['a', 'b'],
    } as const
    const props = Object.defineProperty({}, '__controls', { value: { label } })
    const registry = buildRegistry({
      a: { story: { name: 'A', props: props as never, play: () => {} }, template: {} },
      b: { story: { name: 'B' }, template: {} },
    })
    const extra = (story: { name: string }): ControlDefinitions =>
      story.name === 'A' ? { state } : {}
    const infos = storyInfos(registry, extra)
    expect(infos).toEqual([
      { name: 'A', controls: { label, state }, hasPlay: true, parameters: {} },
      { name: 'B', controls: {}, hasPlay: false, parameters: {} },
    ])
  })

  it('finds each folder that holds stories, for its docs page', () => {
    expect(
      docsGroups(['UI/Button', 'UI/Counter', 'UI/Counter/Adds twice', 'App/Chat/Empty', 'Loose']),
    ).toEqual(['App/Chat', 'UI', 'UI/Counter'])
  })

  it('puts the docs page of a folder before its stories', () => {
    const story = (name: string) => ({ story: { name }, template: {} })
    const registry = buildRegistry({
      a: story('UI/Button'),
      b: story('UI/Docs'),
      c: story('UI/Counter/Adds'),
      d: story('UI/Counter/Docs'),
      e: story('App/X'),
    })
    expect(registry.names).toEqual([
      'App/X',
      'UI/Docs',
      'UI/Button',
      'UI/Counter/Docs',
      'UI/Counter/Adds',
    ])
  })

  it('puts stories with an order first, by that order, and their folder first', () => {
    const story = (name: string, order?: number) => ({
      story: { name, ...(order === undefined ? {} : { parameters: { order } }) },
      template: {},
    })
    const registry = buildRegistry({
      a: story('Guide/Testing', 3),
      b: story('Guide/Install', 1),
      c: story('Guide/Stories', 2),
      d: story('Guide/Zebra'),
      e: story('Guide/More/Page'),
      f: story('App/Button'),
    })
    expect(registry.names).toEqual([
      'Guide/Install',
      'Guide/Stories',
      'Guide/Testing',
      'Guide/More/Page',
      'Guide/Zebra',
      'App/Button',
    ])
  })
})
