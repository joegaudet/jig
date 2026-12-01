import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'

/** Asks the real API. Jig stops the request, and the shell lists it. */
class Loader extends Component {
  @tracked status = 'loading'

  constructor(owner: never, args: object) {
    super(owner, args)
    void fetch('/api/things').then(response => {
      this.status = `the API answered ${response.status}`
    })
  }

  <template><p data-testid="status">{{this.status}}</p></template>
}

export const story = {
  name: 'Examples/Blocked request',
  // Story tests skip this one: it sends a request with no mock on purpose.
  parameters: { test: { skip: true } },
}

export const template = <template><Loader /></template>
