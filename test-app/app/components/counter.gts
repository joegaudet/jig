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
    <div data-testid="counter">
      <output aria-label="Count">{{this.count}}</output>
      <DemoButton {{on "click" this.add}}>Add {{if @step @step 1}}</DemoButton>
    </div>
  </template>
}
