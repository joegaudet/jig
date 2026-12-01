---
name: jig
description: Write and change Jig stories (*.story.gts or *.story.md) for Ember components, with controls, actions, setup, play functions and docs. Use when adding a story, a docs page, a mock for a story, or a story test.
---

# Jig

A story shows one component alone, in an isolated canvas. A `*.story.gts` file exports `story`
and `template`. The `/` in `story.name` makes the sidebar tree.

Full guide: https://joegaudet.com/jig/

## A story

```gts
import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import Button from 'my-app/components/button'

export const story = {
  name: 'UI/Button',
  props: createStoryProps({
    label: { type: 'string', label: 'Label', defaultValue: 'Save' },
    size: { type: 'select', label: 'Size', defaultValue: 'md', options: ['sm', 'md', 'lg'] },
    disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
  }),
  actions: createStoryActions({
    onClick: () => 'clicked',
  }),
}

export const template = <template>
  <Button @size={{story.props.size}} @onClick={{story.actions.onClick}} disabled={{story.props.disabled}}>
    {{story.props.label}}
  </Button>
</template>
```

- Control types: `string` (`multiline`), `number` (`min`, `max`, `step`), `boolean`, `select`
  (`options`), `date` (ISO `YYYY-MM-DD`). Each has `label`, `defaultValue`, and an optional
  `description`.
- The template reads `story.props.x`. A control change updates the component in place: it
  keeps its own state.
- An action returns the line for the Actions panel. Its parameters are what the component
  passes.
- Put story files under `app/`. Do not import them from app code.

## Setup and mocks

`setup` runs before the story renders, and can return a cleanup. Jig blocks requests that
match its `block` option, so mock each request that the story sends.

- `setup: mockServices(() => ({ session: { user: { name: 'Ada' } } }))` from `@jig-ts/ember`.
- `setup: msw(http.get('/api/x', () => HttpResponse.json(rows)))` from `@jig-ts/msw`.
- `setup: mirage(() => createServer({ environment: 'test', routes() { … } }))` from `@jig-ts/mirage`.
- `setup: storeRecords({ data: { type: 'user', id: '1', attributes: {} } })` from `@jig-ts/warp-drive`.
- An array of setups runs in order.

## Mock the backend with harnessed

If the app has harnessed tests, use their mocks in the stories. Add `harnessedMocks()` from
`@jig-ts/harnessed/mock` to `plugins` in `jig/main.ts` and in the story tests. The app must
install `@harnessed-ts/mock` and `@mswjs/interceptors`.

```gts
import { http, json, notFound } from '@jig-ts/harnessed/mock'
import type { MockPlayContext } from '@jig-ts/harnessed/mock'

export const story = {
  name: 'App/User card',
  mocks: [UsersApi], // route handlers, API harnesses, MSW handlers
  mockOptions: { latency: 200 },
  scenarios: { found: [], missing: [http.get('/api/users/:id', () => notFound())] },
  play: async ({ mocks }: MockPlayContext) => {
    await mocks.waitFor('GET /api/users/:id')
  },
}
```

- `mocks` takes what `api.use()` takes. `startJig({ mocks })` gives mocks to every story;
  the story's own mocks come after them and win.
- A harness with `get mocks()` gives its mocks to each story that names it in `harness`.
- `scenarios` adds a `mockScenario` select control. The first scenario is the default.
- A request that no handler answers goes to the network guard. Make sure that `block` covers
  the API, so that the guard blocks the request and the story test fails.
- Do not use `mocks` and `msw(...)` or `mirage(...)` in one story. The story fails.

## Play functions and harnesses

With the `harnessed()` plugin of `@jig-ts/harnessed`, a story names a harness and `play`
drives the component through it. Each harness call is a step in the Interactions panel.

```gts
import type { PlayContext } from '@jig-ts/harnessed'

export const story = {
  name: 'UI/Counter/Adds twice',
  harness: CounterHarness,
  play: async ({ harness, step }: PlayContext<CounterHarness>) => {
    await harness.add(2)
    await step('the count is 2', async () => {
      if ((await harness.count()) !== 2) throw new Error('expected 2')
    })
  },
}
```

- Use the component's harness. Do not query the DOM in `play`.
- `static states: HarnessStates<H> = { open: h => h.open() }` on a harness adds a "Harness
  state" control to each story that names it.
- A thrown error fails the story, and its story test.

## Other story fields

- `parameters`: `layout` (`padded`, `centered`, `fullscreen`), `viewport`, `background`,
  `a11y: { disable: true }`, `snapshot: { skip: true }`, `test: { skip: true }`.
- `decorators`: components that yield the story, outermost first.
- `machines: () => ({ light })`: Switchyard machines for the Machines panel.

## Docs pages

Each folder of stories gets a `<folder>/Docs` page. Prose goes in a `*.docs.md` file with
front matter `title: <folder>`. The page is a template:

- `<Story @name="UI/Button" />` shows a live story.
- A fence marked `live` (` ```gts live `) renders its template and shows its code.
- Other code is only text. Jig does not compile it.
- Import components for the page in a fence marked `imports` (` ```gts imports `). The
  page does not show it.

## Export a design system

`npx jig-design-system dist-jig` (in `@jig-ts/snapshot`) exports a static build as a design
system for Claude: `design-system/project/` (tokens, a static preview of each story folder,
READMEs) and `design-system/kitchen-sink.html` (every story on one page). Give each folder a
`*.docs.md` file whose first sentence says what the component is: it becomes the summary.

## Stories in markdown

A `*.story.md` file is a story with its docs around it. The glob must include it:
`import.meta.glob('../app/**/*.story.{gts,md}', { eager: true })`.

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

A **badge** marks an item. This text is the story's docs.

```gts
import Badge from 'my-app/components/badge'

<template>
  <Badge @tone={{story.props.tone}} @onDismiss={{story.actions.onDismiss}}>{{story.props.label}}</Badge>
</template>
```
````

- The front matter has `name`, `controls` (as in `createStoryProps`), `actions` (names) and
  `parameters`. An action logs its name.
- The fence marked `story`, else the first `gts` or `hbs` fence, is the template.
- Use a `*.story.gts` file when the story needs `setup`, `play`, `decorators` or a harness.

## Before finishing

- Open the story at `/jig/` (`npm run jig`): no error, no blocked request, no item in the
  Accessibility panel.
- Run the app's tests: `jigStoryTests` from `@jig-ts/test` makes one test for each story.
