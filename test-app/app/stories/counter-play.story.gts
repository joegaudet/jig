import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import type { PlayContext } from '@jig-ts/harnessed'
import Counter from 'test-app/components/counter'
import { CounterHarness } from 'test-app/components/counter.harness'

export const story = {
  name: 'UI/Counter/Adds twice',
  harness: CounterHarness,
  props: createStoryProps({
    step: { type: 'number', label: 'Step', defaultValue: 2, min: 1, max: 10 },
  }),
  actions: createStoryActions({
    onChange: (count: number) => `count is ${count}`,
  }),
  play: async ({ harness, step }: PlayContext<CounterHarness>) => {
    await harness.add(2)
    await step('the count is two steps', async () => {
      const count = await harness.count()
      if (count !== story.props.step * 2) throw new Error(`expected ${story.props.step * 2}, saw ${count}`)
    })
  },
}

export const template = <template>
  <Counter @step={{story.props.step}} @onChange={{story.actions.onChange}} />
</template>
