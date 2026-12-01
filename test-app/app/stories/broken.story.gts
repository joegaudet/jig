export const story = {
  name: 'Examples/Broken',
  // Story tests and screenshots skip this one: it fails on purpose.
  parameters: { test: { skip: true }, snapshot: { skip: true } },
  setup: () => {
    throw new Error('This story fails in its setup, to show how Jig reports it.')
  },
}

export const template = <template>You do not see this.</template>
