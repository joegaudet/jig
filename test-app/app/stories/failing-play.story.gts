import type { PlayContext } from '@jig-ts/harnessed'
import Counter from 'test-app/components/counter'
import { CounterHarness } from 'test-app/components/counter.harness'

export const story = {
  name: 'Examples/Failing play',
  harness: CounterHarness,
  // Story tests skip this one: it shows how a failed step looks.
  parameters: { test: { skip: true }, snapshot: { skip: true } },
  play: async ({ harness, step }: PlayContext<CounterHarness>) => {
    await harness.add()
    await step('the count is 5', async () => {
      const count = await harness.count()
      if (count !== 5) throw new Error(`expected 5, saw ${count}`)
    })
  },
}

export const template = <template><Counter /></template>
