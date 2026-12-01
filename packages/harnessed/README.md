# @jig-ts/harnessed

[Jig](https://joegaudet.com/jig/) with [harnessed](https://joegaudet.com/harnessed/).

- A story names its `harness`, and its `play` function drives the component through it. Each
  harness call is a step in the Interactions panel.
- `JigHarness` drives the Jig shell: select a story, set a control, read the actions log.

```ts
// jig/main.ts
import { harnessed } from '@jig-ts/harnessed'

startJig({ ..., plugins: [harnessed()] })
```

```gts
export const story = {
  name: 'UI/Counter',
  harness: CounterHarness,
  play: async ({ harness }: PlayContext<CounterHarness>) => {
    await harness.add()
  },
}
```
