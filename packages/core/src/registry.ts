import type { ControlDefinitions } from './controls.js'
import type { StoryInfo, StoryModule } from './story.js'

export interface RegisteredStory {
  name: string
  /** The key of the module in the glob: its file path. */
  file: string
  module: StoryModule
}

export interface Registry {
  /** Story names, sorted. */
  names: string[]
  get(name: string): RegisteredStory | undefined
  all(): RegisteredStory[]
}

/** Indexes the result of `import.meta.glob('./**\/*.story.gts', { eager: true })` by story name. */
export function buildRegistry(modules: Record<string, StoryModule>): Registry {
  const byName = new Map<string, RegisteredStory>()
  for (const [file, module] of Object.entries(modules)) {
    const name = module?.story?.name
    if (!name || !module.template) {
      throw new Error(
        `${file} is not a story: it must export \`story\` (with a name) and \`template\`.`,
      )
    }
    const other = byName.get(name)
    if (other) {
      throw new Error(`Two stories are named "${name}": ${other.file} and ${file}.`)
    }
    byName.set(name, { name, file, module })
  }
  const key = (name: string) => {
    const order = byName.get(name)!.module.story.parameters?.order
    if (typeof order !== 'number') return name
    // A story with an order sorts first, and so does its folder: `!` sorts before letters.
    const at = name.lastIndexOf('/')
    return `!${name.slice(0, at + 1)}${String(order).padStart(6, '0')} ${name.slice(at + 1)}`
  }
  const sorted = docsFirst([...byName.keys()].sort((a, b) => key(a).localeCompare(key(b))))
  // The order of the sidebar: a folder holds all its stories together.
  const names = leaves(storyTree(sorted))
  return {
    names,
    get: name => byName.get(name),
    all: () => names.map(name => byName.get(name)!),
  }
}

/**
 * The plain data of every story, for the shell machine. `extra` adds controls that are not in
 * the story's props: a plugin supplies them.
 */
export function storyInfos(
  registry: Registry,
  extra: (story: RegisteredStory) => ControlDefinitions = () => ({}),
): StoryInfo[] {
  return registry.all().map(story => ({
    name: story.name,
    controls: { ...story.module.story.props?.__controls, ...extra(story) },
    hasPlay: Boolean(story.module.story.play),
    parameters: story.module.story.parameters ?? {},
  }))
}

export interface TreeNode {
  /** The last segment of the path. */
  name: string
  /** The full path: a story name for a leaf. */
  path: string
  isLeaf: boolean
  children: TreeNode[]
}

/** Whether a story path contains every word of the filter, without case. */
export function matchesFilter(path: string, filter: string): boolean {
  const lower = path.toLowerCase()
  return filter
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(word => lower.includes(word))
}

/** The sidebar tree: one level for each `/` in a story name. */
export function storyTree(names: readonly string[], filter = ''): TreeNode[] {
  const roots: TreeNode[] = []
  for (const name of names) {
    if (!matchesFilter(name, filter)) continue
    const parts = name.split('/').filter(Boolean)
    let level = roots
    parts.forEach((part, index) => {
      const path = parts.slice(0, index + 1).join('/')
      const isLeaf = index === parts.length - 1
      let node = level.find(n => n.name === part && n.isLeaf === isLeaf)
      if (!node)
        level.push((node = { name: part, path: isLeaf ? name : path, isLeaf, children: [] }))
      level = node.children
    })
  }
  return roots
}

/** The story names of a tree, in the order the sidebar shows them. */
export function leaves(tree: readonly TreeNode[]): string[] {
  return tree.flatMap(node => (node.isLeaf ? [node.path] : leaves(node.children)))
}

/** A story name as an id for an attribute: `UI/Date picker` is `ui-date-picker`. */
export function storySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** The folders that hold stories directly, sorted: each one gets a docs page. */
export function docsGroups(names: readonly string[]): string[] {
  const groups = new Set<string>()
  for (const name of names) {
    const at = name.lastIndexOf('/')
    if (at > 0) groups.add(name.slice(0, at))
  }
  return [...groups].sort((a, b) => a.localeCompare(b))
}

/** The stories directly in a folder, in sidebar order. */
export function storiesIn(names: readonly string[], group: string): string[] {
  return names.filter(
    name => name.startsWith(`${group}/`) && !name.slice(group.length + 1).includes('/'),
  )
}

/** Moves each `<folder>/Docs` entry before the other stories of its folder. */
function docsFirst(sorted: string[]): string[] {
  const out = sorted.filter(name => !name.endsWith('/Docs'))
  for (const docs of sorted.filter(name => name.endsWith('/Docs'))) {
    const prefix = docs.slice(0, -'Docs'.length)
    const at = out.findIndex(name => name.startsWith(prefix))
    out.splice(at === -1 ? out.length : at, 0, docs)
  }
  return out
}
