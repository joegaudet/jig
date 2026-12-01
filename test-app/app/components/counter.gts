import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import DemoButton from './demo-button.gts'

interface Signature {
  Args: { step?: number; onChange?: (count: number) => void }
}

/** Keeps its own state: a story can prove that an arg change does not remount it. */
export default class Counter extends Component<Signature> {
  @tracked count = 0

  add = () => {
    this.count += this.args.step ?? 1
    this.args.onChange?.(this.count)
  }

  <template>
    {{! The markup of Joinery's card, with a header, a content and a footer. }}
    <div data-testid="counter" class="counter jn-card group/card" data-slot="card">
      <div class="jn-card-header" data-slot="card-header">
        <div class="jn-card-title" data-slot="card-title">Counter</div>
        <div class="jn-card-description" data-slot="card-description">Adds {{if @step @step 1}} on each click.</div>
      </div>
      <div class="jn-card-content" data-slot="card-content">
        <output class="counter-count" aria-label="Count">{{this.count}}</output>
      </div>
      <div class="jn-card-footer" data-slot="card-footer">
        <DemoButton {{on "click" this.add}}>Add {{if @step @step 1}}</DemoButton>
      </div>
    </div>
  </template>
}
