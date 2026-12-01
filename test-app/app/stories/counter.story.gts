import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import Counter from 'test-app/components/counter'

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
