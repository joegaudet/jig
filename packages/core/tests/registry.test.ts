import { describe, expect, it } from 'vitest'
import { buildRegistry, leaves, matchesFilter, storySlug, storyTree } from '../src/index'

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
})
