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
    {{! The markup of a Joinery accordion with one item. Joinery draws lucide's chevrons. }}
    <div data-testid="disclosure" class="disclosure jn-accordion" data-slot="accordion">
      <div class="jn-accordion-item" data-slot="accordion-item">
        <h3 class="jn-accordion-header">
          <button
            type="button"
            class="jn-accordion-trigger group/accordion-trigger"
            data-slot="accordion-trigger"
            aria-expanded={{if this.open "true" "false"}}
            {{on "click" this.toggle}}
          >
            {{@title}}
            <svg
              class="jn-accordion-trigger-icon jn-accordion-trigger-icon-closed"
              data-slot="accordion-trigger-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            ><path d="m6 9 6 6 6-6" /></svg>
            <svg
              class="jn-accordion-trigger-icon jn-accordion-trigger-icon-open"
              data-slot="accordion-trigger-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            ><path d="m18 15-6-6-6 6" /></svg>
          </button>
        </h3>
        {{#if this.open}}
          <div class="jn-accordion-content" data-slot="accordion-content" role="region" aria-label={{@title}}>
            <div class="jn-accordion-content-inner">{{yield}}</div>
          </div>
        {{/if}}
      </div>
    </div>
  </template>
}
