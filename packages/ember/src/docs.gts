import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import type { ComponentLike } from '@glint/template'
import { docsGroups, storiesIn } from '@jig-ts/core'
import type { Control, StoryModule } from '@jig-ts/core'
import { Wrap } from './canvas/story-view.gts'

/** A `*.docs.md` module, as the Vite plugin makes it. */
interface DocsModule {
  title: string
  /** The place of the page in its folder, from `order:` in the front matter. */
  order?: number
  /** The page: a template component, or HTML. */
  default: unknown
}

interface DocsEntry {
  name: string
  module: StoryModule
}

/** The docs page styles. They are scoped to the page: the stories in it keep the app styles. */
const DOCS_CSS = `
[data-jig-docs] { max-width: 60rem; font: 16px/1.6 Inter, system-ui, -apple-system, sans-serif; color: #0f172a; }
[data-jig-docs] h1 { margin: 0 0 1rem; font-size: 2rem; font-weight: 800; letter-spacing: -0.02em; line-height: 1.2; }
[data-jig-docs] h2 { margin: 2rem 0 0.75rem; font-size: 1.35rem; }
[data-jig-docs] a { color: #0369a1; }
[data-jig-docs] code { padding: 0.1em 0.3em; font: 0.875em/1.5 ui-monospace, Menlo, monospace; background: #f1f5f9; border-radius: 4px; }
[data-jig-docs] pre { overflow: auto; padding: 1rem; background: #0f172a; color: #e2e8f0; border-radius: 8px; }
[data-jig-docs] pre code { padding: 0; background: none; color: inherit; }
[data-jig-docs] table { width: 100%; margin: 1rem 0; border-collapse: collapse; font-size: 0.9rem; }
[data-jig-docs] th, [data-jig-docs] td { padding: 0.4rem 0.6rem; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; }
[data-jig-docs] th { font-weight: 600; border-bottom-width: 2px; }
[data-jig-docs] caption { padding-bottom: 0.25rem; font-weight: 600; text-align: left; }
`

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

const actionsOf = (module: StoryModule) => {
  const actions = module.story.actions
  const descriptions = actions?.__descriptions ?? {}
  return Object.keys(actions ?? {}).map(name => ({ name, description: descriptions[name] ?? '' }))
}

const asComponent = (value: unknown) => value as ComponentLike
const hasSetup = (module: StoryModule) => module.story.setup !== undefined
const isHtml = (value: unknown): value is string => typeof value === 'string'
const safe = (html: string) => htmlSafe(html)

/** One story, with its decorators. A story with a setup changes the app, so it is a link. */
const StoryPreview: TOC<{ Args: { module: StoryModule } }> = <template>
  {{#if (hasSetup @module)}}
    <p>This story has a setup that changes the app. Open the story to see it.</p>
  {{else}}
    <Wrap @wrappers={{@module.story.decorators}}>
      {{#let (asComponent @module.template) as |Template|}}<Template />{{/let}}
    </Wrap>
  {{/if}}
</template>

/** The stories that `withDocs` saw, by name, for `<Story>`. */
const known = new Map<string, StoryModule>()
const storyNamed = (name: string) => known.get(name)

/**
 * A story in a `*.docs.md` page, with the current values of its controls:
 * `<Story @name="UI/Button" />`.
 */
export const Story: TOC<{ Args: { name: string } }> = <template>
  {{#let (storyNamed @name) as |module|}}
    {{#if module}}
      <div class="jig-docs__story" data-jig-docs-embed={{@name}} style="padding: 1.5rem; border: 1px solid #d7dce4; border-radius: 8px;">
        <StoryPreview @module={{module}} />
      </div>
    {{else}}
      <p role="alert">There is no story with the name "{{@name}}".</p>
    {{/if}}
  {{/let}}
</template>

const DocsPage: TOC<{ Args: { group: string; prose: unknown; stories: DocsEntry[] } }> =
  <template>
    <style>{{DOCS_CSS}}</style>
    <article class="jig-docs" data-jig-docs>
      <h1>{{lastSegment @group}}</h1>
      {{#if @prose}}
        <div data-jig-docs-prose>
          {{#if (isHtml @prose)}}
            {{safe @prose}}
          {{else}}
            {{#let (asComponent @prose) as |Prose|}}<Prose />{{/let}}
          {{/if}}
        </div>
      {{/if}}
      {{#each @stories key="name" as |entry|}}
        {{! data-jig-docs-actions-listed: this page lists the actions, so a story without the table has none. }}
        <section data-jig-docs-story={{entry.name}} data-jig-docs-actions-listed style="margin-top: 2.5rem;">
          <h2 style="display: flex; gap: 1rem; align-items: baseline;">
            {{lastSegment entry.name}}
            <a href={{hrefFor entry.name}} target="_top" style="font-size: 0.875rem; font-weight: 400;">Open the story</a>
          </h2>
          {{#if entry.module.docs}}
            <div data-jig-docs-story-prose>
              {{#let (asComponent entry.module.docs) as |Docs|}}<Docs />{{/let}}
            </div>
          {{/if}}
          <div class="jig-docs__story" style="padding: 1.5rem; border: 1px solid #d7dce4; border-radius: 8px;">
            <StoryPreview @module={{entry.module}} />
          </div>
          {{#let (controlsOf entry.module) as |controls|}}
            {{#if controls.length}}
              <table data-jig-docs-controls>
                <caption>Controls</caption>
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
          {{#let (actionsOf entry.module) as |actions|}}
            {{#if actions.length}}
              <table data-jig-docs-actions>
                <caption>Actions</caption>
                <thead>
                  <tr><th scope="col">Action</th><th scope="col">Description</th></tr>
                </thead>
                <tbody>
                  {{#each actions as |action|}}
                    <tr><td><code>{{action.name}}</code></td><td>{{action.description}}</td></tr>
                  {{/each}}
                </tbody>
              </table>
            {{/if}}
          {{/let}}
          {{#if entry.module.__jigSource}}
            <details style="margin-top: 0.75rem;">
              <summary>Source</summary>
              <pre><code>{{entry.module.__jigSource}}</code></pre>
            </details>
          {{/if}}
        </section>
      {{/each}}
    </article>
  </template>

function docsTemplate(group: string, prose: unknown, stories: DocsEntry[]) {
  return <template><DocsPage @group={{group}} @prose={{prose}} @stories={{stories}} /></template>
}

export interface DocsOptions {
  /** A docs page for every folder with stories. Off, only folders with a `*.docs.md` get one. */
  autodocs?: boolean
}

/**
 * The story modules with a `<folder>/Docs` page added for each folder of stories. A docs
 * page shows the prose of the folder's `*.docs.md` file (with `title: <folder>` in its front
 * matter), then each story with its prose (from a `*.story.md` file), controls and source.
 */
export function withDocs(
  stories: Record<string, unknown>,
  docs: Record<string, unknown> = {},
  { autodocs = true }: DocsOptions = {},
): Record<string, unknown> {
  const modules = Object.values(stories) as StoryModule[]
  const names = modules.map(module => module?.story?.name).filter(Boolean)
  for (const module of modules) if (module?.story?.name) known.set(module.story.name, module)
  const files = Object.values(docs) as DocsModule[]
  const prose = new Map(files.map(m => [m.title, m.default]))
  const withStories = new Set(docsGroups(names))
  const groups = new Set([
    ...(autodocs ? withStories : []),
    ...files.map(m => m.title).filter(title => withStories.has(title)),
  ])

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
  // A docs file for a folder with no stories is a page of its own: a guide page.
  for (const file of files.filter(m => !withStories.has(m.title))) {
    pages[`jig:docs/${file.title}`] = {
      story: {
        name: file.title,
        parameters: {
          docs: true,
          test: { skip: true },
          ...(file.order === undefined ? {} : { order: file.order }),
        },
      },
      template: docsTemplate(file.title, file.default, []),
    } satisfies StoryModule
  }
  return { ...stories, ...pages }
}
