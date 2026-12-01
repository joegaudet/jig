---
title: Guide/Write a story
order: 2
---

A `*.story.gts` file exports `story` and `template`. The `/` in `story.name` makes the tree in
the sidebar.

```gts
import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import Counter from 'my-app/components/counter'

export const story = {
  name: 'UI/Counter',
  props: createStoryProps({
    step: { type: 'number', label: 'Step', defaultValue: 1, min: 1, max: 10 },
  }),
  actions: createStoryActions({
    onChange: (count: number) => `count is ${count}`,
  }),
}

export const template = <template>
  <Counter @step={{story.props.step}} @onChange={{story.actions.onChange}} />
</template>
```

## Controls

| Type      | Options              | Value                     |
| --------- | -------------------- | ------------------------- |
| `string`  | `multiline`          | text                      |
| `number`  | `min`, `max`, `step` | a number in the range     |
| `boolean` |                      | `true` or `false`         |
| `select`  | `options`            | one of the options        |
| `date`    |                      | an ISO date, `YYYY-MM-DD` |

Each control has a `label`, a `defaultValue` and an optional `description`. A change updates
the story in place: the component keeps its state. The URL holds the values, so a link opens
the same state.

## Actions

Each action of `createStoryActions` returns the line for the Actions panel. A second argument
gives each action a description, and the docs page shows it next to the action's name:

```ts
createStoryActions(
  { onChange: (count: number) => `count is ${count}` },
  { descriptions: { onChange: 'Called with the new count.' } },
)
```

## Parameters and decorators

`parameters`: `layout` (`padded`, `centered` or `fullscreen`), `viewport`, `background`,
`a11y: { disable: true }`, `snapshot: { skip: true }`, `test: { skip: true }`.
`decorators` are components that yield the story, outermost first.

## Docs pages

Each folder of stories gets a **Docs** page with its stories, controls, actions and source. A
`*.docs.md` file with `title: <folder>` in its front matter adds prose. A docs file whose
title has no stories is a page of its own, as this one is.
