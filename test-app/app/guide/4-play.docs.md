---
title: Guide/Play functions
order: 4
---

A `play` function runs after the story renders: it is the interaction test of the story.
With the `harnessed()` plugin, it gets the story's
[harness](https://ember-workbench.dev/harnessed/), and each harness call is a step in the
Interactions panel.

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

A step label names the harness by its `static displayName`, or by the test id of its host:
`counter.add(2)`. A thrown error fails the story.

## Harness states

A harness can declare the states that it can put its component in. Each story that names the
harness gets a **Harness state** control.

```ts
static states: HarnessStates<DisclosureHarness> = {
  open: disclosure => disclosure.open(),
  closed: disclosure => disclosure.close(),
}
```

## The Jig shell has harnesses too

`JigHarness` selects a story, sets its controls and reads its panels. `jig.canvas(Harness)`
reaches the story in the canvas iframe.
