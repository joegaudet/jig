---
title: Guide/Markdown pages and stories
order: 8
---

Jig compiles markdown files to Ember templates. A `*.docs.md` page can use components, and a
`*.story.md` file is a story with its docs around it.

## Docs pages are templates

A `*.docs.md` page is a template, in the format of the Kolay guides. Outside code, the text
can hold components and Handlebars:

- `<Story @name="UI/Button" />` shows a live story, with its default controls.
- A fence marked `live` renders its template, then shows its code under it.
- Other code (a plain fence, or inline code) is only text. Jig does not compile it.

Jig highlights the code of each fence in the language of the fence: `gts`, `ts`, `css`, `sh`
or any other language of [Shiki](https://shiki.style/). It does this when it builds the page.
Code in a language that Shiki does not know stays plain text.

Import the components of the page in a fence marked `imports`. The page does not show this
fence. Import lines in a `live` fence also go to the top of the page.

````md
---
title: UI/Button
---

```gts imports
import DemoButton from 'my-app/components/demo-button'
```

<Story @name="UI/Button" />

```gts live
<DemoButton @size="sm">Save</DemoButton>
```
````

This is a `live` fence:

```gts live
<p>A live block: <strong>{{if true "rendered" "not rendered"}}</strong>.</p>
```

A line with only component tags or mustaches is a block of its own. A plain markdown page,
with no components, works as before.

## Stories in markdown

A `*.story.md` file is a story. Add the extension to the glob in `startJig` and in
`jigStoryTests`: `import.meta.glob('../app/**/*.story.{gts,md}', { eager: true })`.

- The front matter holds `name`, `controls` (as in `createStoryProps`), `actions` (a list of
  names) and `parameters`.
- The fence marked `story`, else the first `gts` or `hbs` fence, is the template. It reads
  `story.props` and `story.actions`, as in a `*.story.gts` file. Its import lines go to the
  top of the module.
- The text around the fence is the docs of the story. The docs page of the folder shows it
  with the story.

````md
---
name: UI/Badge
controls:
  label: { type: string, label: Label, defaultValue: New }
  tone: { type: select, label: Tone, defaultValue: info, options: [info, warn] }
actions: [onDismiss]
parameters:
  layout: centered
---

A **badge** marks an item with a short word.

```gts
import Badge from 'my-app/components/badge'

<template>
  <Badge @tone={{story.props.tone}} @onDismiss={{story.actions.onDismiss}}>
    {{story.props.label}}
  </Badge>
</template>
```
````

A markdown story works in each place that a `*.story.gts` story works: the sidebar, the
canvas, the Controls, Actions and Source panels, the docs pages, the static build and the
story tests. The Source panel shows the markdown file. Use a `*.story.gts` file when a story
needs `setup`, `play`, `decorators` or a harness.
