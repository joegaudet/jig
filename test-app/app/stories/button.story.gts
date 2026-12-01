import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import DemoButton from 'test-app/components/demo-button'

export const story = {
  name: 'UI/Button',
  props: createStoryProps({
    label: { type: 'string', label: 'Label', defaultValue: 'Save' },
    size: { type: 'select', label: 'Size', defaultValue: 'md', options: ['sm', 'md', 'lg'] },
    disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
  }),
  actions: createStoryActions(
    { onClick: () => 'clicked' },
    { descriptions: { onClick: 'Called when the button is clicked.' } },
  ),
}

export const template = <template>
  <DemoButton @size={{story.props.size}} @onClick={{story.actions.onClick}} disabled={{story.props.disabled}}>
    {{story.props.label}}
  </DemoButton>
</template>
