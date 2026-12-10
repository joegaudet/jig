import { ByRole, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'

/** The counter: a count and a button that adds the step to it. */
@Harness({ host: testId('counter') })
export class CounterHarness extends ComponentHarness {
  @ByRole('button') private accessor addButton!: Query
  @ByRole('status') private accessor output!: Query

  async add(times = 1): Promise<void> {
    for (let i = 0; i < times; i++) await this.addButton.click()
  }

  /** The text of the button: `Add 1`. */
  async buttonLabel(): Promise<string> {
    return this.addButton.text()
  }

  async count(): Promise<number> {
    return Number(await this.output.text())
  }
}
