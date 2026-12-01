import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Preprocessor } from 'content-tag'
import { describe, expect, it } from 'vitest'
import { docsModule, storyModule } from '../src/markdown'

const guide = join(import.meta.dirname, '../../../test-app/app')
const read = (file: string) => readFileSync(join(guide, file), 'utf8')

/** The `<template>` contents of a generated module, as one string. */
const templates = (code: string) =>
  [
    ...code
      .replace(/^(const __jigCode|export const __jigSource).*$/gm, '')
      .matchAll(/<template>([\s\S]*?)<\/template>/g),
  ]
    .map(m => m[1])
    .join('\n')

/** The generated module is valid gts: content-tag turns it into JS. */
const compiles = (code: string) =>
  expect(() => new Preprocessor().process(code, { filename: 'x.gts' })).not.toThrow()

describe('a *.docs.md page as a template', () => {
  it('keeps a plain markdown page as it is', () => {
    const code = docsModule(read('stories/ui.docs.md'), 'ui.docs.md')
    expect(code).toContain('export const title = "UI"')
    expect(templates(code)).toContain('The <strong>UI</strong> components')
    compiles(code)
  })

  it('shows code fences and inline code as text, and never compiles them', () => {
    const code = docsModule(read('guide/2-stories.docs.md'), '2-stories.docs.md')
    expect(code).toContain('export const order = 2')
    expect(templates(code)).not.toContain('story.props.step')
    expect(templates(code)).toMatch(
      /<pre><code class="language-gts">\{\{__jigCode\d+\}\}<\/code><\/pre>/,
    )
    expect(code).toContain('@step={{story.props.step}}')
    const inline = docsModule('---\ntitle: A\n---\n\nUse `{{x}}` and `<Foo>`.\n', 'a.docs.md')
    expect(templates(inline)).not.toContain('{{x}}')
    expect(templates(inline)).not.toContain('<Foo>')
    expect(inline).toContain('"{{x}}"')
    compiles(code)
  })

  it('keeps component tags and Handlebars in the prose', () => {
    const md = [
      '---',
      'title: UI/Button',
      '---',
      '',
      'A button.',
      '',
      '<Story @name="UI/Button" />',
      '',
      '{{#if true}}',
      'Shown **always**.',
      '{{/if}}',
      '',
    ].join('\n')
    const code = docsModule(md, 'button.docs.md')
    expect(code).toContain("import { Story } from '@jig-ts/ember'")
    expect(templates(code)).toContain('<Story @name="UI/Button" />')
    expect(templates(code)).not.toContain('<p><Story')
    expect(templates(code)).toContain('{{#if true}}')
    expect(templates(code)).toContain('<strong>always</strong>')
    compiles(code)
  })

  it('renders a live fence and shows its source under it', () => {
    const md = [
      '---',
      'title: Guide/Live',
      '---',
      '',
      '```gts imports',
      "import DemoButton from 'test-app/components/demo-button'",
      '```',
      '',
      '```gts live',
      "import { on } from '@ember/modifier'",
      '',
      '<template>',
      '  <DemoButton>Hi</DemoButton>',
      '</template>',
      '```',
      '',
    ].join('\n')
    const code = docsModule(md, 'live.docs.md')
    expect(code).toContain("import DemoButton from 'test-app/components/demo-button'")
    expect(code).toContain("import { on } from '@ember/modifier'")
    expect(templates(code)).toContain('<div class="jig-docs__live" data-jig-docs-live>')
    expect(templates(code)).toContain('<DemoButton>Hi</DemoButton>')
    expect(code).toContain(
      JSON.stringify(
        "import { on } from '@ember/modifier'\n\n<template>\n  <DemoButton>Hi</DemoButton>\n</template>",
      ),
    )
    expect(code).not.toContain(
      JSON.stringify("import DemoButton from 'test-app/components/demo-button'"),
    )
    compiles(code)
  })

  it('names the file when it has no title', () => {
    expect(() => docsModule('# Hi', '/app/x.docs.md')).toThrow(/x\.docs\.md.*title/)
  })
})

describe('a *.story.md story', () => {
  const md = [
    '---',
    'name: UI/Badge',
    'controls:',
    '  label: { type: string, label: Label, defaultValue: New }',
    '  tone: { type: select, label: Tone, defaultValue: info, options: [info, warn] }',
    'actions: [onDismiss]',
    'parameters:',
    '  layout: centered',
    '---',
    '',
    'A **badge** marks a thing.',
    '',
    '```gts',
    "import DemoBadge from 'test-app/components/demo-badge'",
    '',
    '<template>',
    '  <DemoBadge @tone={{story.props.tone}}>{{story.props.label}}</DemoBadge>',
    '</template>',
    '```',
    '',
    'Use it in a list.',
    '',
  ].join('\n')

  it('makes the story, its template, its docs and its source', () => {
    const code = storyModule(md, 'badge.story.md')
    expect(code).toContain("import { createStoryActions, createStoryProps } from '@jig-ts/ember'")
    expect(code).toContain("import DemoBadge from 'test-app/components/demo-badge'")
    expect(code).toContain('name: "UI/Badge"')
    expect(code).toContain('props: createStoryProps({"label":{"type":"string"')
    expect(code).toContain('"options":["info","warn"]')
    expect(code).toContain('actions: createStoryActions({"onDismiss": () => undefined})')
    expect(code).toContain('parameters: {"layout":"centered"}')
    expect(code).toMatch(
      /export const template = <template>\s*<DemoBadge @tone=\{\{story.props.tone\}\}>\{\{story.props.label\}\}<\/DemoBadge>\s*<\/template>/,
    )
    expect(code).toContain(`export const __jigSource = ${JSON.stringify(md)}`)
    const docs = /export const docs = <template>([\s\S]*?)<\/template>/.exec(code)![1]!
    expect(docs).toContain('<strong>badge</strong>')
    expect(docs).toContain('Use it in a list.')
    expect(docs).not.toContain('DemoBadge')
    compiles(code)
  })

  it('takes the fence marked story over the first one', () => {
    const marked = md.replace('```gts\n', '```css\nb {}\n```\n\n```gts story\n')
    const code = storyModule(marked, 'badge.story.md')
    expect(code).toContain('export const template = <template>')
    expect(templates(code)).toContain('<DemoBadge')
  })

  it('names the file when it has no name or no template', () => {
    expect(() => storyModule('---\ncontrols: {}\n---\n', '/app/x.story.md')).toThrow(
      /x\.story\.md.*name/,
    )
    expect(() => storyModule('---\nname: A\n---\n\nText.\n', '/app/y.story.md')).toThrow(
      /y\.story\.md.*gts/,
    )
  })
})
