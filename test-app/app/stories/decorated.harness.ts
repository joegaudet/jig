import { ByRole, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'

/** The card that the `Examples/Decorated` story wraps around its button. */
@Harness({ host: testId('card') })
export class CardHarness extends ComponentHarness {
  @ByRole('button') private accessor buttons!: Query

  async buttonLabels(): Promise<string[]> {
    return this.buttons.texts()
  }
}

/** A global decorator of a test: a section with the test id `global`. */
@Harness({ host: testId('global') })
export class GlobalFrameHarness extends ComponentHarness {
  get card(): CardHarness {
    return this.childHarness(CardHarness)
  }
}
