import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import type { ComponentLike } from '@glint/template'
import { docsGroups, storiesIn } from '@jig-ts/core'
import type { Control, StoryModule } from '@jig-ts/core'
import { Wrap } from './canvas/story-view.gts'

/** A `*.docs.md` module, as the Vite plugin makes it. */
interface DocsModule {
  title: string
  default: string
}

interface DocsEntry {
  name: string
  module: StoryModule
}

const lastSegment = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** A link that the shell follows: it leaves the canvas iframe. */
const hrefFor = (name: string) => `./#/story/${name.split('/').map(encodeURIComponent).join('/')}`

const controlsOf = (module: StoryModule) =>
  Object.entries(module.story.props?.__controls ?? {}).map(([name, control]: [string, Control]) => ({
    name,
    type: control.type === 'select' ? control.options.join(' | ') : control.type,
    defaultValue: JSON.stringify(control.defaultValue),
    description: control.description ?? '',
  }))

const templateOf = (module: StoryModule) => module.template as ComponentLike
const hasSetup = (module: StoryModule) => module.story.setup !== undefined
const safe = (html: string) => htmlSafe(html)

const DocsPage: TOC<{ Args: { group: string; html: string | undefined; stories: DocsEntry[] } }> =
  <template>
    <article class="jig-docs" data-jig-docs style="max-width: 60rem; font-family: system-ui, sans-serif; line-height: 1.5;">
      <h1>{{lastSegment @group}}</h1>
      {{#if @html}}
        <div data-jig-docs-prose>{{safe @html}}</div>
      {{/if}}
      {{#each @stories key="name" as |entry|}}
        <section data-jig-docs-story={{entry.name}} style="margin-top: 2.5rem;">
          <h2 style="display: flex; gap: 1rem; align-items: baseline;">
            {{lastSegment entry.name}}
            <a href={{hrefFor entry.name}} target="_top" style="font-size: 0.875rem; font-weight: 400;">Open the story</a>
          </h2>
          <div style="padding: 1.5rem; border: 1px solid #d7dce4; border-radius: 8px;">
            {{#if (hasSetup entry.module)}}
              <p>This story has a setup that changes the app. Open the story to see it.</p>
            {{else}}
              <Wrap @wrappers={{entry.module.story.decorators}}>
                {{#let (templateOf entry.module) as |Story|}}<Story />{{/let}}
              </Wrap>
            {{/if}}
          </div>
          {{#let (controlsOf entry.module) as |controls|}}
            {{#if controls.length}}
              <table style="width: 100%; margin-top: 1rem; border-collapse: collapse; font-size: 0.875rem; text-align: left;">
                <thead>
                  <tr><th scope="col">Control</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr>
                </thead>
                <tbody>
                  {{#each controls as |control|}}
                    <tr>
                      <td><code>{{control.name}}</code></td>
                      <td><code>{{control.type}}</code></td>
                      <td><code>{{control.defaultValue}}</code></td>
                      <td>{{control.description}}</td>
                    </tr>
                  {{/each}}
                </tbody>
              </table>
            {{/if}}
          {{/let}}
          {{#if entry.module.__jigSource}}
            <details style="margin-top: 0.75rem;">
              <summary>Source</summary>
              <pre style="overflow: auto; font-size: 12px;"><code>{{entry.module.__jigSource}}</code></pre>
            </details>
          {{/if}}
        </section>
      {{/each}}
    </article>
  </template>

function docsTemplate(group: string, html: string | undefined, stories: DocsEntry[]) {
  return <template><DocsPage @group={{group}} @html={{html}} @stories={{stories}} /></template>
}

export interface DocsOptions {
  /** A docs page for every folder with stories. Off, only folders with a `*.docs.md` get one. */
  autodocs?: boolean
}

/**
 * The story modules with a `<folder>/Docs` page added for each folder of stories. A docs
 * page shows the prose of the folder's `*.docs.md` file (with `title: <folder>` in its front
 * matter), then each story with its controls and source.
 */
export function withDocs(
  stories: Record<string, unknown>,
  docs: Record<string, unknown> = {},
  { autodocs = true }: DocsOptions = {},
): Record<string, unknown> {
  const modules = Object.values(stories) as StoryModule[]
  const names = modules.map(module => module?.story?.name).filter(Boolean)
  const prose = new Map((Object.values(docs) as DocsModule[]).map(m => [m.title, m.default]))
  const groups = new Set([...(autodocs ? docsGroups(names) : []), ...prose.keys()])

  const pages: Record<string, unknown> = {}
  for (const group of groups) {
    const entries = storiesIn(names, group).map(name => ({
      name,
      module: modules.find(module => module.story.name === name)!,
    }))
    pages[`jig:docs/${group}`] = {
      story: { name: `${group}/Docs`, parameters: { docs: true, test: { skip: true } } },
      template: docsTemplate(group, prose.get(group), entries),
    } satisfies StoryModule
  }
  return { ...stories, ...pages }
}
