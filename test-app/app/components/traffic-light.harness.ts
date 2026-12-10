import { ByRole, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'

/** The traffic light: its state, and a button for each of its events. */
@Harness({ host: testId('traffic-light') })
export class TrafficLightHarness extends ComponentHarness {
  @ByRole('status') private accessor state!: Query
  @ByRole('button', { name: 'Next' }) private accessor nextButton!: Query
  @ByRole('button', { name: 'Halt' }) private accessor haltButton!: Query

  /** The sentence of the state: 'The light is red.' */
  async status(): Promise<string> {
    return (await this.state.text()).replace(/\s+/g, ' ')
  }

  async next(): Promise<void> {
    await this.nextButton.click()
  }

  async halt(): Promise<void> {
    await this.haltButton.click()
  }
}
