import { createStoryProps } from '@jig-ts/ember'
import Disclosure from 'test-app/components/disclosure'
import { DisclosureHarness } from 'test-app/components/disclosure.harness'

export const story = {
  name: 'UI/Disclosure',
  // The harness declares `states`: the Controls panel gets a "Harness state" control.
  harness: DisclosureHarness,
  props: createStoryProps({
    title: { type: 'string', label: 'Title', defaultValue: 'Shipping details' },
  }),
}

export const template = <template>
  <Disclosure @title={{story.props.title}}>Arrives in two days.</Disclosure>
</template>
