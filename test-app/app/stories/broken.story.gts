export const story = {
  name: 'Examples/Broken',
  setup: () => {
    throw new Error('This story fails in its setup, to show how Jig reports it.')
  },
}

export const template = <template>You do not see this.</template>
