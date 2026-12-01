import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'

interface Signature {
  Args: { title: string }
  Blocks: { default: [] }
}

/** A title that shows and hides its content. */
export default class Disclosure extends Component<Signature> {
  @tracked open = false

  toggle = () => {
    this.open = !this.open
  }

  <template>
    <div data-testid="disclosure">
      <button type="button" aria-expanded={{if this.open "true" "false"}} {{on "click" this.toggle}}>
        {{@title}}
      </button>
      {{#if this.open}}
        <div role="region" aria-label={{@title}}>{{yield}}</div>
      {{/if}}
    </div>
  </template>
}
