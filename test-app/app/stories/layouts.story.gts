import DemoButton from 'test-app/components/demo-button'

export const story = {
  name: 'Examples/Layout/Centered',
  parameters: { layout: 'centered' },
} as const

export const template = <template><DemoButton>In the middle</DemoButton></template>
